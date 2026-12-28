# Campaign calendar — technical notes

> Folded into the shared documentation at integration ([features](features.md#the-campaign-calendar), [data model](data-model.md#commitmentsjson--promises-and-deadlines), [architecture](architecture.md#campaign-features-extensions), [development](development.md#tests)); kept for the engineer-level detail. Where they differ, the shared docs and the code win.

Feature id `calendar`, order 10, file `commitments`, kind `commitment`. Why it is as it is: the original
[plan](plans/CAMPAIGN_CALENDAR_PLAN.md) and its [refinement](plans/CALENDAR_REFINEMENT.md).

## Files

| File | What it is |
|------|------------|
| `js/chronicle-calendar.js` | `window.ChronicleCalendar` (+ `module.exports`): pure, no DOM, no clock. The calendar definition, keys, `event.when`, spans, the current date, the day index, the agenda's rows, the date of a day, commitments (normalise, state and its words, validate, translations, search). Registers `ChronicleModel.use(extension)`. |
| `js/chronicle-calendar-view.js` | `ChronicleViews.register({id:"calendar"})`: the Chronicle's `calendar` mode, the `commitment` detail page, blocks on `event`/`character`/`quest`/`session`, the event action, the search row. `ui.*` only. |
| `locales/calendar.{en,es-AR}.js` | Namespace `calendar`, identical keys. |
| `css/calendar.css` | `.cc-cal*`, `.cc-commit`; Grimorio tokens only. |
| `tests/calendar.test.js` | 25 unit tests (fixtures + the frozen campaign). |
| `tests/browser/calendar.mjs` | 26 browser checks at 1280 to 320 px (run by `tests/browser/features.mjs`). |

## Which date a day shows

- **The definition** — `CALENDARS.exandria`: 11 months, 328 days, 7-day weeks. Two complete tables found online give the
  same lengths; neither was checked against the books. `epoch` = campaign day 1 = 1 Horisal 867 and `confirmed: true` are
  the DM's answer to D1 ("40 Horisal may be a mistake; the real dates must be used"), not something the data proves. So
  day 29 = 29 Horisal, day 30 = 1 Misuthar, **day 40 = 11 Misuthar 867**.
- **What the logs wrote is never rewritten.** They number the days as if Horisal never ended ("40 Horisal 867").
- **`dateInfo(model, day)`** → `{day, date, recorded, provisional}` is the only place that chooses. `date` = the one to
  show; `recorded` = the logs' wording, filled only when it says something else; `provisional` = an unconfirmed
  definition's reading, never shown as a fact. `labelFor(model, day, fmt)` builds on it: "Day 40 · 11 Misuthar 867", or
  the date alone with `fmt: "date"`.
- The day panel, the commitment page and the session block say *recorded as "40 Horisal 867"* once, quietly
  (`calendar.recordedAs`), and nothing where the two agree. In the day panel that line opens on **why** (*Why?*,
  `recordedWhy` → the month and its length): only when the logs counted past the month's last day; any other difference
  is left unexplained, never explained away.
- **Reading a log's date** (`igReader`, for `ig.start` / `ig.end`): the DM's own `igDate → campaignDay` pairs, else the
  count those pairs share for that month ("41 Horisal 867" is day 41 before any event says so), else the definition
  ("12 Misuthar 867" is day 41 too). Pairs of one month that disagree leave its other dates unread, never guessed.
- **`calendar.igDateMismatch`** fires only for a date that fits its day in neither way: the calendar's date or the logs'
  running count. Both `40 Horisal 867` and `11 Misuthar 867` are right on day 40; `41 Horisal 867` is not.
- **How far the evidence goes** (day 40 = "40 Horisal 867" = 11 Misuthar 867). *Recorded*: the logs write "26 Horisal 867" to
  "40 Horisal 867" for campaign days 26 to 40, one date per day, and no log ever names Misuthar. *Decided by the DM* (D1/U5,
  2026-12-23): the real dates are the ones to show, "40 Horisal may be a mistake". *Taken from outside*: that Horisal has 29
  days and Misuthar follows it, from two online tables that agree and were not checked against the books. *Assumed*: that
  the logs count without a gap from 1 Horisal. So the conversion is a rule the DM chose, not one the campaign proves; days 1
  to 29 read the same either way. The DM can settle the rest by checking a published copy for Horisal's 29 days.
- **An unconfirmed definition** (`confirmed: false`) still works: dates are the logs' wording, the month view names and
  numbers campaign days, one note says which canon month they would fall in, the agenda is the default, and
  `igDateMismatch` stays silent. Tested with a fixture (`withDef`).

## The model

- **`event.when`** = `{from, to, precision, source, label, key}` on every event (an ordinary property, contract v1.2).
  `from` = `campaignDay`; `to` = `campaignDayEnd` (optional, ≥ `campaignDay`) else `from`; `precision` = the
  optional `datePrecision` (`exact` | `approximate` | `unknown`) else `exact` when recorded; `source` =
  `campaignDay` | `igLabel` | `inferred` (a day the base model filled in from the event's neighbours in its session,
  `dayApprox`; `approximate`) | `null` (`precision: "unknown"`). `label` = the recorded `igDate`, verbatim — **to show a
  date use `labelFor`, never `label`**; `key` = `dateKey(from)`.
- **`model.calendar`** = `{def, labelDays, sessionSpans, read, current, index, first, last, L}`.
- **The `api`** other features reach with `ChronicleModel.peer("calendar")` (null when the calendar is not loaded):
  - `spanOf(model, eventIds)` → `{from, to, precision}` (an undated or approximate event makes the span `approximate`;
    none dated → `{from:null,to:null,precision:"unknown"}`); `sessionSpan(model, no)`;
  - `currentDate(model)` → `{day, precision, source:{session}}`, the end of the latest logged session;
  - `dateInfo`, `labelFor` (above), `dateKey(day)` → `"d0040"`;
  - `monthAt(model, day)` → `{name, year, days, date, first}`, the month the day falls in (its length, the day's date and the
    campaign day of its 1st), or `null` without a confirmed calendar: what a drawing of the month needs;
  - `readDay(model, text)` → the campaign day of a date as a log wrote it ("39 Horisal 867 — the night before" → 39), by the
    logs' own running count, or `null`;
  - `dayIndex(model, events?)` → `Map(day → {day, eventIds, spanIds, sessionNos, dueIds, doneIds})`: a settled commitment
    marks the day it was settled (`doneIds`), no longer its deadline (`dueIds`);
  - `commitmentState`, `openCommitments`, `groupCommitments`, `settledIn` (below).
- **Module only**: `dayScenes(model, eventIds)` → a day's events by session, the latest first, and inside each by scene
  (events one after another in the same place, with the party members recorded in them); `recordedWhy(model, day)` (above);
  `dayKind(model, day)` → `recorded` | `future` (the story has not reached it) | `before` the first
  record | `blank` (passed, nothing recorded — not the same as nothing happening); `agendaRows(model, asked)` → days and
  gaps, newest first; `monthGrid`, `parseDateKey`, `monthKey`, `dateMismatches`, `dueWhen`. Days 1–9999 have a key;
  months outside that reach have none. **That reach is also the limit of what is read**: a day, a `campaignDayEnd` or a
  deadline beyond it is a validation error and, in the page, no day at all — so a slip of the keyboard never makes the
  page walk millions of days (ARQ-10).

## Commitments

`data/commitments.json`, an array, optional (404 = none). One thing owed = one record:

`{id, icon?, title, short?, summary?, status: pending|fulfilled|overdue|cancelled|unknown, responsibleIds?[], setBy?: {eventId?, day?, personId?},
deadline: {day | after:{amount, unit: day|hour}, precision: exact|approximate|unknown, text?}, resolution?: {eventId?, day?, note?},
characterIds?[], npcIds?[], questIds?[], eventIds?[]}`

- `responsibleIds` = who must keep it; `setBy.personId` = who imposes it; `characterIds` / `npcIds` = who else is
  involved. All may be characters or NPCs. `c.personIds` is their union: the reverse index `commitmentIds` (events, people,
  quests), the search and the people's pages follow it.
- `short` = its name in few words (`SHORT_MAX` = 28 characters), for the tiles of *Now*; `c.short` is always there: the title when
  the record has none, or when only the title is translated. Longer or empty: `calendar.commitment.badShort` (a translation:
  `calendar.i18n.longShort`).
- `icon` = what it is about, from the closed list `COMMITMENT_ICONS` (`heart`, `gem`, `page`, `castle`, `forge`, `axe`: concepts of
  `js/chronicle-icons.js`); presentation only, always with the name beside it. `c.icon` is `null` without it or with any other
  value, and the views draw the hourglass.
- `status: "unknown"` = the sources do not say how it stands: neither open nor overdue.
- **`commitmentState(model, c)`** → `{status, display, computed, tone, label, due, current, remaining, dueNow, dueText,
  leftText, dueShort, dueHint}`. A pending one past its latest possible day *shows* as overdue (`computed`); the record is never rewritten.
  `dueText` ("Deadline: ≈ Day 41") and `leftText` ("about 1 day left") are whole phrases in the model's language, `""` when
  nothing can be said: every feature shows these. `dueShort` ("≈ Day 41") and `dueHint` ("1 day left", "due today",
  "hour not recorded") are the same in few words, for a list (`ui.dueFact`), always with the whole phrases beside them for
  a screen reader; `groupCommitments` carries the four, `""` where its commitments differ.
- **Hours are never counted down**: no log records one. A deadline in hours falls on a window of days
  (`[start+⌊h/24⌋, start+⌈h/24⌉]`, approximate) and its words say that the hour is not recorded.
- `openCommitments(model, {personId, questId})` = pending or overdue (recorded or computed: a missed deadline settles
  nothing), in the one order of every list, `orderCommitments`: what is owed before what is settled, the soonest deadline
  first, unknown ones last, then by title (the page's lists all go through it, whatever the file's order); `personId` counts
  who is responsible or involved, not who imposes it. `settledIn(model, sessionNo)` = those fulfilled or cancelled by one of
  that session's events.
- `groupCommitments(model, list)` = that list with the ones that belong together side by side (contract v1.6): one person's
  demands on the same people, else one quest's; a group of one has `by: null`. It says of the group only what all share.
- Spanish under `commitments.<id>` in `data/i18n/es-AR.json` (`title`, `summary`, `deadline.text`, `resolution.note`).
- **Search**: kind `commitment`; a number = the sessions it touches, or the days (set, due, settled) when no such session
  exists.

**Validation codes** (all tested both ways): errors `calendar.notArray`, `calendar.commitment.{noId,duplicateId,noTitle,
badStatus,unknownRef,badDeadline,deadlineBeforeStart}`, `calendar.event.{badDay,badDayEnd,badPrecision}`; warnings
`calendar.commitment.{overdueNotMarked,overdueNotDue,resolvedWithoutEvent}`, `calendar.unknownIcon`, `calendar.sessionIgUnparsed`,
`calendar.sessionIgReversed`, `calendar.eventOutsideSession`, `calendar.igDateMismatch`; translations
`calendar.i18n.{unknown,noSource}`. Real data: 0 warnings.

## The page

- Route `#/chronicle/calendar[/<key>]`: `d0040` selects a day, `m0867-02` opens a month, anything else asks for nothing:
  the calendar opens on the current date (drawing it never navigates, ARQ-11). Selecting a day *replaces* the URL; opening an event pushes it, so
  Back returns to the day. ≥1024 px the mode stays on the left page beside an entry.
- The bar: the campaign's current date and the session it comes from, *Agenda · Month*, *Current date*, and **the party's
  chips** (`ui.partyChips()`): the Chronicle's own party filter, one tap away — never a second one. Under it, **Open
  commitments (n)**, folded; absent when there are none. Commitments that belong together stand under one heading
  (`groupCommitments`) that says once what they share, here and wherever a list of them is drawn.
- **A commitment in a list** (`commitmentRows`): its icon and its name, whole; at the end, its deadline in few words
  (`ui.dueFact`), how it stands — *Pendiente* on screen only in a list that mixes states, always for a screen reader — and who
  answers for it as portraits — *No consta quién responde* in words. On a party member's page those they answer for come first,
  as many as their number in Now says; the others that name them, and the settled ones, fold apart with their counts. What a group shares is in its heading and in no row.
- **Short on screen, whole when read out**: the agenda's days say their sessions and counts as an icon and a number (*S12–17*,
  *66*; *34/66* while a filter hides some), and a folded session its real date and its events; the phrases (*Sesiones 12, …*,
  *34 de 66 acontecimientos*, *Jugada el …*) are their accessible names and titles. The note under the calendar says what the two
  kinds of date look like.
- On phones that is two rows: *Agenda · Month*, *Current date* and *Filters* (`ui.filtersButton()`: the Chronicle's sheet, its
  search inside), then the party's chips; the month's own arrows are the heading of its grid. In a low window one row holds
  the arrows, the views and the filters.
- **Filters** — every filter of the Chronicle, its search box included, applies to the events and to every count: "34 of 66
  events" on a day, "4 of 17" on a session, 0 in a cell whose day has a record. **Deadlines and commitments are never
  filtered**: they are the whole party's, and one hidden by a filter forgotten since yesterday would be missed. While a
  filter hides something, a line says so and holds *Clear filters*.
- **Month** — the default from 720 px up. `role=grid`, one tab stop (roving `tabindex`), ←→↑↓ ±1/±week, Home/End,
  PgUp/PgDn ±month, Shift+PgUp/PgDn ±year, Enter/Space select; nothing leads out of the calendar's reach. Cells mark
  events, sessions, deadlines, settled commitments, the current day and the days not reached (dashed); a line under the
  grid says how to tell a day without a record from one not reached. No weekday names: the epoch's weekday is unknown.
- **Agenda** — the default on phones, **newest day first**. Every day with something on it, and each run of days without a
  record as one quiet line that says what the session numbers around it already tell (sessions without a chronicle, or
  between two sessions). The selected day opens in place.
- **A day**: its deadlines and the commitments settled on it, then its events by the session that told them, the latest
  first, each under its scenes: the place and who of the party was there. Up to six events shown (`DENSE`) are cards, the
  sessions open. More of them open as an **index**: the sessions folded, each with its places, and inside one line per
  event. A session keeps the state the reader left it in for the visit (`ui.local.folds`), so Back from an event finds it.
- A day without events says why: hidden by the filters, not reached yet, before the first record, or no record.
- What a link or a button asks for is marked `data-reveal` and brought into view by `ui.reveal()`: the day in the agenda,
  the whole month for a link; a cell chosen in the grid moves nothing.
- Blocks: event/character/quest → their commitments with state (a character's, in the *Compromisos* tab: tiles, those they
  answer for, those that name them, the closed ones); session → "Days a–b · N days", its dates and *View on the
  calendar*. Event action → *View on the calendar* on its day. Commitment page: its head (`ui.entryHead`) has
  its emblem (`icon`, else the hourglass), status and deadline, in ember while a known deadline runs and in its state's colour
  otherwise (+ the computed note); under it who imposes it and who is responsible, facing each other as figures; then its text
  (`ui.more`); then where each fact comes from — the deadline's date and the source's own wording, time left, set by, settled —,
  who else, quests, events.

## The content decisions

- **D1 (the calendar definition)** — answered; see *Which date a day shows*. Should the DM ever change it, edit `epoch`
  or the month lengths in `CALENDARS`; no other code changes.
- **D2 (which commitments are real)** — answered on 2026-12-23: Ashardalon's four demands (within 24 hours, approximate) and
  the settled debt over Cassandra. The browser checks still use fixtures, for the states the real ones do not have.
  - The four against `s15_10` (DAT-15): the event puts the 24 hours on the stone and ends with "Twenty-four hours"; the log
    of session 15 puts them on the stone and page 666. That they cover the heart and the way into the castle too is the DM's
    estimate (U8, "probably"), so all four are `approximate`, and each quotes the words that fit it.
  - Added on 2026-12-24, for the DM's review: Ereldra's deal with Torog (`s17_13`, `s17_14`) and the axe's promised return
    (`s13_01`, `s15_04`, session 15's log). Neither has a term, so both are `precision: "unknown"` and never due nor late.
    The record of the axe names nobody as responsible: the letter's sender is not said, and the page and every list say
    so (`calendar.whoUnknown`, only while a commitment is not settled). That Ereldra *could* leave the axe in Kraghammer is
    `s15_08`; that she *means to* is session 15's log (Plot C), which a commitment has no field to cite.
  - Not recorded: "put Ayante to the test" (`s8_05`), Pelor's charge to Sorfon. No event says whether it happened: a
    question for the DM.
- **D4 (the optional `campaignDayEnd` / `datePrecision` event fields)** — read by `event.when` and validated, carried by no event yet.
