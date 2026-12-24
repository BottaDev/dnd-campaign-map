# Refinement round 2 — plan

> Technical Lead, 2026-12-24. Base: `main` @ `1f555b0`. Branch: `integration/refinement-2` (nothing is pushed or published).
> It continues [MASTER_REFINEMENT_PLAN.md](MASTER_REFINEMENT_PLAN.md) (round 1, 2026-12-23) and the QA of the same day
> ([docs/qa](../qa/FINAL_QA_REPORT.md)). The contracts of [SHARED_ARCHITECTURE.md](SHARED_ARCHITECTURE.md) stay binding, plus v1.6.

## 1. Baseline

Validator: 0 errors, 0 warnings. Unit tests: 324 of 324. Browser suites: all green (smoke in 5 parts, taller, five features).
There is no build, linter or type checker in the project, by design: a static site without a build step.

## 2. What was asked, and what already exists

| Feature | Already there (round 1) — not rebuilt | Gap this round closes |
|---|---|---|
| **Now** | Date, party state, last places, own vs shared quests, arcs, battles' aftermath, deadlines | Ashardalon's four demands read as four unrelated rows; a card names only one deadline; own and shared goals look alike; 2,350 px on a phone |
| **Graph** | Typed, directed relations; certainty; states and changes with their events; filters; list; layout tested at every centre | Some arrows run against their own word (*Devotion* from the god to the devotee); no way to record a tie that grew stronger, changed its nature, or a hypothesis settled; names cut on phones |
| **Calendar** | Real dates beside the logs' wording; agenda and month; blank vs future days; commitments; the Chronicle's filters apply | Day 40 holds 66 events; the character filter is out of sight; counts do not say what a filter leaves out |
| **Arcs** | Four approved arcs; search, kind, character and order; status filter only when statuses differ | No status filter in sight today; turning points do not stand out; Ayante and the world's own stories not reviewed since D5–D7 |
| **Battles** | Two battles, sides, fates, later situations, links everywhere, a block on each character's page | Smaller fights are nowhere; nothing tells a skirmish from a battle; the way from a character to all their battles |

**The date question (day 40 · "40 Horisal 867" · 11 Misuthar 867).** The rule is the DM's own answer of 2026-12-23 (U5/D1: use the
real dates), over a calendar whose Horisal has 29 days. It is not proved by the logs, which count on past day 29. Nothing
recorded is rewritten: the page shows the normalised date and says what the log wrote. It stays as it is; the calendar
specialist checks that every surface keeps the two apart.

## 3. Team

Real, independent agents (one worktree and one branch each), coordinated by the TL. The two QA agents start only once
everything is integrated, and have written none of it.

| Agent | Branch | Owns (nobody else edits it) |
|---|---|---|
| dashboard-specialist | `refine2/dashboard` | `js/chronicle-now*.js`, `css/now.css`, `locales/now.*`, `tests/now.test.js`, `tests/browser/now.mjs`, `docs/now.md` |
| relationship-graph-specialist | `refine2/graph` | the same set for `graph`; `relations[]` in `characters.json`/`npcs.json` and `people.<id>.relations` in `es-AR.json` |
| calendar-specialist | `refine2/calendar` | the same set for `calendar`; `commitments.json` and `commitments` in `es-AR.json` |
| narrative-arcs-specialist | `refine2/arcs` | the same set for `arcs`; `arcs.json` and `arcs` in `es-AR.json` |
| battle-log-specialist | `refine2/battles` | the same set for `battles`; `battles.json` and `battles` in `es-AR.json` |
| Technical Lead | `integration/refinement-2` | `index.html`, `js/chronicle-model.js`, `js/chronicle-views.js`, the Taller, main locales, `sw.js`, `tools/`, `smoke.mjs`, shared docs, `events`/`sessions`/`quests`/`locations.json` and their Spanish |
| functional-qa-specialist, narrative-ux-qa-specialist | — | their reports in `docs/qa/` only |

A change needed in somebody else's file is a **contract change request** (CCR) to the TL, never an edit.

## 4. Contract v1.6

In `SHARED_ARCHITECTURE.md`. In short: `peer("calendar").groupCommitments(model, list)` (the one grouping, for Now and the
calendar), four more kinds of change in a relation, `battles.json` → `scale`.

## 5. Rules for content

1. Every sentence comes from an event or a session log, cited by id. What they do not say stays unsaid.
2. Told by someone is written as told by someone; likely is `certainty: "suspected"`; unknown is said to be unknown.
3. English and Spanish together, positional lists of equal length. Spanish is rioplatense, and does not add facts.
4. Recorded texts (`events`, `sessions`) are the source. They are corrected only where another record proves the slip.
5. Every addition or correction goes to the refinement report with its evidence, for the DM's review before publishing.
6. A question only the DM can answer is listed, not answered.

## 6. Order

1. Foundation (this commit) → 2. five specialists in parallel, and the TL's shared fixes → 3. merge calendar → battles →
graph → arcs → dashboard, with a full run at the end and a check of the seams → 4. two independent audits → 5. fixes by each
module's owner, checked again by QA → 6. review of the whole diff, reports.

The TL's shared fixes are the open findings of round 1's QA that need no answer from the DM: quest summaries that state what
is no longer true (DAT-01, 02, 03, 05, 06, 15, 16), translations that change the sense (I18N-01 to 05), links missing on
events (DAT-09), Back and scroll (FUN-03, FUN-04) and small accessibility defects.

## 7. Risks

| Risk | Mitigation |
|---|---|
| Interpreting the story | §5; the narrative QA reads every new text against its evidence |
| Two agents, one file | §3; `es-AR.json` is split by top-level key |
| A test bent to pass | The frozen campaign (`tests/fixtures/campaign-17`) is never edited; a changed expectation is explained in the commit |
| Five test runs on one computer | Suites share a limit on how many browsers run at once |
