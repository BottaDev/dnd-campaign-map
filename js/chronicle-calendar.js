// ── Chronicle calendar — the campaign's narrative calendar and its commitments
// Pure data module (no DOM; window.ChronicleCalendar in the page, module.exports in Node). Plan:
// docs/plans/CAMPAIGN_CALENDAR_PLAN.md; contracts: docs/plans/SHARED_ARCHITECTURE.md §3 (ChronicleModel.use — build()
// writes only this feature's namespace and the reverse indexes event.when / event|person|quest.commitmentIds).
//
// The one place where narrative dates are computed. Rules:
//   - A day's position comes ONLY from the event's campaignDay (never parsed out of igDate). What the logs wrote (igDate,
//     a session's ig) is never rewritten. Day keys ("d0040") are calendar-independent, so they survive any decision
//     about month lengths.
//   - The calendar definition (months, lengths, epoch) is data: CALENDARS[ACTIVE]. dateInfo is the one place that chooses
//     which date a day shows: the computed one when the definition is `confirmed` (with the logs' wording beside it where
//     it differs), else the logs' wording — an unconfirmed reading is never shown as a fact.
//   - No device clock: "now" is the campaign's current date (currentDate), derived from the session logs.
//   - It adds to base entities only the reverse-index properties the contract allows (event.when, event/person/
//     quest.commitmentIds — tools/feature-modules.js EXTENSION_PROPS); everything else in the base model is unchanged.
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleCalendar = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  const PRECISION = Model && Model.DATE_PRECISION ? Model.DATE_PRECISION : ["exact", "approximate", "unknown"];
  const isInt = v => typeof v === "number" && isFinite(v) && Math.floor(v) === v;
  const nonEmpty = v => typeof v === "string" && v.trim() !== "";
  const str = v => (v == null ? "" : String(v));
  const arr = v => (Array.isArray(v) ? v : v == null || v === "" ? [] : [v]);
  const uniq = a => [...new Set(a)];
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  // The coarser of two precisions (exact < approximate < unknown).
  const worse = (a, b) => PRECISION[Math.max(PRECISION.indexOf(a), PRECISION.indexOf(b))] || "unknown";

  // ── Calendar definitions ───────────────────────────────────────────────────
  // Exandria's calendar (Tal'Dorei Campaign Setting / Explorer's Guide to Wildemount): 11 months, 328 days, 7-day
  // weeks. Two complete tables found online give these same lengths; neither was checked against the books
  // (docs/plans/CALENDAR_REFINEMENT.md §3.2). EPOCH: campaign day 1 = 1 Horisal 867 PD — the DM's answer to D1, not
  // something the data proves: the logs number the days from there as if Horisal never ended ("40 Horisal 867" is the
  // 40th day, 11 Misuthar 867). `confirmed`: its dates are the ones shown. Weekday of the epoch unknown → no weekday
  // headers.
  const CALENDARS = {
    exandria: {
      id: "exandria", era: "PD", weekLength: 7, confirmed: true,
      source: "Tal'Dorei Campaign Setting; Explorer's Guide to Wildemount",
      epoch: { day: 1, year: 867, month: 0, date: 1 },
      months: [
        { key: "horisal", name: "Horisal", days: 29 },
        { key: "misuthar", name: "Misuthar", days: 30 },
        { key: "dualahei", name: "Dualahei", days: 30 },
        { key: "thunsheer", name: "Thunsheer", days: 31 },
        { key: "unndilar", name: "Unndilar", days: 28 },
        { key: "brussendar", name: "Brussendar", days: 31 },
        { key: "sydenstar", name: "Sydenstar", days: 32 },
        { key: "fessuran", name: "Fessuran", days: 29 },
        { key: "quenpillar", name: "Quen'pillar", days: 27 },
        { key: "cuersaar", name: "Cuersaar", days: 29 },
        { key: "duscar", name: "Duscar", days: 32 },
      ],
    },
  };
  const ACTIVE = "exandria";

  const yearLength = def => def.months.reduce((n, m) => n + m.days, 0);
  const pad = (n, w) => String(n).padStart(w, "0");

  // ── Keys: ASCII, sortable, language-free ─────────────────────────────────────
  // Day "d0040" (campaign day, 4 digits: the calendar's reach, days 1–9999). Month "m0867-02" (year, 1-based month of
  // the definition; `month` is 0-based everywhere else in this module), only one holding a day within that reach.
  const LAST_DAY = 9999, A_DAY = `a campaign day (a whole number from 1 to ${LAST_DAY})`;
  const dateKey = day => (isInt(day) && day >= 1 && day <= LAST_DAY ? `d${pad(day, 4)}` : null);
  const monthKey = (year, month) => (isInt(year) && year >= 0 && year <= 9999 && isInt(month) && month >= 0 && month <= 98 ? `m${pad(year, 4)}-${pad(month + 1, 2)}` : null);
  function parseDateKey(key, def) {
    const s = str(key);
    let m = /^d(\d{4})$/.exec(s);
    if (m) { const day = +m[1]; return day >= 1 ? { type: "day", day } : null; }
    m = /^m(\d{4})-(\d{2})$/.exec(s);
    if (m) {
      const year = +m[1], month = +m[2] - 1;
      return month >= 0 && (!def || (month < def.months.length && monthInReach(def, year, month))) ? { type: "month", year, month } : null;
    }
    return null;
  }

  // ── Day ↔ date under a definition ────────────────────────────────────────────
  // Ordinal of a (month, date) inside its year, 0-based.
  const ordinal = (def, month, date) => def.months.slice(0, month).reduce((n, m) => n + m.days, 0) + date - 1;
  function resolveDay(def, day) {
    if (!def || !isInt(day)) return null;
    const Y = yearLength(def), e = def.epoch;
    const total = ordinal(def, e.month, e.date) + (day - e.day);
    const year = e.year + Math.floor(total / Y);
    let rest = ((total % Y) + Y) % Y, month = 0;
    while (rest >= def.months[month].days) { rest -= def.months[month].days; month++; }
    const mo = def.months[month];
    return { year, month, date: rest + 1, monthName: mo.name, monthKey: monthKey(year, month) };
  }
  function dayOf(def, d) {
    if (!def || !d || !isInt(d.year) || !isInt(d.month) || !isInt(d.date)) return null;
    const mo = def.months[d.month];
    if (!mo || d.date < 1 || d.date > mo.days) return null;
    const e = def.epoch;
    return e.day + (d.year - e.year) * yearLength(def) + ordinal(def, d.month, d.date) - ordinal(def, e.month, e.date);
  }
  // Whether a month holds at least one day with a key (there is nothing to show before day 1 or after day 9999).
  function monthInReach(def, year, month) {
    const first = dayOf(def, { year, month, date: 1 }), last = first + def.months[month].days - 1;
    return last >= 1 && dateKey(Math.max(1, first)) != null;
  }
  // A month's days (campaign day of each date; key null out of reach), with its neighbours for navigation (null when
  // they are out of reach). Dates are laid out from the 1st: the weekday of any date is unknown, so the grid has no
  // weekday columns to align to.
  function monthGrid(def, year, month) {
    const mo = def && def.months[month];
    if (!mo || !isInt(year)) return null;
    const step = (y, m, by) => { let mm = m + by, yy = y; while (mm < 0) { mm += def.months.length; yy--; } while (mm >= def.months.length) { mm -= def.months.length; yy++; } return monthInReach(def, yy, mm) ? { year: yy, month: mm, key: monthKey(yy, mm), name: def.months[mm].name } : null; };
    const first = dayOf(def, { year, month, date: 1 });
    const days = Array.from({ length: mo.days }, (x, i) => ({ date: i + 1, day: first + i, key: dateKey(first + i) }));
    return { year, month, name: mo.name, key: monthKey(year, month), weekLength: def.weekLength || 7, days,
      prev: step(year, month, -1), next: step(year, month, 1), prevYear: step(year - 1, month, 0), nextYear: step(year + 1, month, 0) };
  }
  // The leading "<n> <Month> <yyyy>" of a recorded text (a session's ig.start, an event's igDate) — structural only:
  // "40 Horisal 867 — morning, the forge" → { date: 40, monthName: "Horisal", year: 867, text: "40 Horisal 867" }.
  function parseIgDay(text) {
    const m = /^\s*(\d{1,3})\s+([A-Za-z][A-Za-z']*)\s+(\d{1,5})\b/.exec(str(text));
    return m ? { date: +m[1], monthName: m[2], year: +m[3], text: `${+m[1]} ${m[2]} ${+m[3]}` } : null;
  }
  const monthIndex = (def, name) => def.months.findIndex(m => m.name.toLowerCase() === str(name).toLowerCase() || m.key === str(name).toLowerCase());
  // The definition's own reading of a parsed date, or null when it names no such day (e.g. "32 Horisal" in canon).
  const dayOfParsed = (def, p) => (p ? dayOf(def, { year: p.year, month: monthIndex(def, p.monthName), date: p.date }) : null);
  // "40 Horisal 867" under a definition.
  const formatDate = d => (d ? `${d.date} ${d.monthName} ${d.year}` : "");

  // ── event.when ───────────────────────────────────────────────────────────────
  // { from, to, precision, source, label, key }: from = campaignDay; to = campaignDayEnd when recorded (D4, optional);
  // precision = datePrecision when recorded, "approximate" for a day the model inferred (dayApprox), else "exact";
  // label = the recorded igDate verbatim. No day (or datePrecision "unknown") → from/to null, precision "unknown". A day
  // out of the calendar's reach (a slip: validate says so) is no day at all, so nothing ever walks millions of them.
  function whenOf(ev) {
    const raw = ev.raw || ev, label = str(ev.igDate);
    const recorded = PRECISION.includes(raw.datePrecision) ? raw.datePrecision : null;
    if (!dateKey(ev.campaignDay) || recorded === "unknown") return { from: null, to: null, precision: "unknown", source: null, label, key: null };
    const from = ev.campaignDay;
    const to = dateKey(raw.campaignDayEnd) && raw.campaignDayEnd >= from ? raw.campaignDayEnd : from;
    const source = ev.dayApprox ? "inferred" : isInt(raw.campaignDay) ? "campaignDay" : "igLabel";
    const precision = recorded || (ev.dayApprox ? "approximate" : "exact");
    return { from, to, precision, source, label, key: dateKey(from) };
  }

  // ── Sessions: the narrative span of each logged session ──────────────────────
  // How a log's date is read → its campaign day, or null: by the DM's own pairs (an event recorded on "32 Horisal 867"
  // is on campaign day 32), else by the count those pairs share for that month ("40 Horisal 867" is day 40, so "41
  // Horisal 867" is day 41 even if no event says so), else by the definition. Pairs of one month that disagree leave its
  // other dates unread (reported by validate), never guessed.
  function igReader(def, labelDays) {
    const monthOf = p => `${p.monthName.toLowerCase()} ${p.year}`, shift = new Map();
    labelDays.forEach((day, text) => { const p = parseIgDay(text), k = monthOf(p), by = day - p.date; shift.set(k, !shift.has(k) || shift.get(k) === by ? by : null); });
    return text => {
      const p = parseIgDay(text);
      if (!p) return null;
      if (labelDays.has(p.text)) return labelDays.get(p.text);
      const k = monthOf(p), by = shift.get(k);
      const day = !shift.has(k) ? dayOfParsed(def, p) : by != null ? p.date + by : null;
      return dateKey(day) ? day : null;
    };
  }
  // From its English ig.start / ig.end, read by `read` (igReader); a side that cannot be read falls back to the
  // session's event days. → { from, to, precision, source: "ig"|"events"|null, unparsed: [side], reversed }
  function sessionSpanOf(s, rawIg, read, eventById) {
    const evs = s.eventIds.map(id => eventById.get(id)), inferred = evs.some(e => e.dayApprox);
    const ends = evs.map(e => e.when).filter(w => w.from != null);
    const days = ends.length ? [Math.min(...ends.map(w => w.from)), Math.max(...ends.map(w => w.to))] : [];
    const igStart = nonEmpty(rawIg.start) ? read(rawIg.start) : null, igEnd = nonEmpty(rawIg.end) ? read(rawIg.end) : null;
    const unparsed = [["start", rawIg.start, igStart], ["end", rawIg.end, igEnd]].filter(([, txt, d]) => nonEmpty(txt) && d == null).map(([k]) => k);
    let from = igStart != null ? igStart : days.length ? days[0] : null;
    let to = igEnd != null ? igEnd : days.length ? days[days.length - 1] : null;
    let reversed = false;
    if (from != null && to != null && to < from) { reversed = true; from = days.length ? days[0] : null; to = days.length ? days[days.length - 1] : null; }
    if (from == null && to != null) from = to; else if (to == null && from != null) to = from;
    const fromIg = !reversed && igStart != null && igEnd != null;
    // Read from the log: exact. From the events: exact unless one of their days was inferred by the model.
    return { from, to, precision: from == null ? "unknown" : fromIg || !inferred ? "exact" : "approximate",
      source: from == null ? null : fromIg ? "ig" : "events", unparsed, reversed };
  }

  // ── Queries over a built model ───────────────────────────────────────────────
  const calOf = model => (model && model.calendar) || null;
  const defOf = model => (calOf(model) && calOf(model).def) || CALENDARS[ACTIVE];
  // The model's own words (its language), with the English fallback the base model's builder uses.
  const textOf = model => (calOf(model) && calOf(model).L) || ((k, fb) => fb);
  const NO_SPAN = Object.freeze({ from: null, to: null, precision: "unknown" });

  // The span of a set of events: earliest start → latest end. Exact only when every event is dated exactly; an
  // undated or approximate event makes it approximate (the real range may be wider); none dated → unknown.
  function spanOf(model, eventIds) {
    let from = null, to = null, precision = "exact", any = false;
    arr(eventIds).forEach(id => {
      const ev = model && model.eventById && model.eventById.get(id);
      if (!ev) return;
      const w = ev.when || whenOf(ev);
      if (w.from == null) { precision = worse(precision, "approximate"); return; }
      any = true;
      if (from == null || w.from < from) from = w.from;
      if (to == null || w.to > to) to = w.to;
      precision = worse(precision, w.precision);
    });
    return any ? { from, to, precision } : { ...NO_SPAN };
  }
  const sessionSpan = (model, no) => {
    const c = calOf(model), s = c && c.sessionSpans.get(Number(no));
    return s ? { from: s.from, to: s.to, precision: s.precision, source: s.source } : { ...NO_SPAN, source: null };
  };

  // The campaign's current narrative date: the latest logged session's end (its ig.end, else its latest event day),
  // else the latest recorded day. → { day, precision, source: { session } } (day null when nothing is dated).
  function currentDate(model) {
    const c = calOf(model);
    if (c && c.current) return c.current;
    return computeCurrent(model, c ? c.sessionSpans : new Map());
  }
  function computeCurrent(model, spans) {
    const logged = model.sessions.filter(s => !s.isStub && spans.has(s.no) && spans.get(s.no).to != null);
    const last = logged[logged.length - 1];
    if (last) { const sp = spans.get(last.no); return { day: sp.to, precision: sp.precision, source: { session: last.no } }; }
    const dated = model.events.map(e => ({ e, w: e.when || whenOf(e) })).filter(x => x.w.from != null);
    if (!dated.length) return { day: null, precision: "unknown", source: { session: null } };
    const top = dated.reduce((a, b) => (b.w.from > a.w.from ? b : a));
    return { day: top.w.from, precision: top.e.dayApprox ? "approximate" : "exact", source: { session: top.e.session } };
  }

  // Day → { eventIds (events starting that day, Chronicle order), spanIds (multi-day events going on that day),
  // sessionNos (sessions whose narrative span covers it), dueIds (commitments not settled whose deadline is that day),
  // doneIds (commitments settled that day: their old deadline no longer marks anything) }, in day order.
  // `events` (optional) restricts the events — e.g. the Chronicle's filtered list; spans and commitments stay.
  function dayIndex(model, events) {
    const c = calOf(model), out = new Map(), at = day => {
      if (!out.has(day)) out.set(day, { day, eventIds: [], spanIds: [], sessionNos: [], dueIds: [], doneIds: [] });
      return out.get(day);
    };
    (events || model.events).forEach(ev => {
      const w = ev.when || whenOf(ev);
      if (w.from == null) return;
      at(w.from).eventIds.push(ev.id);
      for (let d = w.from + 1; d <= w.to; d++) at(d).spanIds.push(ev.id);
    });
    if (c) {
      c.sessionSpans.forEach((sp, no) => { if (sp.from != null) for (let d = sp.from; d <= sp.to; d++) at(d).sessionNos.push(no); });
      (model.commitments || []).forEach(x => {
        const done = isSettled(x), day = done ? settledDay(model, x) : dueOf(model, x).day;
        if (day != null) at(day)[done ? "doneIds" : "dueIds"].push(x.id);
      });
    }
    const sorted = new Map([...out.entries()].sort((a, b) => a[0] - b[0]));
    sorted.forEach(v => { v.sessionNos.sort((a, b) => a - b); });
    return sorted;
  }

  // How a day stands in the story: "recorded"; "future", which the story has not reached; "before" the first record; or
  // "blank", passed with nothing recorded — which is not the same as nothing happening.
  function dayKind(model, day) {
    const c = calOf(model), x = c && c.index.get(day);
    if (x && (x.eventIds.length || x.spanIds.length || x.sessionNos.length)) return "recorded";
    if (c && c.current.day != null && day > c.current.day) return "future";
    return c && c.first != null && day < c.first ? "before" : "blank";
  }
  // A day's events as the calendar lists them: by the session that told them, the latest first, and inside each one by
  // scene — events one after another in the same place, in the order recorded. personIds = the party members recorded in
  // the scene, in the party's order. → [{ no, eventIds, scenes: [{ placeId, personIds, eventIds }] }]
  function dayScenes(model, eventIds) {
    const groups = [];
    arr(eventIds).forEach(id => {
      const ev = model.eventById.get(id), last = a => a[a.length - 1];
      if (!groups.length || last(groups).no !== ev.session) groups.push({ no: ev.session, eventIds: [], scenes: [] });
      const g = last(groups), placeId = ev.locationId || null;
      if (!g.scenes.length || last(g.scenes).placeId !== placeId) g.scenes.push({ placeId, personIds: [], eventIds: [] });
      g.eventIds.push(id); last(g.scenes).eventIds.push(id);
    });
    groups.forEach(g => g.scenes.forEach(s => {
      const who = new Set(s.eventIds.flatMap(id => model.eventById.get(id).characterIds));
      s.personIds = model.pcs.map(p => p.id).filter(id => who.has(id));
    }));
    return groups.reverse();
  }
  // The agenda's rows, newest first: { day } for every day with something on it, { from, to, missing, between } for the
  // days passed between two of them without a record. A gap also says what the session numbers around it already tell:
  // missing = [a, b], sessions without a chronicle between its two sides; between = [a, b], two consecutive sessions.
  // `asked` (the selected day) gets a row of its own when no other row holds it.
  function agendaRows(model, asked) {
    const c = calOf(model), days = [...c.index.keys()], rows = days.map(day => ({ day }));
    days.forEach((day, i) => {
      const from = days[i - 1] + 1, to = day - 1;
      if (!i || to < from || day > c.current.day) return;
      const a = Math.max(...c.index.get(from - 1).sessionNos), b = Math.min(...c.index.get(day).sessionNos);
      const unlogged = Array.from({ length: Math.max(0, isInt(b - a) ? b - a - 1 : 0) }, (x, k) => a + 1 + k).filter(n => { const s = model.sessionByNo.get(n); return !s || s.isStub; });
      rows.push({ from, to, missing: unlogged.length && unlogged.length === b - a - 1 ? [a + 1, b - 1] : null, between: b - a === 1 ? [a, b] : null });
    });
    if (dateKey(asked) && !c.index.has(asked) && !rows.some(r => r.from <= asked && asked <= r.to)) rows.push({ day: asked });
    return rows.sort((x, y) => (y.day || y.from) - (x.day || x.from));
  }

  // The narrative date of a day: { day, date, recorded, provisional }. `date` = the one to show: computed once the
  // definition is confirmed, the logs' own wording until then ("" when they give none). `recorded` = the logs' wording,
  // filled only when it says something else than `date`. `provisional` = an unconfirmed definition's reading, filled
  // only when it differs from the logs' (never to be shown as a fact).
  function dateInfo(model, day) {
    if (!isInt(day)) return { day: null, date: "", recorded: "", provisional: "" };
    const def = defOf(model), computed = formatDate(resolveDay(def, day));
    const wrote = (model && model.dayLabels && model.dayLabels[day]) || "", p = parseIgDay(wrote);
    const same = (p ? p.text : wrote).toLowerCase() === computed.toLowerCase();
    return { day, date: def.confirmed ? computed : wrote, recorded: def.confirmed && !same ? wrote : "", provisional: def.confirmed || same ? "" : computed };
  }
  // The campaign day of a date as a log wrote it ("39 Horisal 867 — the night before" → 39), by the logs' own table (igReader);
  // null when it cannot be read.
  const readDay = (model, text) => (calOf(model) ? calOf(model).read(text) : null);
  // The month a day falls in, as the calendar draws it: { name, year, days (its length), date, first (the campaign day of its
  // 1st) }; null without a confirmed calendar, whose dates are the only ones to show.
  function monthAt(model, day) {
    const def = calOf(model) && dateKey(day) && defOf(model), d = def && def.confirmed ? resolveDay(def, day) : null;
    return d ? { name: d.monthName, year: d.year, days: def.months[d.month].days, date: d.date, first: day - d.date + 1 } : null;
  }
  // Why the logs' wording of a day differs from its date: they went on counting past the month's last day ("40 Horisal
  // 867", and Horisal has 29) → { month, days }; null when they agree, or when that is not the reason.
  function recordedWhy(model, day) {
    const def = defOf(model), p = parseIgDay(dateInfo(model, day).recorded), mo = p && def.months[monthIndex(def, p.monthName)];
    return mo && p.date > mo.days ? { month: mo.name, days: mo.days } : null;
  }
  // A day as text: "Day 40 · <its date>" (dateInfo's); fmt "date" = only the date ("" when none is known).
  function labelFor(model, day, fmt) {
    if (!isInt(day)) return "";
    const date = dateInfo(model, day).date;
    if (fmt === "date") return date;
    const head = textOf(model)("common.day", `Day ${day}`, { n: day });
    return date ? `${head} · ${date}` : head;
  }

  // ── Commitments (data/commitments.json) ──────────────────────────────────────
  // [{ id, title, short?, summary?, status, responsibleIds?, setBy?: {eventId?, day?, personId?},
  //    deadline: {day? | after?: {amount, unit}, precision, text?}, resolution?: {eventId?, day?, note?},
  //    characterIds?, npcIds?, questIds?, eventIds? }] — English; Spanish in data/i18n/es-AR.json → commitments[id]
  // { title, short, summary, deadline: {text}, resolution: {note} }. One thing owed = one record. responsibleIds = who must
  // keep it, setBy.personId = who imposes it (characters or NPCs); characterIds/npcIds = who else is involved.
  // Status as the DM recorded it ("unknown" = the sources do not say how it stands: neither open nor overdue); the tone
  // reuses the quests' (cancelled → other, contracts CCR-4).
  const STATUS = { pending: "pending", fulfilled: "done", overdue: "failed", cancelled: "other", unknown: "other" };
  const STATUS_EN = { pending: "Pending", fulfilled: "Fulfilled", overdue: "Overdue", cancelled: "Cancelled", unknown: "Status unknown" };
  // What a commitment is about, drawn beside its name (the DM's decision): the only values `icon` may take, each a
  // drawing of js/chronicle-icons.js. Without one, or with any other: the hourglass.
  const COMMITMENT_ICONS = ["heart", "gem", "page", "castle", "forge", "axe"];
  // Its name in few words, for a tile (the DM's); without one, longer than this, or not translated when the title is, the
  // title. Presentation only: the title stays its name everywhere it is written whole.
  const SHORT_MAX = 28;
  const isShort = v => nonEmpty(v) && [...v.trim()].length <= SHORT_MAX;
  const UNITS = ["day", "hour"];
  const isDay = v => dateKey(v) != null;
  const isSettled = c => c.status === "fulfilled" || c.status === "cancelled";
  // The day it was settled: the recorded one, else its event's (null when neither is known).
  function settledDay(model, c) {
    const ev = c.resolution.eventId && model.eventById.get(c.resolution.eventId);
    return c.resolution.day != null ? c.resolution.day : ev && ev.when ? ev.when.from : null;
  }

  // When the clock started: the recorded day, else the day of the event that set it.
  function startOf(model, setBy) {
    if (isDay(setBy.day)) return { day: setBy.day, precision: "exact" };
    const ev = setBy.eventId && model.eventById.get(setBy.eventId);
    return ev && ev.when && ev.when.from != null ? { day: ev.when.from, precision: ev.when.precision } : { day: null, precision: "unknown" };
  }
  // The deadline as a window of days: a recorded day, or `after` counted from the start (hours at day granularity: the
  // day it falls on is not known, so the window spans both candidates and is approximate). `day` = the latest one. Out of
  // the calendar's reach = not known (validate says so).
  function dueOf(model, c) {
    const dl = c.deadline, none = { day: null, from: null, to: null, precision: "unknown" };
    if (!PRECISION.includes(dl.precision) || dl.precision === "unknown") return none;
    if (isDay(dl.day)) return { day: dl.day, from: dl.day, to: dl.day, precision: dl.precision };
    const a = dl.after, start = startOf(model, c.setBy);
    if (!a || start.day == null || !(typeof a.amount === "number" && a.amount > 0) || !UNITS.includes(a.unit)) return none;
    const span = a.unit === "day" ? a.amount : a.amount / 24;
    if (!isDay(start.day + Math.ceil(span))) return none;
    if (a.unit === "day") { const d = start.day + Math.round(a.amount); return { day: d, from: d, to: d, precision: worse(dl.precision, start.precision) }; }
    const from = start.day + Math.floor(span), to = start.day + Math.ceil(span);
    return { day: to, from, to, precision: worse(worse(dl.precision, start.precision), "approximate") };
  }

  // The deadline's day(s) in words: "Day 41", "≈ Day 41", "≈ Days 40–41"; "" when it is not known.
  function dueWhen(model, due) {
    if (due.day == null) return "";
    const L = textOf(model), about = due.precision === "exact" ? "" : "≈ ";
    if (due.from !== due.to) return about + L("days.range", `Days ${due.from}–${due.to}`, { a: due.from, b: due.to });
    return L(about ? "common.dayApprox" : "common.day", `${about}Day ${due.day}`, { n: due.day });
  }
  // The time left in words, as of the current date. No log records an hour, so a deadline in hours is never counted
  // down: it only says which day it falls on, and that the hour is not known.
  function leftWords(model, c, st) {
    const L = textOf(model);
    if (st.computed) return L("calendar.computedOverdue", "Overdue by the campaign's date (recorded as pending)");
    if (!st.remaining) return "";
    const { days, precision } = st.remaining, dl = c.deadline;
    if (dl.day == null && dl.after.unit === "hour" && days <= 1) {
      const sure = dl.precision === "exact" && startOf(model, c.setBy).precision === "exact";
      if (!st.dueNow) return sure ? L("calendar.hourNext", "Due the next day; the hour is not recorded") : L("calendar.hourNextApprox", "Due around the next day; the hour is not recorded");
      if (sure) return days ? L("calendar.hourSoon", "Due today or the next day; the hour is not recorded") : L("calendar.hourToday", "Due today; the hour is not recorded");
    }
    if (st.dueNow) return precision === "exact" ? L("calendar.dueToday", "Due today") : L("calendar.dueNow", "Due about now");
    const n = `${days} ${days === 1 ? "day" : "days"} left`;
    return precision === "exact" ? L("calendar.remaining", n, { count: days }) : L("calendar.remainingApprox", `about ${n}`, { count: days });
  }

  // The same in the few words a list has room for, beside the short deadline: "vence hoy", "queda 1 día"; only that the hour
  // is not recorded where the deadline is counted in hours. The whole phrase stays in leftText, and says no less.
  function hintWords(model, c, st) {
    const L = textOf(model), dl = c.deadline;
    if (st.computed) return L("calendar.short.overdue", "overdue");
    if (!st.remaining) return "";
    const { days, precision } = st.remaining;
    if (dl.day == null && dl.after.unit === "hour" && days <= 1) {
      const sure = dl.precision === "exact" && startOf(model, c.setBy).precision === "exact";
      if (!st.dueNow || (sure && days)) return L("calendar.short.hour", "hour not recorded");
      if (sure) return L("calendar.short.hourToday", "due today, hour not recorded");
    }
    if (st.dueNow) return precision === "exact" ? L("calendar.short.today", "due today") : L("calendar.short.now", "due about now");
    const n = `${days} ${days === 1 ? "day" : "days"} left`;
    return precision === "exact" ? L("calendar.short.left", n, { count: days }) : L("calendar.short.leftApprox", `≈ ${n}`, { count: days });
  }

  // A commitment as of the campaign's current date: the recorded status, what to display (a pending one past its latest
  // possible day shows as overdue, flagged `computed`), the deadline window and the narrative time left — with
  // dueText / leftText, the whole phrases every feature shows, and dueShort / dueHint, the same for a list ("≈ Día 41", "hora
  // no registrada"): "" when nothing can be said. Never the device clock: "today" is currentDate(model).
  function commitmentState(model, c) {
    const due = dueOf(model, c), cur = currentDate(model), known = due.to != null && cur.day != null;
    const overdue = c.status === "pending" && known && due.to < cur.day;
    const display = overdue ? "overdue" : c.status;
    const open = display === "pending" && known;
    const L = textOf(model), when = dueWhen(model, due);
    const st = {
      status: c.status, display, computed: overdue, tone: STATUS[display] || "other",
      label: L(`calendar.status.${display}`, STATUS_EN[display] || c.status),
      due, current: cur.day,
      remaining: open ? { days: due.to - cur.day, precision: worse(due.precision, cur.precision) } : null,
      dueNow: open && due.from <= cur.day && cur.day <= due.to,
      dueText: when ? L("calendar.due", `Deadline: ${when}`, { when }) : "", dueShort: when,
    };
    st.leftText = leftWords(model, c, st);
    st.dueHint = hintWords(model, c, st);
    return st;
  }
  // The one order of any list of commitments: what is owed before what is settled, the soonest deadline first, those
  // without a known day last, and by title.
  function orderCommitments(model, list) {
    return arr(list).map(c => ({ c, done: isSettled(c), due: dueOf(model, c).day }))
      .sort((a, b) => a.done - b.done || (a.due == null) - (b.due == null) || (a.due || 0) - (b.due || 0) || a.c.titleEn.localeCompare(b.c.titleEn))
      .map(x => x.c);
  }
  // The commitments still open — recorded pending (overdue by the narrative clock or not) or recorded overdue: a missed
  // deadline settles nothing, only a fulfilled or cancelled one is closed —, soonest deadline first;
  // optionally only a quest's or a person's (responsible or involved; not what someone imposes on others).
  function openCommitments(model, o) {
    const opt = o || {};
    return orderCommitments(model, (model.commitments || []).filter(c => (c.status === "pending" || c.status === "overdue")
      && (!opt.personId || [c.responsibleIds, c.characterIds, c.npcIds].some(ids => ids.includes(opt.personId)))
      && (!opt.questId || c.questIds.includes(opt.questId))));
  }
  // A list of commitments with the ones that belong together side by side: those one person demands of the same people,
  // else those of the one same quest. A group stands where its first one stood and keeps their order; a commitment on
  // its own is a group of one, with `by` null. What a group says is only what all of its commitments share (dueText,
  // leftText, dueShort and dueHint, "" when they differ); `display`, `label` and `tone` are those of the most pressing. Nothing is stored, and
  // every commitment keeps its own page, state and deadline.
  const PRESSING = ["overdue", "pending"];
  function groupCommitments(model, list) {
    const L = textOf(model), groups = new Map();
    arr(list).forEach(c => {
      const by = c.setBy.personId ? { kind: "character", id: c.setBy.personId } : c.questIds.length === 1 ? { kind: "quest", id: c.questIds[0] } : null;
      const key = by ? `${by.kind}:${by.id}|${[...c.responsibleIds].sort().join()}` : `commitment:${c.id}`;
      if (!groups.has(key)) groups.set(key, { key, by, items: [] });
      groups.get(key).items.push({ c, state: commitmentState(model, c) });
    });
    const rank = s => (PRESSING.includes(s.display) ? PRESSING.indexOf(s.display) : PRESSING.length);
    return [...groups.values()].map(({ key, by, items }) => {
      const same = k => (items.every(x => x.state[k] === items[0].state[k]) ? items[0].state[k] : "");
      const top = items.map(x => x.state).reduce((a, b) => (rank(b) < rank(a) ? b : a)), one = items.length === 1;
      const who = !one && by.kind === "character" ? model.personById.get(by.id).name : "";
      return { key, by: one ? null : by, items: items.map(x => x.c), responsibleIds: items[0].c.responsibleIds,
        title: one ? items[0].c.title : who ? L("calendar.groupBy", `What ${who} demands`, { who }) : model.questById.get(by.id).title,
        display: top.display, label: top.label, tone: top.tone, dueText: same("dueText"), leftText: same("leftText"), dueShort: same("dueShort"), dueHint: same("dueHint") };
    });
  }
  // The commitments settled in a session (fulfilled or cancelled by one of its events), in the story's order. A bare
  // resolution.day cannot say which session told it.
  function settledIn(model, sessionNo) {
    const by = c => (isSettled(c) && c.resolution.eventId ? model.eventById.get(c.resolution.eventId) : null);
    return (model.commitments || []).filter(c => by(c) && by(c).session === Number(sessionNo)).sort((a, b) => by(a).chronoIndex - by(b).chronoIndex);
  }

  function buildCommitments(model, raw, ctx) {
    const list = Array.isArray(raw.commitments) ? raw.commitments : [];
    const commitments = [], byId = new Map();
    const known = (ids, byIdMap) => uniq(arr(ids).map(str)).filter(id => byIdMap.has(id));
    list.forEach(r => {
      if (!isObj(r) || !nonEmpty(r.id) || byId.has(r.id) || !nonEmpty(r.title)) return;   // reported by validate()
      const tr = ctx.overlay("commitments", r.id) || {}, trd = isObj(tr.deadline) ? tr.deadline : {}, trr = isObj(tr.resolution) ? tr.resolution : {};
      const sb = isObj(r.setBy) ? r.setBy : {}, dl = isObj(r.deadline) ? r.deadline : {}, rs = isObj(r.resolution) ? r.resolution : {};
      const ev = id => (nonEmpty(id) && model.eventById.has(id) ? id : null);
      const titleEn = r.title.trim(), summaryEn = str(r.summary).trim(), textEn = str(dl.text).trim(), noteEn = str(rs.note).trim();
      const c = {
        id: r.id, title: ctx.pickStr(tr, "title", titleEn), titleEn,
        short: isShort(r.short) && isShort(tr.short) ? tr.short.trim() : isShort(r.short) && !nonEmpty(tr.title) ? r.short.trim() : ctx.pickStr(tr, "title", titleEn),
        summary: summaryEn ? ctx.pickStr(tr, "summary", summaryEn) : "", summaryEn,
        status: str(r.status), icon: COMMITMENT_ICONS.includes(r.icon) ? r.icon : null,
        responsibleIds: known(r.responsibleIds, model.personById),
        setBy: { eventId: ev(sb.eventId), day: isDay(sb.day) ? sb.day : null, personId: known(sb.personId, model.personById)[0] || null },
        deadline: { day: isDay(dl.day) ? dl.day : null, after: isObj(dl.after) ? { amount: dl.after.amount, unit: dl.after.unit } : null,
          precision: PRECISION.includes(dl.precision) ? dl.precision : "unknown", text: textEn ? ctx.pickStr(trd, "text", textEn) : "", textEn },
        resolution: { eventId: ev(rs.eventId), day: isDay(rs.day) ? rs.day : null, note: noteEn ? ctx.pickStr(trr, "note", noteEn) : "", noteEn },
        characterIds: known(r.characterIds, model.personById), npcIds: known(r.npcIds, model.personById),
        questIds: known(r.questIds, model.questById), eventIds: known(r.eventIds, model.eventById),
      };
      c.personIds = uniq([...c.responsibleIds, c.setBy.personId, ...c.characterIds, ...c.npcIds].filter(Boolean));
      c.linkedEventIds = uniq([c.setBy.eventId, c.resolution.eventId, ...c.eventIds].filter(Boolean))
        .sort((a, b) => model.eventById.get(a).chronoIndex - model.eventById.get(b).chronoIndex);
      c.sessionNos = uniq(c.linkedEventIds.map(id => model.eventById.get(id).session).filter(n => n != null)).sort((a, b) => a - b);
      c.dayNos = uniq([startOf(model, c.setBy).day, dueOf(model, c).day, settledDay(model, c)].filter(d => d != null));
      // The universal search: names (both languages), own text, then what it is linked to.
      const nested = (field, key, base) => [base, ...ctx.overlays.map(o => { const x = o && o.commitments && o.commitments[c.id]; return x && isObj(x[field]) ? x[field][key] : null; })];
      c.name = c.title; c.nameEn = titleEn;
      c.nameKeys = ctx.foldAll(ctx.variants("commitments", c.id, "title", titleEn));
      c.searchText = ctx.fold([...ctx.variants("commitments", c.id, "title", titleEn), ...ctx.variants("commitments", c.id, "short", str(r.short)), ...ctx.variants("commitments", c.id, "summary", summaryEn),
        ...nested("deadline", "text", textEn), ...nested("resolution", "note", noteEn), ...ctx.vocab(`calendar.status.${c.status}`, STATUS_EN[c.status] || c.status)]
        .filter(nonEmpty).join(" • "));
      const names = [...c.personIds.map(id => model.personById.get(id)), ...c.questIds.map(id => model.questById.get(id)),
        ...c.linkedEventIds.map(id => model.eventById.get(id))].flatMap(x => x.nameKeys);
      c.contextText = ctx.fold(names.join(" • "));
      commitments.push(c); byId.set(c.id, c);
    });
    // Reverse indexes on the base entities.
    [...model.events, ...model.people, ...model.quests].forEach(x => { x.commitmentIds = []; });
    commitments.forEach(c => {
      c.linkedEventIds.forEach(id => model.eventById.get(id).commitmentIds.push(c.id));
      c.personIds.forEach(id => model.personById.get(id).commitmentIds.push(c.id));
      c.questIds.forEach(id => model.questById.get(id).commitmentIds.push(c.id));
    });
    model.commitments = commitments;
    model.commitmentById = byId;
  }

  function validateCommitments(raw, model, report) {
    if (raw.commitments == null) return;
    if (!Array.isArray(raw.commitments)) { report("error", "calendar.notArray", "commitments.json must be a JSON array of commitments"); return; }
    const seen = new Set(), cur = currentDate(model);
    raw.commitments.forEach((r, i) => {
      const at = isObj(r) && nonEmpty(r.id) ? `commitments.json "${r.id}"` : `commitments.json[${i}]`;
      if (!isObj(r) || !nonEmpty(r.id)) { report("error", "calendar.commitment.noId", `${at}: a commitment needs an id`); return; }
      if (seen.has(r.id)) { report("error", "calendar.commitment.duplicateId", `${at}: duplicate id (the first one is used)`); return; }
      seen.add(r.id);
      if (!nonEmpty(r.title)) report("error", "calendar.commitment.noTitle", `${at}: a commitment needs a title (not shown without one)`);
      if (!STATUS[r.status]) report("error", "calendar.commitment.badStatus", `${at}: status must be one of ${Object.keys(STATUS).join(", ")}`);
      if (r.short != null && !isShort(r.short)) report("error", "calendar.commitment.badShort", `${at}: short must be a text of ${SHORT_MAX} characters at most (the title is shown)`);
      if (r.icon != null && !COMMITMENT_ICONS.includes(r.icon)) report("warning", "calendar.unknownIcon", `${at}: icon "${r.icon}" is not one of ${COMMITMENT_ICONS.join(", ")} (shown with the hourglass)`);
      const unknown = (what, ids, has) => arr(ids).forEach(id => { if (!has(str(id))) report("error", "calendar.commitment.unknownRef", `${at}: unknown ${what} "${id}"`); });
      const sb = isObj(r.setBy) ? r.setBy : {}, rs = isObj(r.resolution) ? r.resolution : {};
      [r.responsibleIds, sb.personId, r.characterIds, r.npcIds].forEach(ids => unknown("person", ids, id => model.personById.has(id)));
      unknown("quest", r.questIds, id => model.questById.has(id));
      unknown("event", r.eventIds, id => model.eventById.has(id));
      if (sb.eventId != null) unknown("setBy event", [sb.eventId], id => model.eventById.has(id));
      if (rs.eventId != null) unknown("resolution event", [rs.eventId], id => model.eventById.has(id));
      const bad = msg => report("error", "calendar.commitment.badDeadline", `${at}: ${msg}`);
      if (sb.day != null && !isDay(sb.day)) bad(`setBy.day must be ${A_DAY}`);
      if (rs.day != null && !isDay(rs.day)) bad(`resolution.day must be ${A_DAY}`);
      const dl = r.deadline;
      if (!isObj(dl)) { bad("needs a deadline { day | after, precision } (precision \"unknown\" when the source gives none)"); return; }
      if (!PRECISION.includes(dl.precision)) bad(`deadline.precision must be one of ${PRECISION.join(", ")}`);
      if (dl.day != null && !isDay(dl.day)) bad(`deadline.day must be ${A_DAY}`);
      if (dl.after != null) {
        const a = isObj(dl.after) ? dl.after : {};
        if (!(typeof a.amount === "number" && isFinite(a.amount) && a.amount > 0)) bad("deadline.after.amount must be a number above 0");
        if (!UNITS.includes(a.unit)) bad(`deadline.after.unit must be one of ${UNITS.join(", ")}`);
        if (dl.day != null) bad("deadline: give a day or an amount after the start, not both");
        const start = startOf(model, { day: sb.day, eventId: model.eventById.has(str(sb.eventId)) ? sb.eventId : null }).day;
        if (start == null) bad("deadline.after counts from setBy, which has no day (setBy.day, or a dated setBy.eventId)");
        else if (a.amount > 0 && UNITS.includes(a.unit) && !isDay(start + Math.ceil(a.unit === "day" ? a.amount : a.amount / 24))) bad(`deadline.after ends past day ${LAST_DAY}, the calendar's last`);
      }
      if (PRECISION.includes(dl.precision) && dl.precision !== "unknown" && dl.day == null && dl.after == null) bad(`deadline.precision "${dl.precision}" needs a day or an amount after the start`);
      const c = model.commitmentById && model.commitmentById.get(r.id);
      if (!c) return;
      const st = commitmentState(model, c), start = startOf(model, c.setBy);
      if (st.due.to != null && start.day != null && st.due.to < start.day) report("error", "calendar.commitment.deadlineBeforeStart", `${at}: the deadline (day ${st.due.to}) comes before it was set (day ${start.day})`);
      if (st.computed) report("warning", "calendar.commitment.overdueNotMarked", `${at}: still "pending" but its deadline (day ${st.due.to}) is before the campaign's current date (day ${cur.day}) — shown as overdue`);
      if (c.status === "overdue" && !(st.due.to != null && cur.day != null && st.due.to < cur.day)) report("warning", "calendar.commitment.overdueNotDue", `${at}: marked "overdue" but its deadline has not passed by the campaign's current date`);
      if ((c.status === "fulfilled" || c.status === "cancelled") && !c.resolution.eventId) report("warning", "calendar.commitment.resolvedWithoutEvent", `${at}: ${c.status} without resolution.eventId — link the event that settled it`);
    });
  }

  function checkTranslations(raw, content, report) {
    const tr = content && isObj(content.commitments) ? content.commitments : null;
    if (!tr) return;
    const src = new Map((Array.isArray(raw.commitments) ? raw.commitments : []).filter(r => isObj(r) && nonEmpty(r.id)).map(r => [r.id, r]));
    Object.keys(tr).forEach(id => {
      const r = src.get(id), t = isObj(tr[id]) ? tr[id] : {};
      if (!r) { report("warning", "calendar.i18n.unknown", `unknown commitment "${id}"`); return; }
      if (nonEmpty(t.short) && !isShort(t.short)) report("warning", "calendar.i18n.longShort", `commitment "${id}": short is longer than ${SHORT_MAX} characters — the title is shown`);
      [["summary", t.summary, r.summary], ["short", t.short, r.short], ["deadline.text", isObj(t.deadline) && t.deadline.text, isObj(r.deadline) && r.deadline.text],
        ["resolution.note", isObj(t.resolution) && t.resolution.note, isObj(r.resolution) && r.resolution.note]]
        .forEach(([k, mine, en]) => { if (nonEmpty(mine) && !nonEmpty(en)) report("warning", "calendar.i18n.noSource", `commitment "${id}": ${k} has no English source — it is never shown`); });
    });
  }

  // ── The extension ────────────────────────────────────────────────────────────
  function build(model, raw, ctx) {
    const def = CALENDARS[ACTIVE];
    model.events.forEach(ev => { ev.when = whenOf(ev); });
    // The DM's own pairs: recorded igDate → campaign day (first exact event per label).
    const labelDays = new Map();
    model.events.forEach(ev => { const p = parseIgDay(ev.igDate); if (p && ev.campaignDay != null && !ev.dayApprox && !labelDays.has(p.text)) labelDays.set(p.text, ev.campaignDay); });
    const rawSessions = isObj(raw.sessions) ? raw.sessions : {};
    const sessionSpans = new Map(), read = igReader(def, labelDays);
    model.sessions.forEach(s => {
      const src = rawSessions[String(s.no)];
      const ig = src && isObj(src.ig) ? src.ig : {};
      sessionSpans.set(s.no, sessionSpanOf(s, ig, read, model.eventById));
    });
    const cal = { def, labelDays, sessionSpans, read, L: ctx.L };
    model.calendar = cal;
    cal.current = computeCurrent(model, sessionSpans);
    buildCommitments(model, raw, ctx);
    cal.index = dayIndex(model);
    // The recorded narrative's bounds (events and session spans; a deadline beyond them does not stretch them).
    const bounds = [...cal.index.values()].filter(v => v.eventIds.length || v.spanIds.length || v.sessionNos.length).map(v => v.day);
    cal.first = bounds.length ? bounds[0] : null;
    cal.last = bounds.length ? bounds[bounds.length - 1] : null;
  }

  // Whether a recorded date fits its campaign day: as the definition's date for it, or in the logs' running count —
  // the days numbered from the epoch as if its month never ended.
  function fitsDay(def, p, day) {
    const mine = resolveDay(def, day), month = monthIndex(def, p.monthName), e = def.epoch;
    return (p.date === mine.date && month === mine.month && p.year === mine.year)
      || (month === e.month && p.year === e.year && e.day + p.date - e.date === day);
  }
  // The recorded dates that fit their day in neither way, once each, by day: [{ day, recorded, computed }].
  function dateMismatches(model, def) {
    const out = new Map();
    model.events.forEach(ev => {
      const p = parseIgDay(ev.igDate), day = ev.campaignDay;
      if (p && day != null && !ev.dayApprox && !fitsDay(def, p, day)) out.set(`${day} ${p.text}`, { day, recorded: p.text, computed: formatDate(resolveDay(def, day)) });
    });
    return [...out.values()].sort((a, b) => a.day - b.day);
  }

  function validate(raw, model, report) {
    const cal = model.calendar;
    if (!cal) return;
    validateCommitments(raw, model, report);
    // A recorded date that fits its day neither by the calendar nor by the logs' own count: a slip in one of the two
    // numbers. An unconfirmed definition is not authoritative, so it never calls a recorded date wrong.
    if (cal.def.confirmed) dateMismatches(model, cal.def).forEach(x =>
      report("warning", "calendar.igDateMismatch", `campaign day ${x.day} is recorded as "${x.recorded}", which is neither its date in the ${cal.def.id} calendar ("${x.computed}") nor the logs' count from ${formatDate(resolveDay(cal.def, cal.def.epoch.day))} — check campaignDay and igDate`));
    model.sessions.forEach(s => {
      const sp = cal.sessionSpans.get(s.no);
      if (!sp) return;
      sp.unparsed.forEach(side => report("warning", "calendar.sessionIgUnparsed", `Session ${s.no}: ig.${side} has no date the calendar can read — its span comes from its events`));
      if (sp.reversed) report("warning", "calendar.sessionIgReversed", `Session ${s.no}: ig.end comes before ig.start — its span comes from its events`);
      if (sp.from == null) return;
      s.eventIds.forEach(id => {
        const ev = model.eventById.get(id), w = ev.when;
        if (w.from != null && (w.from < sp.from || w.to > sp.to))
          report("warning", "calendar.eventOutsideSession", `Event "${id}" (day ${w.from}) lies outside session ${s.no}'s narrative span (days ${sp.from}–${sp.to})`);
      });
    });
    // An event's day, within the calendar's reach; the optional fields (decision D4): campaignDayEnd, datePrecision.
    (Array.isArray(raw.events) ? raw.events : []).forEach(e => {
      if (!isObj(e) || !e.id) return;
      if (e.campaignDay != null && !dateKey(e.campaignDay)) report("error", "calendar.event.badDay", `Event "${e.id}": campaignDay must be ${A_DAY}`);
      if (e.campaignDayEnd != null && !(dateKey(e.campaignDayEnd) && isInt(e.campaignDay) && e.campaignDayEnd >= e.campaignDay))
        report("error", "calendar.event.badDayEnd", `Event "${e.id}": campaignDayEnd must be ${A_DAY}, on or after its campaignDay`);
      if (e.datePrecision != null && (!PRECISION.includes(e.datePrecision) || (e.datePrecision === "unknown" && e.campaignDay != null)))
        report("error", "calendar.event.badPrecision", PRECISION.includes(e.datePrecision)
          ? `Event "${e.id}": datePrecision "unknown" with a campaignDay — record one or the other`
          : `Event "${e.id}": datePrecision must be one of ${PRECISION.join(", ")}`);
    });
  }

  const extension = { id: "calendar", order: 10, files: ["commitments"], kinds: { commitment: m => m.commitmentById },
    build, validate, checkTranslations,
    // The universal search: a commitment by its title (both languages), its own texts, then who and what it is linked to.
    // A number = the commitments of that session's events, or — a campaign day — those set, due or settled that day.
    search: { kind: "commitment", entries: m => m.commitments || [], tie: c => c.titleEn,
      byNumber: (c, no, num) => (num && num.day ? c.dayNos.includes(no) : c.sessionNos.includes(no)) },
    // What other features may call, through ChronicleModel.peer("calendar") (contract v1.3): pure, signatures fixed.
    api: { spanOf, dateKey, dateInfo, labelFor, readDay, monthAt, currentDate, sessionSpan, dayIndex, commitmentState, openCommitments, groupCommitments, settledIn } };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return {
    extension, CALENDARS, ACTIVE, PRECISION,
    dateKey, monthKey, parseDateKey, yearLength, resolveDay, dayOf, monthGrid, parseIgDay, formatDate,
    whenOf, spanOf, sessionSpan, currentDate, dayIndex, dayKind, dayScenes, agendaRows, dateInfo, readDay, monthAt, recordedWhy, labelFor, dateMismatches,
    STATUS, COMMITMENT_ICONS, SHORT_MAX, commitmentState, orderCommitments, openCommitments, groupCommitments, settledIn, dueWhen,
  };
});
