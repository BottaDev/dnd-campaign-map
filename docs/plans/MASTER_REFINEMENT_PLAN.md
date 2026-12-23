# Master refinement plan — Crónica de Exandria

> Technical Lead, 2026-12-23. Base: `main` @ `b3d0fd6` (published). Status: **proposed, awaiting the user's explicit approval**.
> Phases 1–2 only: no code, data or test was changed, nothing was committed.
> Where this document and an engineer's plan differ, **this document wins**.

| Plan | Owner | Prefix |
|---|---|---|
| [`RELATIONSHIP_GRAPH_REFINEMENT.md`](RELATIONSHIP_GRAPH_REFINEMENT.md) | `graph-engineer` | `G-` |
| [`CALENDAR_REFINEMENT.md`](CALENDAR_REFINEMENT.md) | `calendar-engineer` | `C-` |
| [`BATTLE_LOG_REFINEMENT.md`](BATTLE_LOG_REFINEMENT.md) | `battlelog-engineer` | `B-` |
| [`DASHBOARD_REFINEMENT.md`](DASHBOARD_REFINEMENT.md) | `dashboard-engineer` | `N-` |
| [`NARRATIVE_ARCS_STATUS.md`](NARRATIVE_ARCS_STATUS.md) | Technical Lead | `A-` |

Specs: `specs/refinement/`. Contracts: [`SHARED_ARCHITECTURE.md`](SHARED_ARCHITECTURE.md), still binding, plus §5 below.

## 1. Verdict

1. **The architecture holds.** Nothing needs replacing: every fix extends the existing modules, registry and contracts.
2. **Three visible problems are missing data, not broken code:** unclassified relations, the invisible Arcs section, and no commitments. Their code works on fixtures.
3. **There are real defects on the live site**, and some would get worse as soon as that data is entered. So the code goes first and the content after it.
4. **Nothing narrative is assumed.** Every record, text or classification waits for the DM.

## 2. Audit

### 2.1 Baseline

| Check | Result |
|---|---|
| Published site | The files compared (`index.html`, `sw.js`, two feature modules, four data files) are identical to `main`, line endings aside; the four feature branches are merged |
| Validator | 0 errors, 0 warnings: 97 events, 11 sessions, 21 quests, 4 PCs, 51 NPCs and factions, 33 places |
| Unit tests | 294 of 294 |
| Browser checks | 144 of 145. The failure is older than this round: the Sessions search hint is wider than its field at 320 px |

### 2.2 High-severity findings

74 findings in total. These are the high ones; the rest are in each plan. *Checked* = the TL reproduced it on the real model, data, history or page. *Reported* = measured by the engineer, not repeated by the TL.

| # | Kind | Problem | TL |
|---|---|---|---|
| **A-4 / N-04** | functional, live | The top bar pushes *Help* off screen at 720 and 1180 px. A ninth tab (Arcos) would also do it at 768, 1280 and 1366 px | Checked |
| **N-01, N-02** | functional, live | "Each in a different place" is false after sessions 11, 16 and 17, and members absent from the latest session are ignored: a session 18 with Ayante alone at Emon reads as the group together there | Checked |
| **N-05** | functional, live | Each protagonist shows 12–13 of the 14 active quests, because attending an event counts as having the quest | Checked |
| **N-07** | functional, once arcs exist | Every party card would list 5–6 of 6 arcs | Checked |
| **C-04** | functional, next session | A log that ends on a day with no event is not read: the current date and every deadline stay behind | Checked |
| **C-02** | functional | Setting the calendar to "confirmed" would show day 40 as "40 Horisal 867" and day 41 as "12 Misuthar 867" | Checked |
| **C-03** | UX/UI, live | "Current date" and links to a day do not bring that day into view | Reported |
| **B-2** | functional, live | *The Dragon at Kraghammer* is missing from Kraghammer's page and from session 8, and is listed last in both orders | Checked |
| **B-3** | UX/UI, live | A battle outcome reads as the present: Cassandra "Murió", though she is alive again in `s13_04` | Checked (data) |
| **G-1** | functional, live | The text list leaves out relations at 15 of 41 centres (Ereldra: 11 announced, 6 listed) | Checked |
| **G-2** | functional, live | Expanding makes the graph unreadable: side 472 → 2,062 units with two expansions | Checked |
| **G-3** | functional, live | At 6 centres someone else's relation is drawn exactly through the central person | Checked |
| **G-15** | UX/UI, live | Nothing says what a line means until it is touched | Reported |
| **G-8** | functional, once classified | "Desde…" would date a relation by its first *evidence*, not by its start | Checked (code) |
| **C-01** | data | "Día 40" and "40 Horisal 867" are one number written twice (commits `60a6117`, `80f8f11`), not two sources | Checked |
| **B-1** | data, live | The battle says Elías is held "to be handed over to the law"; session 15 says his fate is not settled | Checked |
| **G-10, G-11, G-12** | data | 43 of 43 relations unclassified; four "Likely…" ties drawn as confirmed; Sarenrae has no relation at all | Checked |
| **N-11** | data | Ashardalon's 24-hour deadline (`s15_10`) appears on neither the dashboard nor the calendar | Checked |
| **A-1** | data | No arc is recorded, so the section hides itself | Checked |

Two medium findings matter for the order of work: **A-5** (the Taller stops protecting events used by arcs and battles after it re-reads the data) and **G-14** (an English relation without its Spanish pair turns *all* of that person's relations to English). Both checked.

### 2.3 Narrative arcs

Implemented, tested, merged and published; hidden because `data/arcs.json` is empty. No second system will be built. Four arcs are recommended for approval: Sorfon's Origin, Mortis's Past, Ereldra and Ashardalon, The Conflict with Torog. Locus is optional; Ayante's aristeia stays a quest.

## 3. Scope

**In:** the findings of the five documents; the optional fields of §5.2; content approved by the DM.

**Out:**

| Left out | Why |
|---|---|
| Taller forms for arcs, battles, commitments and relation types | New feature; the Taller keeps their data intact |
| Graph full screen | Decide after seeing the new layout, which covers most of the need. The engineer proposed it as a last, droppable step |
| Weekday names, exact hours, "quiet day" and "stale quest" flags, priorities, invented next steps | No recorded data supports them |
| A graph of the whole campaign, new libraries, a backend | Not needed |
| Rewriting recorded dates | The original record is never changed |

## 4. Conflicts between plans, resolved

| Topic | Resolution |
|---|---|
| The dragon's fate on the dashboard (battle log gives it a text, dashboard hides it) | Shown only with an approved `later` text and while not `closed`; otherwise hidden |
| Whose commitment is it (calendar adds `responsibleIds`, dashboard reads `characterIds`) | The card uses `responsibleIds`; `characterIds` only when nobody is named responsible. `openCommitments({personId})` covers both |
| Words for deadlines and fates | One source each: the calendar's `dueText` / `leftText` and `battles.personal.*`. The dashboard drops its own copies |
| Dates in arcs and graph read `event.when.label` directly | Both go through the calendar's `labelFor`, as the contract already says |
| What happened to someone after a battle: `later`, or the relation's `changes`? | `later` = a person's situation after a battle. `changes` = a turn in a relation. Neither copies the other |
| Torog's identity, and who is certainly Ashardalon's warlock | One answer each (U9, U10), applied alike to arcs, battles, relations and commitments |
| Graph plan: "steps 1–6 need no decision" | Not quite: `changes` needs U3, and step 6 needs CCR-1 of the graph |

## 5. Shared contracts (v1.5) — fixed before anyone starts

### 5.1 Interfaces

| Provider | Interface | Consumer |
|---|---|---|
| Battles | `pendingFates(model)` → `[{battleId, personId, sideId, outcome, evidence, session, later: {eventId, session, text} \| null, mention: {eventId, session} \| null}]`; only captured or escaped, never `closed` | Dashboard |
| Calendar | `commitmentState` gains `dueText`, `leftText`; new `settledIn(model, sessionNo)` and `dateInfo(model, day)` → `{day, date, recorded, provisional}` | Dashboard, battles, arcs, graph |
| Page | `ui.reveal()`; `[data-reveal]` brought into view when a mode's argument changes; `data-role` on each `.cc-beat` | Calendar, battles |

Every addition is optional for its consumer: today's names stay, so branches can land in any order.

### 5.2 New optional data fields

| File | Field | For |
|---|---|---|
| `battles.json` | `locationIds[]`; participant `later {eventId, text, closed?}` | B-2, B-3 |
| `commitments.json` | `responsibleIds[]`, `setBy.personId`, status `unknown` | C-12 |
| `sessions.json` | `partyAt[{characterIds[], locationId}]` | N-03, confirmed location |
| `quests.json` | `protagonistIds[]` | N-05, only where the names cannot say whose goal it is |
| `relations[]` | `changes[{eventId, kind}]`; type `rival`; role `client` instead of `warlock`; direction optional for `binding` | Evolution; spec categories |

None is required, none stores a value that can be derived, and no existing record changes.

### 5.3 Contract change requests

All accepted. Only the TL edits these files.

| Request | File | Wave |
|---|---|---|
| Dashboard N-1, N-6: grid column, fixed tabs, *Más ▾*, on-screen check | `index.html`, `smoke.mjs` | 0 |
| Battles CCR-1 (`data-role`), calendar CCR-2 (reveal), graph CCR-1 (kind on the Relationships rows) | `index.html` | 0 |
| A-5; graph CCR-2 (changing a relation's person drops its classification) | `js/chronicle-taller.js` | 0 |
| Dashboard N-3, N-4: field order for the two new fields | `js/chronicle-editor.js` | 0 |
| Calendar CCR-4 and §5.1 | `SHARED_ARCHITECTURE.md` | 0 |
| Dashboard N-2, N-5: Now as home, tour texts | `index.html`, main locales, manifest, `sw.js` | 2 |
| Calendar CCR-1: pages ask the calendar for the date. **Only with reading (a) or (c) of U5** | `index.html` | 4 |
| Battles CCR-2 and CCR-3, calendar CCR-3, graph CCR-3 | shared docs, `CLAUDE.md`, `now` locale | with each merge |

## 6. Navigation

The number of tabs becomes fixed, so new records never change the bar again.

| | Visible | Inside *Más* |
|---|---|---|
| Desktop and tablet | Ahora · Crónica · Sesiones · Misiones · Personajes · Mapa · **Más ▾** | Lugares · Arcos · Combates |
| Phone | Ahora · Crónica · Sesiones · Misiones · **Más** | Personajes · Lugares · Arcos · Combates · Mapa · Guardados · Ayuda · Íconos |

- `#/` opens *Ahora*, and the logo always returns to it. Every existing link keeps working. Arcos and Combates still appear only with records.
- The engineer simulated the bar at 15 widths in both languages with no button off screen and no tab cut (smallest margin 13 px). The *Más ▾* panel itself has not been built or tested.
- **Cheaper alternative:** the same bar with *Más* opening today's bottom sheet, and the Chronicle still home.

## 7. Implementation

### 7.1 Waves

| Wave | Work | Who | Gate |
|---|---|---|---|
| **0 · Foundation** | Contracts v1.5 · top bar and *Más ▾* · page hooks · Taller fixes · the 320 px search hint · a filter for `smoke.mjs` so it can run in parts | TL | Every suite green; every top-bar control on screen at 720, 768, 1024, 1180, 1280, 1366 and 1440 px, both languages, nine sections |
| **1 · Features** (parallel) | **Calendar:** steps 1–7 · **Battles:** steps 1–6, 8, 9 · **Graph:** steps 1–6, 9 · **Dashboard:** steps 1–6 | Four engineers | Own suites green on today's data and on fixtures; TL review |
| **2 · Integration** | Merge calendar → battles → graph → dashboard · Now as home · arcs A-6, A-7, A-8 | TL | Full run after each merge |
| **3 · Content** | Approved records only, English and Spanish together, one set at a time: battles → relations → commitments → quest and session fields → arcs | TL enters, engineers draft | Validator with 0 warnings after each set |
| **4 · Calendar reading** | What U5 decides: definition, CCR-1, log template | Calendar + TL | One date per day on every surface |
| **5 · QA** | §8 and `FINAL_QA_REPORT.md` | TL | Report delivered |

Waves 0–2 need no narrative answer. Wave 4 can happen whenever U5 is answered.

**Order that must be respected**
- Top bar **before** arcs content (A-4).
- "Desde" fix (G-8) **before** any relation gets events.
- The battle rule `fate-no-evidence` lands **with** its two evidence links (B-8), or the validator stops being clean.
- An English relation and its Spanish pair go in **the same commit** (G-14).

### 7.2 Branches and ownership

- `integration/refinement` from `main`, in its own worktree, so your checkout and your change to `.claude/launch.json` stay untouched.
- `refine/calendar`, `refine/battle-log`, `refine/graph`, `refine/dashboard`: one worktree each, cut after wave 0.
- Nothing reaches `main` or the remote without your authorization.
- The four worktrees left from the previous round are clean and merged. They stay until you say otherwise.

| Owner | Files |
|---|---|
| Each engineer | Their module, view, locales, CSS, unit and browser tests, and `docs/<feature>.md` |
| TL only | `index.html`, `js/chronicle-model.js`, `js/chronicle-views.js`, the Taller and its core, main locales, `sw.js`, `manifest.webmanifest`, `tools/`, `smoke.mjs`, arcs files, shared docs, every file in `data/` |

**Agent Teams:** the setting is on, but this session has no team tools (shared task list, mailboxes between teammates). As in the previous round, the four engineers run as named, independent agents coordinated by the TL.

**Review before each merge:** only owned files touched, contracts respected, no duplicated logic, no device clock, no HTML from strings, tokens only, both languages, keyboard and touch, and a look at the page at 1280 and 375 px.

### 7.3 Releases

Each one is offered for your authorization separately.

1. **Navigation and foundation** (wave 0). It fixes a defect visible today.
2. **The four features and the new home** (waves 1–2).
3. **Approved content** (waves 3–4).

## 8. Tests and QA

| Area | How |
|---|---|
| Existing suites | Validator, 294 unit tests, 145 browser checks. Those that change on purpose are listed in each plan |
| New unit tests | Group state after each of the 11 sessions and a synthetic session 18 · quest roles, 14 rows · text list = graph at every centre, with and without filters · dates under each reading · a log ending on an empty day · each validation code both ways · the Taller re-read |
| New browser checks | Top bar at seven widths × two languages × nine sections · *Más ▾* by keyboard and touch · the chosen day in view · the graph after two expansions · Cassandra's, Aldis's and Kraghammer's pages |
| Cross-feature | event ↔ battle ↔ arc ↔ quest · dashboard rows to their source · same day and same deadline words everywhere · Back keeps the context |
| Old links | Every existing route, `#/`, an unknown route, favourites and history |
| Sizes and access | 320, 375, 720, 1024, 1280 px · keyboard only · focus · targets · colour never the only cue |
| Data | Both languages complete · files byte-identical apart from the approved records · Taller round trip |
| Offline | Service worker serves the new version |

Suites run in parallel parts, never skipping a check. **Not covered by this setup:** a real screen reader, a real phone, browsers other than Edge. The report will say so.

## 9. Risks

| Risk | Mitigation |
|---|---|
| Interpreting the story | Doubtful rows are marked in each plan and wait for you; what stays open stays "unknown" |
| The top bar change touches tests in four suites | Done alone, first, by the TL |
| Two engineers need the same shared file | Only the TL edits it, in wave 0, before the branches exist |
| `later` or a commitment goes out of date | A newer mention shows by itself; pending deadlines are computed against the story's date; the validator warns |
| Now as home surprises readers with saved links | Every route keeps working; the welcome shows on both pages |
| 6–7 label clashes remain in the graph prototype (from 36) | Finished in the graph's step 3; measured in QA |
| Cost: this audit used about 1.3 million tokens across the four agents, and implementation will use more | Waves are independent: you can approve and stop at any one |

## 10. Decisions

**Answered by the DM on 2026-12-23:** the plan is approved (U1–U4) · **U5** the real dates, so day 40 = 11 Misuthar 867 · **U8**, in part: the 24 hours probably cover the four demands (recorded as approximate) · **U13** the four recommended arcs. The same day the DM approved the whole [CONTENT_PROPOSAL.md](CONTENT_PROPOSAL.md) with its recommendations, which answers the others; **U7** (who of the party fought at Kraghammer) and **U15** (the debt to Allura) stay open, with nothing recorded about them.

**Approving this plan accepts the recommendations U1–U4**, unless you say otherwise. U5–U16 are about the story: they are never assumed, and they block only the content they name.

### Product

| # | Decision | Recommendation | From |
|---|---|---|---|
| **U1** | Fixed bar with *Más* (§6) | Yes | DN-1 |
| **U2** | *Ahora* as home and first tab; on phones Misiones stays visible | Yes | DN-2, D11 |
| **U3** | The optional fields of §5.2, including the list of relation changes with "se resintió" | Yes | DN-3, DN-4, Q4 |
| **U4** | Keep "Día 40" as the visible number, explained in the help, and place an undated battle by what is known ("a más tardar el Día 32") | Yes | R3, battles 4 |

### Story

| # | Question | Recommendation | Blocks |
|---|---|---|---|
| **U5** | What is "40 Horisal 867", if Horisal has 29 days in the published calendar? **(a)** a running count, so it is 11 Misuthar · **(b)** a longer Horisal at your table · **(c)** only a day number | (a), if it matches your notes | wave 4 |
| **U6** | Is Elías's fate still open, as session 15 says? | Yes: correct the three texts | B-1 |
| **U7** | Who fought the dragon at Kraghammer: Fungrim? The party? | Add Fungrim; the party only if you confirm it | B content |
| **U8** | Ashardalon: do the 24 hours cover all four demands? Whose heart stands? Does Torog's stone count as the sample? | Only you know | commitments |
| **U9** | From which event is "the voice" certainly Torog? | `s17_11` | arcs, relations, battles |
| **U10** | Are Fungrim, Elías and Eskeliga certainly Ashardalon's warlocks? | Keep them as suspected while the text says "Likely" | relations |
| **U11** | At the end of session 17, are Ereldra and Mortis together or apart? Did their bond strain or break? | Two groups; strained | dashboard, relations |
| **U12** | Mortis and the Raven Queen: two relations, patronage and romance? | Yes, without marking the love as over | relations |
| **U13** | Which arcs to record, and may I draft their texts for your review? | The four of §2.3; yes | arcs |
| **U14** | Does Locus join the hunt at `s14_07` (he follows the blood) or at `s15_01` (the clearing)? | `s14_07` | B content |
| **U15** | Is the debt with Greyskull (`greyskull-debt`) still active? No news since session 2 | Your call | – |
| **U16** | Were days 27–28 uneventful, or just not recorded? | Leave "sin registro" | – |

### Content to approve in groups, at wave 3

| Group | Where |
|---|---|
| 43 classified relations and 10 missing ones; doubtful rows marked **R** | Graph plan §6 |
| Battle texts, evidence and last documented situations (C1–C14) | Battle plan §6 |
| Five commitments: four for Ashardalon, plus Cassandra's limbo, fulfilled | Calendar plan §7 |
| `protagonistIds` for two quests and `partyAt` for session 17 | Dashboard plan §6 |
| Arcs, once drafted | Arcs status §6 |

**Earlier decisions:** D1 is now U5; D2, U8; D5–D7, U13; D10, U9–U12 and the relations table; D11, U2. D3 (weekday) stays open and only leaves the month without weekday names. D4's fields already exist and are used only when a log states a value.

## 11. Acceptance

- Every criterion of the five specs passes the check named in its plan.
- No high-severity finding stays open, except those waiting for an answer from you, listed as such.
- All suites green, including the check that fails today, and the validator with 0 warnings.
- Every top-bar control reachable at every tested width, in both languages.
- No fact shown as current that a later event contradicts, and no narrative text you did not approve.
- `FINAL_QA_REPORT.md` states what was tested, how, and what was not.
