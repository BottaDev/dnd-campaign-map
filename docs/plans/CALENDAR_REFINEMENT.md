# Campaign Calendar — refinement plan

> Owner: `calendar-engineer`. Spec: `docs/plans/specs/refinement/campaign-calendar.md`. Phase 1–2: audit and plan, **no code or data
> changed**. Baseline `b3d0fd6`; measured on the real campaign (97 events, sessions to 17) in Edge at 375×812 and 1280×820.

## 1. Verdict

- **Solid:** one module computes narrative dates; every surface prints day 40 the same way ("Día 40", "40 Horisal 867"); no device clock; day keys do not depend on the month question; commitments work on fixtures.
- **Wrong:** "11 Misuthar 867" is a canon conversion that the month view shows as the cell's date. "Fecha actual" and links to a day leave that day off screen. A session ending on a day with no event is not read, so the current date would stay behind.
- **The cause:** "campaign day" and "N Horisal" are not two measurements. The number was written once (commit `60a6117`) and copied into both fields.
- **Setting `confirmed: true` is not enough**, against what `docs/calendar.md` says: the recorded text still wins, so day 40 would stay "40 Horisal 867" while day 41 became "12 Misuthar 867".
- **Missing:** who owes a commitment and to whom, the "unknown" status, a list of open deadlines in the calendar, past/future days, and content (D2).

## 2. Observed problems of the spec

| Claim | Result | Evidence |
|---|---|---|
| One day appears as "Día 40", "40 Horisal 867" and "11 Misuthar 867" | **Confirmed** | First two everywhere (§3.3); the third only in the month view: heading, cell `11`, `aria-label` "11 Misuthar 867, Día 40, 66 acontecimientos" |
| The app says the canon calendar is unconfirmed | **Confirmed** | `CALENDARS.exandria.confirmed: false` (`chronicle-calendar.js:41`); the note shows in the month view only |
| Day 40 holds events of several sessions and must stay comfortable on phones | **Partly a problem** | 66 events: s12 2, s13 11, s14 8, s15 11, s16 17, s17 17. Folding works (3,679 px instead of 9,788 px), but the day starts at 1,007 px in a 692 px viewport and its latest session at 1,437 px |
| Commitments may be unfinished | **Partly** | Built and tested on fixtures; `data/commitments.json` is `[]`; three spec fields/values missing (C-12) |

## 3. Temporal audit

### 3.1 Where the numbers come from

| Date | Commit | What happened |
|---|---|---|
| until 2026-07-24 | `693ea3c`, `0ca7b5d` | Logs count days, not dates: s2 "Day 4"; s8 "Day 1" to "Day 4"; s10 "Day 7". No month anywhere |
| 2026-08-09 | `60a6117` "Add session 1 data and **normalize in-game dates**" | Session 1 enters as "26 Horisal 867". In the same commit s2 goes from Day 4 to 29 (+25), s8 from 1–4 to 32–35 (+31), s10 from 7 to 38 (+31); `igLabel` becomes "Day N", `sessions[].ig` becomes "N Horisal 867" |
| 2026-08-23, 08-27 | `7daf4ba`, `74d2499` | s11 and s12 are written directly as 38, 39 and 40 Horisal |
| 2026-10-13 | `80f8f11` (redesign) | `campaignDay` and `igDate` are added to every event. No event had "Horisal" before. "33 Horisal 867" (`s8_03`) appears in **no** log, before or now: it was made from the day number |
| later | s13–s17 | `ig` keeps "40 Horisal 867"; `docs/session-log-template.md` fixes `<day> Horisal 867` as the form to fill in |

**What the data proves**
- `campaignDay` = the number in `igDate` in 97 of 97 events, by construction. One cannot confirm the other, so the code comment that calls the epoch "supported by the recorded pairs" (`chronicle-calendar.js:36`) is circular.
- Day 26 is the first recorded day. "Day 40" is therefore not the 40th day of the campaign: counted from session 1 it is the 15th.
- The count never changes month, across recorded and unrecorded sessions (26, 29, 32–35, 38–40).
- Days turn at midnight: `s11_04` is day 38 "that night"; `s11_05`, in the small hours, is day 39.

**What it suggests:** a real date for session 1, then a running count. Session 2's old "Day 4" is 26 + 3 = 29, and 26 and 29 exist in canon Horisal; the first impossible number is 32.
**What it cannot prove:** whether the table says "40 Horisal" aloud, whether Horisal is longer there, or why session 8's "Day 1" became 32. Only the DM knows.

### 3.2 The canon calendar

The eleven names and lengths in the code (29, 30, 30, 31, 28, 31, 32, 29, 27, 29, 32 = 328) match two complete tables:
[Seasons & Stars, Exandrian](https://raw.githubusercontent.com/rayners/fvtt-seasons-and-stars/main/packages/fantasy-pack/calendars/exandrian.json) and the
[GM Binder Wildemount guide](https://www.gmbinder.com/share/-MIn_QeQHntCiKg9m0cC) (its last row, Duscar, is garbled; 32 follows from the total).
[World Anvil](https://www.worldanvil.com/w/wildemount-bjuzz/a/calendar-and-time-article) refused the fetch; search excerpts agree on 328 days, 11 months, 7-day weeks and the first four lengths.
Both tables credit the community wiki, so they are probably **not independent**, and the published book was **not** checked. Good enough to show, not to call verified.

### 3.3 What each surface prints for day 40 (es / en)

| Surface | Text | Source |
|---|---|---|
| Chronicle group | "Día 40", "40 Horisal 867 · Sesiones 12, 13…" / "Day 40", "… · Sessions 12, 13…" | `dayLabels` (`index.html:3463`) |
| Event page | "Día 40" + recorded `igDate` / "Day 40" | `index.html:3959–3960` |
| Session page | "Día 40 · 40 Horisal 867", the log's own "40 Horisal 867 — de noche…" / "Day 40 · …", "… — night…" | `index.html:3986–3993`; block from `sessionSpan` |
| Quest, character, place, recap, search, map popup | "Día 40", quest "Días 34–40" / "Day 40", "Days 34–40" | base `dayText`, `dayRange` |
| Battle page | "Día 40 (40 Horisal 867)" / "Day 40 (…)" | calendar `labelFor` |
| Now | "Día 40 · 40 Horisal 867" / "Day 40 · …" | `currentDate` + `labelFor` |
| Agenda, day panel | "Día 40 · 40 Horisal 867" / "Day 40 · …" | `labelFor` |
| **Month view** | **"Misuthar 867", cell 11** / the same | `resolveDay` |

The real play date appears only as "Jugada el…" / "Played…". Nothing outside the calendar converts days to months. The base model, Now, arcs and battles only print day numbers; Now, arcs and battles keep a fallback for when the calendar is not loaded. Arcs (`chronicle-arcs-view.js:111`) and the graph (`chronicle-graph-view.js:258`) read `event.when.label` directly instead of `labelFor`.

### 3.4 The four readings of "40 Horisal 867" (decision R1)

| Reading | Month view | Other surfaces | Data |
|---|---|---|---|
| **A. Running count; canon months apply** | Confirmed: 11 Misuthar | "Día 40 · 11 Misuthar 867"; event, session and day pages add "registrado como «40 Horisal 867»" | Untouched. New logs may use either form |
| **B. Literal: the table's Horisal is longer** | Horisal holds 40 days or more | No change | Untouched; the DM gives the month lengths |
| **C. Only a day number** | Removed; agenda only | "Día 40" alone; the recorded text stays on the event page | Untouched |
| **D. No answer yet** | Cells numbered by day, canon month as a provisional subtitle (C-05) | As today | Untouched |

A fits the history best, but it is **not proven**. No reading rewrites a recorded date.

**Question for the DM (ready to send):**
> En la crónica, la sesión 1 empieza el «26 Horisal 867» y la sesión 17 termina el «40 Horisal 867». En el calendario publicado de Exandria, Horisal tiene 29 días. En tu mesa, ¿qué es «40 Horisal 867»?
> **(a)** Una cuenta que arrancó el 26 de Horisal y siguió sin cambiar de mes: ese día es el 11 de Misuthar de 867.
> **(b)** Una fecha literal: en tu mesa Horisal es más largo. ¿Cuántos días tiene? ¿Y los otros meses?
> **(c)** Solo un número de día: el mes no importa y preferís no mostrar meses.

## 4. Requirement coverage

| Requirement | State | Where |
|---|---|---|
| Original: days/months/years, current date, counts, select a day, open an event | done | view `monthView`, `agendaView` |
| Original: multi-day, approximate, unknown dates | done in the model; row text wrong | `whenOf`; C-15 |
| Original: travel duration when documented | field ready (`campaignDayEnd`), no data | D4 |
| §1 audit; literal or cumulative | done here | §3 |
| §2 day / narrative date / real date / original record / precision | partial: narrative date and original record share one label | C-02 |
| §2 narrative hour when known | text only (`ig`, `igLabel`); kept so | §6, "Not doing" |
| §2 one place for conversions | done | `resolveDay`, `labelFor` |
| §3 identify the current day; reach recent sessions | partial | C-03, C-18 |
| §3 no record vs confirmed uneventful | partial | C-09, C-19 |
| §3 grouped by session; crowded days | done | `dayPanel` |
| §4 consistent with the agenda; selected day clear | partial | C-05, C-07 |
| §4 month and year navigation; back to the current date | done, except days before day 1 | C-06 |
| §4 past / current / future | missing (current only) | C-09 |
| §5 commitment fields and statuses | partial | C-12 |
| §5 no exact hours | done in the arithmetic, loose in the wording | C-13 |
| §6 active deadlines from Now and from the calendar | Now yes; calendar only on the due day | C-11 |
| §7 tests | see §9 | |

## 5. Findings

### Confirmed defects

| # | Type · severity | Evidence | Solution |
|---|---|---|---|
| **C-01** | data · high | One number in two fields (§3.1) | R1. Until then nothing is converted or corrected |
| **C-02** | functional · high | With `confirmed: true`, `labelFor(40)` = "Día 40 · 40 Horisal 867" and `labelFor(41)` = "Día 41 · 12 Misuthar 867" (run in Node): the recorded text wins (`:232`). Base pages print `igDate` directly | Separate computed date from recorded text (§6.1) + CCR-1 |
| **C-03** | UX/UI · high | "Fecha actual" in the agenda: scroll 0 before and after, from day 40 and from day 26. "Ver en el calendario" on `s17_05`: day row at 1,061 px on an 812 px screen | Reveal the chosen day (CCR-2) |
| **C-04** | functional · high | Fixture: session 17 ending "41 Horisal 867 — dawn" with no event that day → `unparsed: ["end"]`, current date stays 40. The next session can hit this, and its deadlines would not advance | Read a log date with the offset the DM's own pairs share for that month (0 for Horisal 867); if they disagree, stay unread |
| **C-05** | UX/UI · medium | Heading, cell and `aria-label` state the canon date as the date; the panel below says "40 Horisal 867" | While unconfirmed: cell = day number, heading "Días 30–59", subtitle "Misuthar 867 según el calendario canónico, sin confirmar" |
| **C-06** | functional · medium | "Año anterior" shows Horisal 866 with "Día -327"; clicking it opens the current date (`dateKey` is null below 1 and above 9999) | Disable navigation to months with no valid key; clamp the keyboard; `m0866-01` → bare route |
| **C-07** | UX/UI · medium | On Dualahei 867, Dualahei 868 or Horisal 867 the panel under the grid is still day 40, with no cell selected | Show the panel only when its day is in the month on screen; else "Elegí un día…" |
| **C-08** | functional · medium | `#/chronicle/calendar/d0036` in the agenda: no row, no panel, no message | Open the gap that holds the day, with its panel |
| **C-09** | UX/UI · medium | Day 41 says "La crónica no registra acontecimientos este día": the story has not reached it. Future cells look like past empty ones | `is-future` cells and "La historia todavía no llegó a este día"; before day 26, "Antes del primer registro" |
| **C-10** | functional · medium | A fulfilled commitment still marks its old deadline with the pending icon (fixture: limbo, met on day 40, marks day 42 "1 plazo") | Open ones on the due day; settled ones on the day they were settled, with the done icon |
| **C-11** | functional · medium | A commitment without a known day appears nowhere in the calendar | "Compromisos abiertos (n)" above both views, from `openCommitments`; absent when empty |
| **C-12** | functional · medium | No responsible person (`characterIds`/`npcIds` mix everybody), no imposer, `unknown` is a validation error | Three small additions (§6.2) |
| **C-13** | UX/UI · medium | 24 hours from day 40 gives "Queda alrededor de 1 día". By session 17 it is night and no source gives the hour: less than a day is left, how much is unknown | "Vence al día siguiente; la hora no está registrada" / "Due the next day; the hour is not recorded" |
| **C-14** | UX/UI · low | Now words the same facts itself: "Queda ≈ 1 día" against "Queda alrededor de 1 día" | The calendar gives the text; Now prints it |
| **C-15** | UX/UI · low | Second day of a two-day event: "0 acontecimientos" in the row, while its panel lists the event. Same for a day with only a deadline | "1 en curso"; no zero count when the row says something else |
| **C-16** | data · low | Circular epoch comment; `verified: true` on Horisal only, read by nothing | Correct the comment, drop `verified`, cite §3.2 |
| **C-17** | data · low | The log template prescribes `<day> Horisal 867`, so every new log extends the count | Reword once R1 is answered (CCR-3) |

### Improvements

- **C-18** (UX/UI, medium) Agenda newest day first, and newest session first inside a day (events keep their recorded order), as the Chronicle does by default. On a phone day 40 would start near 385 px instead of 1,007 (same measure), with no scrolling.
- **C-19** (UX/UI, low) Gap lines say what the session numbers already tell: "Días 30–31: sin registro · sesiones 3–7 sin crónica", "Días 27–28: sin registro, entre las sesiones 1 y 2".

**Checked, no defect:** fold state and scroll survive opening an event and coming back on a phone; month cells are 46×48 px; keyboard path; current date from the month view.

## 6. Design of the solution

### 6.1 Source of truth

| Concept | Field | Rule |
|---|---|---|
| Day | `events[].campaignDay` | The only number used for position and arithmetic; never renumbered |
| Narrative date | computed from the day by the definition | Shown only when the definition is confirmed |
| Original record | `events[].igDate`, `sessions[].ig` | Verbatim; never rewritten |
| Real date | `sessions[].playedOn` | Only as "Jugada el…" |
| Precision | `event.when.precision` | As today |
| Hour | text of `ig` and `igLabel` | Shown, never computed |

New `dateInfo(model, day)` → `{ day, date, recorded, provisional }`: `date` is the computed date when confirmed, else the recorded text; `recorded` is filled only when it differs from `date`; `provisional` is the canon reading while unconfirmed. `labelFor` keeps its signature and uses it, so battles and Now follow without changes.

### 6.2 Commitments

Additions to the record, all optional:
- `responsibleIds: []` — who must keep it (characters or NPCs).
- `setBy.personId` — who imposes it.
- `status: "unknown"` — tone `other`; not returned by `openCommitments`; never computed as overdue.

`characterIds`/`npcIds` stay as "also involved"; the page and the reverse index use the union, so nobody is written twice. The page gains *Responsable* and *Lo exige*. Both references are validated by `calendar.commitment.unknownRef`.

**One thing owed = one record.** Ashardalon's terms become several records that share `setBy.eventId: "s15_10"`; that event's page already lists them together. A single record with parts was rejected: status, deadline and resolution belong to each thing, and one shared deadline would show the heart as overdue when no source says it was due.

### 6.3 What the dashboard can rely on

- **Today:** `commitmentState` → `status, display, computed, tone, label, due {day, from, to, precision}, current, remaining {days, precision} | null, dueNow`; `openCommitments` = recorded `pending`, soonest first, unknown deadline last. Nothing is removed or renamed.
- **Hours:** always `approximate`, even when the record says `exact` (24 h from day 40 → day 41, `remaining.days` 1).
- **Added:** `dueText` and `leftText` (localized) on the state; `settledIn(model, sessionNo)`; `dateInfo`.

### Not doing (KISS/YAGNI)

- No `time` field on events: no log gives an hour for `s15_10`, so nothing could be computed with it.
- No "quiet day" field: a `downtime` event with `campaignDayEnd` (D4, already read) states it in the DM's words. No day is confirmed uneventful today; empty means "no record".
- No weekday names (D3), no second calendar engine, no date picker, no bulk rewrite of `igDate`, no commitment editor in the Taller.

## 7. Content for the DM to approve

State as of the end of session 17: day 40, night. Nothing below is overdue: the 24 hours end on day 41.

| Proposed record | Status | Deadline | Evidence | Certainty |
|---|---|---|---|---|
| `ashardalon-white-stone` — a sample of the white stone. Ereldra owes it; Ashardalon imposes it; quest `ashardalon` | pending | 24 h from `s15_10` → ≈ day 41 | `s15_10` "A sample of the white stone within 24 hours". `s17_05`: she takes a real stone conjured by Torog. No event records a delivery; the way to send it is the parchment of `s13_08` | Deadline explicit. **Open:** does Torog's stone count as the sample? |
| `ashardalon-page-666` — page 666 of Baba Yaga's book | pending | same 24 h | Session 15 `effects[1]` and plot B tie the page to the 24 h; `s15_10` lists it separately and closes with "Twenty-four hours". `s17_13`, `s17_14`: she holds a second, real page and says she will give it to no one; Mortis does not believe her | Deadline from the log, not from the event |
| `ashardalon-heart` — a heart | pending | unknown | `s15_10`: he asks for Fungrim's, she offers Elías's, "unclear which stands". `s16_02`: Fungrim has none. `s17_13`: she will not have him die for it. `s16_04`: Elías is a prisoner at the temple | **Unknown** whose heart and by when |
| `ashardalon-dis-castle` — Pike's account of her bond with the lord of Dis and the way into his castle | pending | unknown | `s15_10`. `s16_08`: Pike speaks of Zerxus; Ereldra has heard he rules Dis. No event records the way in | **Unknown** whether the 24 h cover it |
| `cassandra-limbo` — revive Cassandra before her soul moves on | fulfilled by `s13_04` | about 10 days from `s8_01` → ≈ day 42 | `s8_03` "roughly ten days"; later estimates ~7 (day 38) and ~6 (days 39 and 40) point to days 45–46 | Met under every estimate, so none has to be chosen |

**Answer on the reference case:** none of the four demands is met. The stone and the page are in Ereldra's hands but not delivered; the heart and the castle are open. Unknown: how far the 24 hours reach and how many remain.

**Left out (recommended)**
- `kraghammer-leave`: an expected answer, not a promise (session 13 `effects[3]`, `s13_01`). No answer is recorded, and in `s15_04` Ereldra called the axe while charmed. If wanted, it enters as `unknown`.
- No recorded deadline: Torog's pact (`s17_13`, quest `soul-forge`), the axe's promised return (`s13_01`), Allura's mission (session 2), Mortis's vow about the book (`s10_03`), the incense (`s8_05`, delivered in `s13_02`).
- Allura's 2-hour bind (`s2_05`) is a spell running out.

## 8. Files, dependencies, CCRs

**Mine:** `js/chronicle-calendar.js`, `js/chronicle-calendar-view.js`, `locales/calendar.{en,es-AR}.js`, `css/calendar.css`, `tests/calendar.test.js`, `tests/browser/calendar.mjs`, `docs/calendar.md`; after approval `data/commitments.json` and the `commitments` key of `es-AR.json`.

**Depends on:** R1 for §3.4 (everything else ships under reading D); R2 for content; the TL for the CCRs. Dashboard: replace its own deadline wording with `leftText`. Arcs and graph: `labelFor` instead of `when.label`, only under A or C.

| CCR | What and why | Rejected alternative |
|---|---|---|
| **CCR-1** `index.html` | The four places that print `dayLabels`/`igDate` (3463, 3484, 3959–3960, 3986–3990) ask `M.peer("calendar")` for the date and keep the recorded text as fallback. Needed only for A or C | Rewriting 97 `igDate`s: loses the original record |
| **CCR-2** `index.html` | In `_afterRoute`, when a mode's argument **changed**, bring the main list's `[data-reveal]` element into view, below the sticky bar; the same helper as `ui.reveal()` for the button. An unchanged argument (Back from an event) keeps today's scroll | Scrolling from the view: `_afterRoute` then overwrites it |
| **CCR-3** docs | `session-log-template.md` (date line, C-17), `data-model.md` (new fields, status, codes), `features.md`, `CLAUDE.md` | — |
| **CCR-4** contract v1.5 | Calendar `api` gains `dateInfo` and `settledIn`; `commitmentState` gains `dueText` and `leftText` | A wording helper in each feature |

## 9. Steps and tests

| # | Step | Test |
|---|---|---|
| 1 | `dateInfo`; `labelFor` on top; comment and `verified` (C-02, C-16) | unit: day 40 and 41 under A, B and unconfirmed |
| 2 | Log dates read through the shared offset (C-04) | unit: "41 Horisal 867" with no event → current date 41; disagreeing pairs → unread + warning |
| 3 | Commitments: new fields, `unknown`, settled marks, `settledIn`, `dueText`/`leftText` (C-10, C-12, C-13) | unit: each code both ways; 24 h text in both languages; a fulfilled one leaves its due day |
| 4 | Agenda: newest first, gap lines, day inside a gap, row counts, not-reached text (C-08, C-09, C-15, C-18, C-19) | browser at 375 and 1280 px: `d0036`, `d0041`, two-day fixture |
| 5 | Month: day-numbered cells while unconfirmed, future style, limits, panel only for its month (C-05, C-06, C-07, C-09) | browser: no "Día -"; no canon date as a cell's name; keyboard path |
| 6 | Open commitments above both views; page fields (C-11, C-12) | browser with fixtures; hidden when empty |
| 7 | After CCR-2: `data-reveal` (C-03) | browser: day 40 in view from the button, a deep link and an event; Back keeps the scroll |
| 8 | After R2: records and Spanish texts | validator with 0 warnings; Now and calendar agree |
| 9 | After R1: definition, CCR-1, template | §3.3 re-run: one date per day on every surface |

Existing checks to update: agenda order and gap texts in `calendar.mjs`; the month check that expects "Misuthar 867" as the heading.

**The spec's test cases**

| Case | Today | To add |
|---|---|---|
| Month and year changes | unit 2, browser month | days before 1 and after 9999 |
| Unknown / approximate dates | unit 6 | the undated tray in the browser |
| Multi-day events | unit 6 | browser |
| Sessions sharing a day | unit 4, browser | newest-first order |
| Days without records | unit 4 (gaps), browser | deep link into a gap; future day |
| Fulfilled, pending, overdue | unit 12, browser page | settled marks; `unknown` |
| Deadline without an exact hour | unit 12 (window) | wording |
| Deep links | browser (day, month, invalid) | the day is visible |
| Agenda and month agree | **missing** | same count, sessions and deadlines for every indexed day |

## 10. Risks and acceptance

- **R1 unanswered:** everything but step 9 still ships, under reading D.
- **Reveal against saved scroll:** the rule "only when the argument changed" is the guard; covered by a browser check.
- **The 24 hours will need the DM soon:** once a log reaches day 42, the stone and the page show as overdue (computed) unless resolved. That is intended; the validator warns.
- **Prose ages:** summaries state what an event says, with its id, not a running status.

| Spec section | Accepted when |
|---|---|
| 1–2 Audit, source of truth | §3 reviewed; `dateInfo` is the only place that chooses the date; no recorded date changed |
| 3 Agenda | On a phone the current day is visible on opening and after "Fecha actual"; no record, not reached and recorded days read differently |
| 4 Month | No provisional date is shown as a fact; the panel always matches the month; the three kinds of day differ by more than colour |
| 5 Commitments | All eleven fields and five statuses can be recorded; no text gives hours left |
| 6 Integration | Every open commitment can be reached from Now and from the calendar, with the same words |
| 7 Testing | The "to add" column is green; validator 0 warnings; existing suites green |

## 11. Decisions for the user

1. **R1 (= D1) What is "40 Horisal 867"?** Options in §3.4. Recommendation: (a), if it matches your notes. Blocks step 9 and CCR-1 only.
2. **R2 (= D2) Approve the five commitments of §7?** Recommendation: yes, leaving `kraghammer-leave` out. Three facts only you know: do the 24 hours cover all four demands; which heart stands; does Torog's stone count as the sample? Blocks step 8.
3. **R3 Keep "Día 40" as the visible number?** It continues session 1's date (26), so it is not the campaign's 40th day. Recommendation: keep it, since links and data use it, and explain it in the help. Blocks nothing.
4. **R4 Days 27–28 (between sessions 1 and 2, both logged): uneventful, or just not recorded?** Recommendation: leave "sin registro" unless you confirm it. Blocks nothing.
