# Campaign calendar — technical notes

> Folded into the shared documentation at integration ([features](features.md#the-campaign-calendar), [data model](data-model.md#commitmentsjson--promises-and-deadlines), [architecture](architecture.md#campaign-features-extensions), [development](development.md#tests)); kept for the engineer-level detail. Where they differ, the shared docs and the code win.

Notes from the calendar engineer for the Technical Lead to fold into `architecture.md`, `data-model.md`,
`features.md` and `development.md`. Feature id `calendar`, order 10, file `commitments`, kind `commitment`.

## Files

| File | What it is |
|------|------------|
| `js/chronicle-calendar.js` | `window.ChronicleCalendar` (+ `module.exports`): pure, no DOM, no clock. The calendar definition, keys, `event.when`, spans, the current date, the day index, commitments (normalise, state, validate, translations, search). Registers `ChronicleModel.use(extension)`. |
| `js/chronicle-calendar-view.js` | `ChronicleViews.register({id:"calendar"})`: the Chronicle's `calendar` mode, the `commitment` detail page, blocks on `event`/`character`/`quest`/`session`, the event action, the search row. `ui.*` only. |
| `locales/calendar.{en,es-AR}.js` | Namespace `calendar`, identical keys. |
| `css/calendar.css` | `.cc-cal*`, `.cc-commit`; Grimorio tokens only; sizes adapt with `clamp()`; one `@media` (<720 px) hides the keyboard hint. |
| `tests/calendar.test.js` | 17 unit tests (fixtures + real data). |
| `tests/browser/calendar.mjs` | 10 browser checks (run by `tests/browser/features.mjs`). |

## The model

- **`event.when`** = `{from, to, precision, source, label, key}` on every event (an ordinary property, contract v1.2).
  `from` = `campaignDay`; `to` = `campaignDayEnd` (optional, ≥ `campaignDay`) else `from`; `precision` = the
  optional `datePrecision` (`exact` | `approximate` | `unknown`) else `exact` when recorded; `source` =
  `campaignDay` | `inferred` (a day the base model filled in from the event's neighbours in its session, `dayApprox`; `approximate`) | `null` (`precision: "unknown"`).
  `label` = the recorded `igLabel`/`igDate`, verbatim; `key` = `dateKey(from)`.
- **`model.calendar`** = `{def, labelDays, sessionSpans, current, index, first, last, L}`.
  `labelDays` = the DM's own `igDate → campaignDay` pairs (independent of the definition), used to read a session
  log's `ig.start`/`ig.end`.
- **Signatures consumed by other features** (keep) — registered as the extension's `api` and reached with
  `ChronicleModel.peer("calendar")` (contract v1.3; null when the calendar is not loaded): `spanOf(model, eventIds) → {from, to, precision}`
  (an undated or approximate event makes the span `approximate`; none dated → `{from:null,to:null,precision:"unknown"}`),
  `sessionSpan(model, no)`, `currentDate(model) → {day, precision, source:{session}}`, `dayIndex(model, events?)` →
  `Map(day → {day, eventIds, spanIds, sessionNos, dueIds})`, `labelFor(model, day, fmt)`, `dateKey(day)` → `"d0040"`,
  `monthKey(year, month0)` → `"m0867-02"`, `parseDateKey(key, def)`.
- **Commitments** (`data/commitments.json`, an array, optional — 404 = none):
  `{id, title, summary?, status: pending|fulfilled|overdue|cancelled, setBy: {eventId}|{day},
  deadline: {day | after:{amount, unit: day|hour}, precision: exact|approximate|unknown, text?}, resolution?: {eventId?, day?, note?},
  characterIds[], npcIds[], questIds[], eventIds[]}`. Reverse `commitmentIds` on events, people and quests.
  `commitmentState(model, c)` → the recorded status, plus a computed `overdue` *note* when a pending deadline is
  before the current date (never rewrites the record), the due window (hours → `[start+⌊h/24⌋, start+⌈h/24⌉]`,
  approximate), narrative time left. `openCommitments(model, {personId, questId})` = pending, by due day.
  Spanish under `commitments.<id>` in `data/i18n/es-AR.json` (`title`, `summary`, `deadline.text`, `resolution.note`).
- **Search**: kind `commitment`; a number = the sessions it touches, or the days it touches when no such session exists
  (the base model's `num.day`).
- **Validation codes** (all tested both ways): errors `calendar.notArray`, `calendar.commitment.{noId,duplicateId,noTitle,
  badStatus,unknownRef,badDeadline,deadlineBeforeStart}`, `calendar.event.{badDayEnd,badPrecision}`; warnings
  `calendar.commitment.{overdueNotMarked,overdueNotDue,resolvedWithoutEvent}`, `calendar.sessionIgUnparsed`,
  `calendar.sessionIgReversed`, `calendar.eventOutsideSession`, `calendar.igDateMismatch` (only when the definition is
  `confirmed`); translations `calendar.i18n.{unknown,noSource}`. Real data: 0 warnings.

## The page

- Route `#/chronicle/calendar[/<key>]`: `d0040` selects a day, `m0867-01` opens a month, anything else is replaced
  by the bare route. Selecting a day *replaces* the URL; opening an event pushes it, so Back returns to the day.
  ≥1024 px the mode stays on the left page beside an entry.
- **Agenda** (the default): recorded days only, gaps before the current date as one quiet line each; the selected day
  opens inline — events grouped by the session that told them (`<details>`, the latest open), sessions under way that
  day, commitments due. The Chronicle's filters apply; a day they empty says so.
- **Month**: `role=grid`, one tab stop (roving `tabindex`), ←→↑↓ ±1/±week, Home/End, PgUp/PgDn ±month,
  Shift+PgUp/PgDn ±year, Enter/Space select. While the definition is unconfirmed it carries a provisional note and is
  never the default.
- Blocks: event/character/quest → their commitments with state; session → "Days a–b · N days" + *View on the calendar*.
  Event action → *View on the calendar* on its day. Commitment page: status badge (+ computed note), deadline with
  precision and the source's own wording, time left, set by, settled, people, quests, events. Favourites/history keep
  commitments (b46a921).

## What waits on the content decisions

- **D1 (the calendar definition)** — `CALENDARS.exandria` is the canon Exandrian calendar (11 months, 328 days,
  7-day week; only Horisal's 29 days is marked `verified`) with `confirmed: false`, and the real `igDate`s say
  "32–40 Horisal 867", which canon Horisal cannot hold. Until the DM answers, a day's place comes only from
  `campaignDay`, recorded dates are shown verbatim, `labelFor` shows no computed date, the month view is provisional
  and opt-in, and `calendar.igDateMismatch` stays silent (`dateMismatches(model)` lists days 32–40).
  **Once D1 is answered**: either set `confirmed: true` (canon is right, the logs will be corrected) or change the
  month lengths / `epoch` to the table's own reckoning (e.g. Horisal with ≥40 days) and set `confirmed: true`. Then the
  month view becomes the default at ≥720 px, the provisional note goes, `labelFor` shows computed dates, and
  `igDateMismatch` reports any log that disagrees. No other code changes.
- **D2 (which commitments are real)** — `data/commitments.json` stays `[]`; everything is tested on fixtures.
- **D4 (the optional `campaignDayEnd` / `datePrecision` event fields)** — read by `event.when` and validated, carried by no event yet.
- **Spanish wording of commitments** — no `commitments` key in `es-AR.json` yet (it follows D2); English falls back.
