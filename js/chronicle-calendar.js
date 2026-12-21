// ── Chronicle calendar — the campaign's narrative calendar and its commitments
// Pure data module (no DOM; window.ChronicleCalendar in the page, module.exports in Node). Plan:
// docs/plans/CAMPAIGN_CALENDAR_PLAN.md; contracts: docs/plans/SHARED_ARCHITECTURE.md §3 (ChronicleModel.use — build()
// writes only this feature's namespace and the reverse indexes event.when / event|person|quest.commitmentIds).
//
// The one place where narrative dates are computed. Rules:
//   - A day's position comes ONLY from the event's campaignDay (never parsed out of igDate); recorded igDate texts are
//     shown verbatim. Day keys ("d0040") are calendar-independent, so they survive any decision about month lengths.
//   - The calendar definition (months, lengths, epoch) is data: CALENDARS[ACTIVE]. Only the month grid's names and the
//     computed "N Month YYYY" depend on it. While a definition is not `confirmed`, computed dates are never shown as
//     facts (labelFor falls back to the recorded label) and the view keeps the agenda as its default.
//   - No device clock: "now" is the campaign's current date (currentDate), derived from the session logs.
//   - Reverse-index properties on base entities are non-enumerable, so the base model stays deep-equal with this
//     module loaded (tests/extensions.test.js, tests/calendar.test.js).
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
  // A property the base model's deep-equal comparison does not see (own, non-enumerable, replaceable on rebuild).
  const hide = (obj, key, value) => Object.defineProperty(obj, key, { value, writable: true, configurable: true, enumerable: false });

  // ── Calendar definitions ───────────────────────────────────────────────────
  // Exandria's calendar (Tal'Dorei Campaign Setting / Explorer's Guide to Wildemount): 11 months, 328 days, 7-day
  // weeks. Horisal = 29 days and the 328-day year are well attested; the other month lengths are from secondary
  // sources and wait for a check against the book (`verified`). EPOCH: campaign day 1 = 1 Horisal 867 PD, supported by
  // the recorded pairs of days 26 and 29. `confirmed: false` until the DM answers D1 (the data records "32…40 Horisal
  // 867", past canon Horisal's 29 days): see docs/calendar.md. Weekday of the epoch unknown → no weekday headers.
  const CALENDARS = {
    exandria: {
      id: "exandria", era: "PD", weekLength: 7, confirmed: false,
      source: "Tal'Dorei Campaign Setting; Explorer's Guide to Wildemount",
      epoch: { day: 1, year: 867, month: 0, date: 1 },
      months: [
        { key: "horisal", name: "Horisal", days: 29, verified: true },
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
  // Day "d0040" (campaign day, 4 digits). Month "m0867-02" (year, 1-based month of the definition; `month` is 0-based
  // everywhere else in this module).
  const dateKey = day => (isInt(day) && day >= 1 && day <= 9999 ? `d${pad(day, 4)}` : null);
  const monthKey = (year, month) => (isInt(year) && year >= 0 && year <= 9999 && isInt(month) && month >= 0 && month <= 98 ? `m${pad(year, 4)}-${pad(month + 1, 2)}` : null);
  function parseDateKey(key, def) {
    const s = str(key);
    let m = /^d(\d{4})$/.exec(s);
    if (m) { const day = +m[1]; return day >= 1 ? { type: "day", day } : null; }
    m = /^m(\d{4})-(\d{2})$/.exec(s);
    if (m) {
      const month = +m[2] - 1, months = def ? def.months.length : 99;
      return month >= 0 && month < months ? { type: "month", year: +m[1], month } : null;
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
  // A month's days (campaign day of each date), with its neighbours for navigation. Dates are laid out from the 1st:
  // the weekday of any date is unknown, so the grid has no weekday columns to align to.
  function monthGrid(def, year, month) {
    const mo = def && def.months[month];
    if (!mo || !isInt(year)) return null;
    const step = (y, m, by) => { let mm = m + by, yy = y; while (mm < 0) { mm += def.months.length; yy--; } while (mm >= def.months.length) { mm -= def.months.length; yy++; } return { year: yy, month: mm, key: monthKey(yy, mm), name: def.months[mm].name }; };
    const first = dayOf(def, { year, month, date: 1 });
    const days = Array.from({ length: mo.days }, (x, i) => ({ date: i + 1, day: first + i, key: dateKey(first + i) }));
    return { year, month, name: mo.name, key: monthKey(year, month), weekLength: def.weekLength || 7, days,
      prev: step(year, month, -1), next: step(year, month, 1), prevYear: { ...step(year - 1, month, 0) }, nextYear: { ...step(year + 1, month, 0) } };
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
  // label = the recorded igDate verbatim. No day (or datePrecision "unknown") → from/to null, precision "unknown".
  function whenOf(ev) {
    const raw = ev.raw || ev, label = str(ev.igDate);
    const recorded = PRECISION.includes(raw.datePrecision) ? raw.datePrecision : null;
    if (ev.campaignDay == null || recorded === "unknown") return { from: null, to: null, precision: "unknown", source: null, label, key: null };
    const from = ev.campaignDay;
    const to = isInt(raw.campaignDayEnd) && raw.campaignDayEnd >= from ? raw.campaignDayEnd : from;
    const source = ev.dayApprox ? "inferred" : isInt(raw.campaignDay) ? "campaignDay" : "igLabel";
    const precision = recorded || (ev.dayApprox ? "approximate" : "exact");
    return { from, to, precision, source, label, key: dateKey(from) };
  }

  // ── Sessions: the narrative span of each logged session ──────────────────────
  // From its English ig.start / ig.end, read through the DM's own pairs (an event recorded on "32 Horisal 867" is on
  // campaign day 32), else through the definition; a side that cannot be read falls back to the session's event days.
  // → { from, to, precision, source: "ig"|"events"|null, unparsed: [side], reversed }
  function sessionSpanOf(def, s, rawIg, labelDays, eventById) {
    const evs = s.eventIds.map(id => eventById.get(id)), inferred = evs.some(e => e.dayApprox);
    const ends = evs.map(e => e.when).filter(w => w.from != null);
    const days = ends.length ? [Math.min(...ends.map(w => w.from)), Math.max(...ends.map(w => w.to))] : [];
    const read = text => { const p = parseIgDay(text); if (!p) return null; return labelDays.has(p.text) ? labelDays.get(p.text) : dayOfParsed(def, p); };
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
    const dated = model.events.filter(e => e.campaignDay != null);
    if (!dated.length) return { day: null, precision: "unknown", source: { session: null } };
    const top = dated.reduce((a, b) => (b.campaignDay > a.campaignDay ? b : a));
    return { day: top.campaignDay, precision: top.dayApprox ? "approximate" : "exact", source: { session: top.session } };
  }

  // Day → { eventIds (events starting that day, Chronicle order), spanIds (multi-day events going on that day),
  // sessionNos (sessions whose narrative span covers it), dueIds (commitments due that day) }, in day order.
  // `events` (optional) restricts the events — e.g. the Chronicle's filtered list; spans and deadlines stay.
  function dayIndex(model, events) {
    const c = calOf(model), out = new Map(), at = day => {
      if (!out.has(day)) out.set(day, { day, eventIds: [], spanIds: [], sessionNos: [], dueIds: [] });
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
      (model.commitments || []).forEach(x => { const st = commitmentState(model, x); if (st.due.day != null) at(st.due.day).dueIds.push(x.id); });
    }
    const sorted = new Map([...out.entries()].sort((a, b) => a[0] - b[0]));
    sorted.forEach(v => { v.sessionNos.sort((a, b) => a - b); });
    return sorted;
  }

  // A day as text: "Day 40 · 40 Horisal 867" — the recorded label verbatim; without one, the definition's date only when
  // the definition is confirmed. fmt "date" = only the narrative date ("" when none is known).
  function labelFor(model, day, fmt) {
    if (!isInt(day)) return "";
    const c = calOf(model), def = defOf(model);
    const recorded = (model && model.dayLabels && model.dayLabels[day]) || "";
    const date = recorded || (def.confirmed ? formatDate(resolveDay(def, day)) : "");
    if (fmt === "date") return date;
    const L = c && c.L ? c.L : (k, fb) => fb;
    const head = L("common.day", `Day ${day}`, { n: day });
    return date ? `${head} · ${date}` : head;
  }

  // ── Commitments (filled in by the next step) ─────────────────────────────────
  function commitmentState(model, c) {
    return { status: c.status, display: c.status, computed: false, tone: "other", due: { day: null, from: null, to: null, precision: "unknown" }, remaining: null, dueNow: false };
  }

  // ── The extension ────────────────────────────────────────────────────────────
  function build(model, raw, ctx) {
    const def = CALENDARS[ACTIVE];
    model.events.forEach(ev => hide(ev, "when", whenOf(ev)));
    // The DM's own pairs: recorded igDate → campaign day (first exact event per label).
    const labelDays = new Map();
    model.events.forEach(ev => { const p = parseIgDay(ev.igDate); if (p && ev.campaignDay != null && !ev.dayApprox && !labelDays.has(p.text)) labelDays.set(p.text, ev.campaignDay); });
    const rawSessions = isObj(raw.sessions) ? raw.sessions : {};
    const sessionSpans = new Map();
    model.sessions.forEach(s => {
      const src = rawSessions[String(s.no)];
      const ig = src && isObj(src.ig) ? src.ig : {};
      sessionSpans.set(s.no, sessionSpanOf(def, s, ig, labelDays, model.eventById));
    });
    const cal = { def, labelDays, sessionSpans, L: ctx.L };
    model.calendar = cal;
    cal.current = computeCurrent(model, sessionSpans);
    cal.index = dayIndex(model);
    const bounds = [...cal.index.keys()];
    cal.first = bounds.length ? bounds[0] : null;
    cal.last = bounds.length ? bounds[bounds.length - 1] : null;
  }

  // Days whose recorded date (model.dayLabels) the definition reads as another date: [{ day, recorded, computed }].
  function dateMismatches(model, def) {
    return Object.keys(model.dayLabels).map(Number).sort((a, b) => a - b).map(day => {
      const recorded = model.dayLabels[day], p = parseIgDay(recorded), mine = resolveDay(def, day);
      if (!p || !mine || (p.date === mine.date && monthIndex(def, p.monthName) === mine.month && p.year === mine.year)) return null;
      return { day, recorded, computed: formatDate(mine) };
    }).filter(Boolean);
  }

  function validate(raw, model, report) {
    const cal = model.calendar;
    if (!cal) return;
    // A recorded date a confirmed definition reads differently, once per day. An unconfirmed definition (D1 pending)
    // is not authoritative, so it never calls the recorded dates wrong (dateMismatches lists them for the docs/tests).
    if (cal.def.confirmed) dateMismatches(model, cal.def).forEach(x =>
      report("warning", "calendar.igDateMismatch", `campaign day ${x.day} is recorded as "${x.recorded}", which the ${cal.def.id} calendar counts as "${x.computed}" — the recorded text is shown as it is`));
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
    // Optional event fields (decision D4): campaignDayEnd, datePrecision.
    (Array.isArray(raw.events) ? raw.events : []).forEach(e => {
      if (!isObj(e) || !e.id) return;
      if (e.campaignDayEnd != null && !(isInt(e.campaignDayEnd) && isInt(e.campaignDay) && e.campaignDayEnd >= e.campaignDay))
        report("error", "calendar.event.badDayEnd", `Event "${e.id}": campaignDayEnd must be a whole campaign day, on or after its campaignDay`);
      if (e.datePrecision != null && (!PRECISION.includes(e.datePrecision) || (e.datePrecision === "unknown" && e.campaignDay != null)))
        report("error", "calendar.event.badPrecision", PRECISION.includes(e.datePrecision)
          ? `Event "${e.id}": datePrecision "unknown" with a campaignDay — record one or the other`
          : `Event "${e.id}": datePrecision must be one of ${PRECISION.join(", ")}`);
    });
  }

  const extension = { id: "calendar", order: 10, files: ["commitments"], kinds: { commitment: m => m.commitmentById }, build, validate };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return {
    extension, CALENDARS, ACTIVE, PRECISION,
    dateKey, monthKey, parseDateKey, yearLength, resolveDay, dayOf, monthGrid, parseIgDay, formatDate,
    whenOf, spanOf, sessionSpan, currentDate, dayIndex, labelFor, dateMismatches, commitmentState,
  };
});
