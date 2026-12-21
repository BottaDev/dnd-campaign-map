# Campaign Calendar + Commitments — implementation plan

> Owner: **Campaign Calendar Engineer** (agent `calendar-engineer`). Branch: `feature/campaign-calendar`.
> Spec: `docs/plans/specs/campaign-calendar.md`. Contracts: `SHARED_ARCHITECTURE.md` (v1). Status: **proposed — awaiting approval**.
>
> **TL review:** accepted, with the decisions recorded in `MASTER_IMPLEMENTATION_PLAN.md` §7 (CCR-1…5 accepted; the
> month grid ships only after the user decides the Horisal question D1; commitments enter `data/` only after D2).

## 1. Analysis

**Current date representation.** All 80 events carry an integer `campaignDay` and `igDate` = `"<N> Horisal 867"` with
N = `campaignDay` in every case; `igLabel` = `"Day N · place"`. The model sorts by day → session → `order` → file order,
marks inferred days `dayApprox` (no real event needs it today), builds `model.days`, `model.dayLabels[day]` (first
recorded `igDate` of each day), `session.days`/`dayText`. Sessions' `ig.start/end/rest` are free English text starting
`"<N> Horisal 867 — …"`; the model keeps raw `session.ig` and translated `igStart`/`igEnd` (the leading date is identical
in both languages).

Events per day: 26:3, 29:5, 32:2, 33:1, 34:2, 35:1, 38:10, 39:7, 40:49 (= 80). Several sessions share a day: 38 = s10–11,
39 = s11–12, **40 = s12–16** (five sessions, 49 events).

**Limitations.**
- No multi-day event (single `campaignDay`); no precision field (approximate exists only as the model's `dayApprox`;
  unknown = missing `campaignDay`).
- No travel durations are recorded. Session 8's `ig` runs 32 → 35 (rest "aboard the airship" on 34): a session span,
  not a recorded duration — it is not turned into one.
- No commitments/deadlines exist.
- Sessions 3–7 and 9 have no log → days 30–31 and 36–37 have no events: shown as **"no record"**, never "nothing happened".
- `playedOn` (real) and narrative dates are already separate fields; the calendar never puts `playedOn` on the grid.

**The Horisal conflict (critical — user decision D1).** Canon Horisal has 29 days (canon year: 11 months, 328 days,
7-day weeks — Horisal 29, Misuthar 30, Dualahei 30, Thunsheer 31, Unndilar 28, Brussendar 31, Sydenstar 32, Fessuran 29,
Quen'pillar 27, Cuersaar 29, Duscar 32). Confidence: Horisal = 29, 328 days and the 7-day week are high (Tal'Dorei
Campaign Setting / Explorer's Guide to Wildemount, corroborated by a secondary source:
[World Anvil — Calendar and Time, Wildemount](https://www.worldanvil.com/w/wildemount-bjuzz/a/calendar-and-time-article));
the other ten month lengths are medium-high and **must be checked against the book before they enter code**.

The data says "32…40 Horisal 867" in the DM's own `ig` logs, not only in derived labels. Every pairing has
`campaignDay N` = `N Horisal 867`; for N ≤ 29 that is canon-consistent if day 1 = 1 Horisal 867.

| Option | Meaning | Consequence |
|---|---|---|
| **A — labelling slip, canon calendar** | "N Horisal" really means "campaign day N"; canon 32–40 Horisal = 3–11 Misuthar 867 | The DM corrects `igDate`/`ig` texts for days 30+ through the Taller / `apply-draft` (engineers never touch `events.json`/`sessions.json`). |
| **B — the table's own convention** | Horisal (or the year) has other lengths at this table | The DM gives the month lengths; encoded as a "campaign calendar" variant, labelled as such. |
| **C — unresolved** | Show recorded labels only, no month grid beyond the data | Fails the spec's "usar el calendario de Exandria". |

**Recommendation:** ask the DM — *"At your table, is 40 Horisal 867 the same day as 11 Misuthar 867?"* Yes → A, no → B.
Until then nothing is "corrected": a day's position comes **only from `campaignDay`** (never parsed from `igDate`);
`dateKey` is calendar-independent (routes, commitments and the other features are unaffected); the definition is one code
constant; recorded `igDate` text is shown verbatim; the validator warns once per mismatching day
(`calendar.igDateMismatch`) so the conflict is visible in `npm test`. Only the month grid's month names depend on the
decision — it ships once it is made. The weekday of 1 Horisal 867 is unknown → **no weekday headers** (Q3).

## 2. Data model

**`data/commitments.json`** — optional (404 = none), array, English, `id` first:

| Field | Req | Type / enum |
|---|---|---|
| `id` | ✔ | kebab-case slug, unique |
| `title` | ✔ | text (es: `commitments[id].title`) |
| `summary` | – | text |
| `status` | ✔ | `pending` · `fulfilled` · `overdue` · `cancelled` (as recorded by the DM) |
| `setBy` | – | `{ eventId?, day? }` — when the clock started (`day` defaults to the event's `campaignDay`) |
| `deadline` | ✔ | `{ day? \| after?: {amount>0, unit:"day"\|"hour"}, precision: DATE_PRECISION, text? }` — `after` counts from `setBy`; `text` = the source's own wording ("roughly ten days"); `precision:"unknown"` = no `day`/`after` |
| `resolution` | – | `{ eventId?, day?, note? }` |
| `characterIds[]`, `npcIds[]`, `questIds[]`, `eventIds[]` | – | same split and validation as events |

**Derived display state.** A recorded `pending` whose latest possible deadline day is before the current narrative date
displays as **overdue (computed)**, flagged `computed: true`. Approximate deadlines → `≈ N days`; a window containing today
→ "due about now". `hour` units compare at day granularity, marked approximate (no structured time of day). Remaining time
= `deadlineDay − currentDay`, both from data; **no device clock**.

**Proposed optional fields on `events.json`** (decision D4; nobody edits `events.json` in phase 4): `campaignDayEnd`
(int ≥ `campaignDay`, the only way to express multi-day events and documented travel; duration = end − start + 1) and
`datePrecision` (`exact`|`approximate`|`unknown`, default `exact`). The module reads both when present and is tested on
fixtures; Taller support would be a follow-up.

**`dateKey`.** Day: `d` + campaign day zero-padded to 4 → `d0040`. Month: `m<yyyy>-<mm>` (1-based month index of the active
definition) → `m0867-02`. ASCII, sortable, language-free; day keys survive D1, month keys only drive navigation.

**`event.when`** = `{ from, to, precision, source: "campaignDay"|"igLabel"|"inferred"|null, label, key }` — `label` =
recorded `igDate` verbatim or `""`; `inferred` (`dayApprox`) → `approximate`; no day → `from:null, precision:"unknown"`.

**Calendar definition** — a code constant in `chronicle-calendar.js`: `CALENDARS.exandria = { era:"PD", weekLength:7,
months:[{key,name,days}], source, confidence }`, `EPOCH = { day:1, year:867, month:0, date:1 }` (supported by the pairs for
days 26 and 29), `ACTIVE`. Not data: a campaign-wide constant chosen once. Month names are proper names, verbatim in both
languages.

## 3. Model API — `ChronicleCalendar` (pure, UMD, no `Date`)

- `dateKey(day)`, `monthKey(y,m)`, `parseDateKey(key)` → `{type:"day",day}` | `{type:"month",year,month}` | `null`.
- `resolveDay(def, day)` → `{year,month,date,monthName}` | `null`; `dayOf(def,{year,month,date})`; `monthGrid(def,y,m)` → `{days:[{day,date}],prev,next}`.
- `parseIgDay(text)` → leading `<n> <Month> <yyyy>` of English `session.ig` (structural only).
- `currentDate(model)` → `{day, precision, source:{session}}`: latest logged session's `ig.end` day → that session's latest
  event day → the model's latest day. Today: day 40, exact, session 16.
- `dayIndex(model, events?)` → `Map(day → {eventIds, sessionNos, dueIds, spanIds})` (optional pre-filtered events).
- `agenda(model,{events,from,to})` → day groups + `{gap,from,to}` markers + session spans.
- `sessionSpan(model,no)`, `spanOf(model,eventIds)` → `{from,to,precision}`.
- `commitmentState(model,c)` → `{status,display,computed,due:{day,precision},remaining:{days,precision}|null}`;
  `openCommitments(model,{personId?,questId?})`; `labelFor(model,day,fmt)`.

**Hooks** — `use({ id:"calendar", order:10, files:["commitments"], … })`:
- `build`: `model.calendar` (`def`, `current`, `index`, `sessionSpans`, `first`/`last`), `model.commitments`,
  `model.commitmentById`, `event.when`, `event/person/quest.commitmentIds`.
- `validate` — errors: `calendar.commitment.noId`, `.duplicateId`, `.noTitle`, `.badStatus`, `.unknownRef`
  (person/quest/event/setBy/resolution), `.badDeadline` (no `day`/`after` with precision ≠ unknown, amount/day ≤ 0, unknown
  unit), `.deadlineBeforeStart`, `calendar.notArray`; future event fields `calendar.event.badDayEnd`, `.badPrecision`.
  Warnings: `calendar.igDateMismatch` (once per day), `calendar.sessionIgUnparsed`, `calendar.sessionIgReversed`,
  `calendar.eventOutsideSession`, `calendar.commitment.overdueNotMarked`, `.overdueNotDue`, `.resolvedWithoutEvent`.
- `checkTranslations`: unknown `commitments` ids; texts with no English source.
- `search`: kind `commitment` — `nameKeys` (title, both languages), `searchText` (title, summary, `deadline.text`),
  `contextText` (linked names).

## 4. UI

- **Entry**: a third button *Calendario* in the Chronicle's `cc-seg` group control → `#/chronicle/calendar`. The sticky
  search + filters stay; the calendar shows the **filtered** events. `groupBy` pref stays day/session; the calendar is a route.
- **Routes**: `#/chronicle/calendar` (month/agenda containing the current date), `/d0040` (selects the day), `/m0867-02`
  (opens the month), invalid key → bare route (replace). `#/<section>/commitment/<id>` → reading pane.
- **Month view** (default ≥720 px): header month + year, ‹ › month, « » year, **Hoy** ("Fecha actual de la campaña");
  7-column `role="grid"`, no weekday headers; each cell a button with date, event-count badge, deadline mark (icon + text in
  `aria-label`), current-date ring (`--gilt`), selection `--ribbon` (state); session spans and multi-day events as thin bars.
  Keyboard: roving tabindex, ←→ ±1 day, ↑↓ ±7, Home/End, PgUp/PgDn month, Shift+PgUp/PgDn year, Enter selects (replace).
- **Agenda view** (default <720 px, switchable): day headers with the recorded label; unrecorded days collapsed
  ("Días 30–31: sin registro"); current-date marker; commitments with narrative time left.
- **Selected-day panel**: events grouped by session ("Sesión 13 · jugada el 9 sep 2026" — clearly the real date), each
  group foldable (day 40); commitments due/open that day; sessions spanning it. Events link to the existing event page.
- **Commitment page**: status badge (pending→`pending`, fulfilled→`done`, overdue→`failed`, cancelled→`other` tone),
  deadline with precision and source wording, remaining narrative time "al día 40", links to the event that set it and the
  one that resolved it, people chips, quest rows, related events.
- **Blocks** (`null` when empty): event → its commitments + "Ver en el calendario"; session → narrative span
  ("32–35 · 4 días") + link; character/quest → their commitments with state.
- **Empty states**: no dated events; empty month (+ link to the nearest month with events); empty day ("La crónica no
  registra acontecimientos este día"); "Sin fecha" tray when undated events exist; filters hiding everything (reuse *Borrar filtros*).
- **Facade members requested**: `ui.filteredEvents()` (memoized `M.filterEvents` with the Chronicle filters),
  `ui.activeFilterCount`, `ui.eventCard(ev, opts)` (the Chronicle card — no second card renderer), `ui.fmtPlayed(iso)`,
  `ui.chronicleView` (CCR-1).

## 5. Candidate initial content (DM approval required — decision D2)

1. **`cassandra-limbo`** — revive Cassandra before her soul moves on. Set by `s8_01` (day 32) / `s8_03` (day 33, "roughly
   ten days"); restated in sessions 8, 10, 11, 12 `effects` (~10 days at day 32–33, ~7 at 38, ~6 at 39, ~6 at 40) — implied
   deadline day 42–46, **inconsistent estimates**: the DM picks the authoritative one. Approximate; quest `cassandra`;
   people `cassandra`, `percy`, `mortis`. **Fulfilled** by `s13_04` (day 40).
2. **`ashardalon-24h`** — Ashardalon's terms "within 24 hours". Set by `s15_10` (day 40), deadline ≈ day 41, **pending**,
   ≈1 day left. Scope ambiguous: the event ties it to the white-stone sample; session 15 `effects` to the sample *and* page
   666. Mortis read page 666 (`s16_10`); delivery is not recorded. Quest `ashardalon`; people `ereldra`, `ashardalon`.
3. **`kraghammer-leave`** — the Council of Kraghammer's leave "should come within a day" (session 13 `effects`, `s13_01`);
   Ereldra then called the axe while charmed (`s15_04`) — status unclear. Quest `corrupted-dragon`.
4. *Weak*: Allura's bind "2 hours remain" (session 2 `effects`, `s2_05`) is an effect in hours; `greyskull-debt` (no deadline
   → precision `unknown`); Pelor's incense run (no deadline; delivered `s13_02`). Recommended: leave out unless the DM wants
   undated commitments.

## 6. Incremental steps (each green on `npm test`)

1. Calendar definition, `dateKey`, `resolveDay`/`dayOf`/`monthGrid` maths + tests.
2. `use` build: `when`, `dayIndex`, `currentDate`, `sessionSpans`, `igDateMismatch` warning (real data + fixtures).
3. Commitments: normalization, links, reverse indexes, `commitmentState`/remaining (fixtures; real data with no file).
4. `validate`, `checkTranslations`, search hooks.
5. `locales/calendar.{en,es-AR}.js` + key-parity test.
6. Agenda view + day panel (works before D1).
7. Month grid + keyboard (**ships after D1**; built and tested against both definitions).
8. Commitment page + blocks.
9. `css/calendar.css`, browser tests, `docs/calendar.md`.
10. After D2: `data/commitments.json` + es-AR `commitments` key.

## 7. Files

**Create (owned):** `js/chronicle-calendar.js`, `js/chronicle-calendar-view.js`, `locales/calendar.en.js`,
`locales/calendar.es-AR.js`, `css/calendar.css`, `tests/calendar.test.js`, `tests/browser/calendar.mjs`,
`docs/calendar.md`, `data/commitments.json` (after D2), `commitments` key in `data/i18n/es-AR.json`.

**Requests to the TL (foundation):** `index.html` seg button slot, `calendar` view kind with optional id in `parseHash`,
`commitment` kind, facade members, CCR-1; `sw.js` PRECACHE + VERSION; `tools/validate-data.js` FILES; `package.json`
browser script; `events.json` field decision (D4); docs at integration.

## 8. Tests

**Unit:** day ↔ date round-trip across month/year boundaries; day 40 → 11 Misuthar under canon and verbatim under a
variant; `dateKey` sort/parse + garbage keys; counts per day (§1), total 80, every dated event in exactly one cell;
selecting day 40 returns exactly its 49 events in Chronicle order grouped into sessions 12–16; filters respected; gaps
30–31 and 36–37; `currentDate` = 40 from session 16; `sessionSpan(8)` = 32–35; unparsable `ig` → warning + fallback to
event days; fixtures: `campaignDayEnd` spans, `datePrecision`, `dayApprox` → approximate, no day → unknown; commitments:
every status, computed overdue, approximate remaining, hours → days, `unknown`, resolution links, reverse indexes, every
validation code; es-AR overlay + fallback; missing file → `[]` and a working base model; search hits in both languages;
source check: no `Date.now`/`new Date` in either calendar module; existing `order.test.js`/`chronicleGroups` unchanged;
`index.html` wiring + locale parity.

**Browser (Edge, 1280 and 375 px):** toggle Día/Sesión/Calendario; deep links `d0040`, `m0867-01`, invalid key; *Hoy*;
month and year navigation; keyboard-only grid path; open an event and Back returns to the same day; phone agenda default;
touch targets ≥ 44 px; commitment page + blocks; empty month/day; no regressions in day/session views.

## 9. Interfaces offered / needed

**Offered:** `event.when`; `spanOf(model, eventIds)` (arc and battle date ranges with precision); `labelFor`;
`currentDate(model)`, `openCommitments(model,{personId,questId})`, `commitmentState(model,c).remaining` (dashboard);
`dateKey(day)` + the `#/chronicle/calendar/<key>` link builder; `DATE_PRECISION` semantics (approximate includes inferred).

**Needed:** nothing blocking. Battles should use `spanOf` rather than compute their own spans.

## 10. Risks, open questions, contract change requests

- **Q1 = D1 (blocks the month grid):** Horisal (§1). **Q2 = D2:** approve §5 candidates incl. which Cassandra estimate
  counts and the scope of Ashardalon's 24 hours. **Q3:** weekday of 1 Horisal 867, if known (else no weekday headers).
  **Q4 = D4:** optional `campaignDayEnd`/`datePrecision` on events (Taller support later).
- Risks: ten month lengths from memory (verify before coding); day 40 density (session folding); commitments are edited
  by hand (no Taller support).
- **CCR-1** visit-state `ui.chronicleView` + selected day, so `#/chronicle/event/<id>` beside the pane keeps the calendar
  (alternative — day in the event URL — rejected: breaks the URL shape). **CCR-2** facade members (§4). **CCR-3**
  `parseHash` accepts `calendar` with or without id. **CCR-4** `cancelled` reuses the `other` tone/icon. **CCR-5**
  (optional) `session.when` in the reverse-index table.

## 11. Acceptance

| Criterion | Verified by |
|---|---|
| Every dated event appears correctly | unit: index counts = 80, one cell each; browser: day badges |
| Selecting a date shows only its events | unit: events on days 40 and 26; browser: day panel |
| Narrative ≠ real dates | real dates only as "jugada el…"; unit: `playedOn` never in the index |
| Multi-day events | unit: `campaignDayEnd` fixtures + session spans; browser: bars and agenda |
| Deadlines use narrative time | unit: remaining from `currentDate`; source check: no `Date` |
| Desktop + mobile | browser at 1280 and 375 px |
| No Chronicle regressions | existing unit + browser suites, Día/Sesión toggle test |
