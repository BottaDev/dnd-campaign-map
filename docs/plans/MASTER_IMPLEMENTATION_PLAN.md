# Master implementation plan — five new features for Crónica de Exandria

> Technical Lead. Status: **proposed — awaiting the user's explicit approval** (no code is modified before it).
> Date: 2026-12-21. Base: `main` @ `35c4ef3` (clean). Companion documents:
>
> | Document | Content |
> |---|---|
> | `SHARED_ARCHITECTURE.md` | contracts v1: data rules, vocabularies, ids, extension hook, routes, search, i18n, views/facade, tests, file ownership |
> | `FEATURE_DEPENDENCIES.md` | dependency graph, interface matrix, sequencing, conflict map, what each decision blocks |
> | `CAMPAIGN_CALENDAR_PLAN.md` · `NARRATIVE_ARCS_PLAN.md` · `BATTLE_LOG_PLAN.md` · `RELATIONSHIP_GRAPH_PLAN.md` | each engineer's plan, reviewed by the TL |
> | `CAMPAIGN_DASHBOARD_PLAN.md` | the TL's plan for «Ahora» (phase 7) |
> | `specs/*.md` | the five functional specs as given |

## 1. Objectives

Add, without a backend, new dependencies or regressions, in Spanish and English, desktop and mobile:

1. **Campaign Calendar** — the narrative calendar as a Chronicle view (month + agenda), current campaign date, and dated
   narrative **commitments** with remaining time computed from narrative time only.
2. **Narrative Arcs** — a section of the campaign's long stories, distinct from quests, with an evolution timeline and links
   both ways.
3. **Battle Log («Combates»)** — battles as records spanning events and sessions, with per-battle sides, outcomes from a named
   perspective and individual fates, linked both ways.
4. **Relationship Graph** — an interactive, accessible graph of the recorded relations inside Characters.
5. **Dashboard «Ahora»** — the campaign's current state at a glance, built from the four above and the existing data
   (phase 7, after integration).

## 2. Scope

**In:** what the five specs list, the data files and validation for them, bilingual UI and content overlays, universal
search, favourites/history for the new kinds, offline copy, tests, documentation.

**Out (this round):** Taller del Cronista forms for the new kinds (arcs, battles, commitments, relation types are edited as
JSON; the Taller keeps them intact and its validation checks them) — proposed as a follow-up; anything the specs exclude
(initiative, HP, dice, VTT, progress percentages, AI-generated states); editing `events.json`/`sessions.json`/`quests.json`/
`locations.json`/`routes.json` by the engineers; any content not approved by the user.

## 3. Team and responsibilities

| Role | Agent | Owns | Branch / worktree |
|---|---|---|---|
| Technical Lead | this session | contracts, F0 foundation, every shared file, reviews, integration, dashboard, QA report | `integration/campaign-features` in the main checkout |
| Campaign Calendar Engineer | `calendar-engineer` | calendar + commitments files (SHARED_ARCHITECTURE §2) | `feature/campaign-calendar`, own worktree |
| Narrative Arcs Engineer | `arcs-engineer` | arcs files | `feature/narrative-arcs`, own worktree |
| Battle Log Engineer | `battlelog-engineer` | battles files | `feature/battle-log`, own worktree |
| Relationship Graph Engineer | `graph-engineer` | graph files + `relations[]` | `feature/relationship-graph`, own worktree |

Every engineer: works only inside its files; follows the contracts; SOLID without over-engineering; reuses existing components;
no new dependencies; desktop + mobile; es-AR + en; never invents narrative data; writes its tests; documents decisions in
`docs/<feature>.md`; reports blockers; asks the TL before touching any contract or shared file.

### Agent Teams and isolation — limitation and the alternative used

- `.claude/settings.json` enables `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`, but this desktop session does **not** expose the
  Agent Teams tools (team creation, shared task list, teammate-to-teammate mailboxes).
- **Available and used instead:** four real, independent, named background agents (the planning in phases 1–3 was done by
  them, in parallel). In phase 4 each runs with **its own git worktree** (`isolation: "worktree"`) on its own branch.
- **Communication is hub-and-spoke:** engineers raise contract questions to the TL (`SendMessage`), the TL decides and relays
  the decision to every affected engineer. This keeps architectural decisions centralised, as required. The shared task
  list is this document's §5 plus the session's task list, kept by the TL.
- Isolation check before work starts: `git worktree list` shows five worktrees on five distinct branches; each engineer's
  diff (`git diff integration/campaign-features...feature/<x> --stat`) may touch only its owned paths — the TL checks it at
  every review and rejects foreign paths.

## 4. Dependencies (summary — details in `FEATURE_DEPENDENCIES.md`)

F0 foundation → **C1 calendar core** (`event.when`, `spanOf`, `dateKey`) → arcs ⇢ battles (soft: `event.arcIds`) · graph
(independent) → all four → dashboard. Soft dependencies use interfaces fixed in the contracts, so the four features are
built in parallel; only C1 is pulled ahead because three consumers need its dates.

## 5. Tasks

### Sequential

| # | Task | Owner | Done when |
|---|---|---|---|
| S0 | User approves this plan and answers the decisions in §7 that block code (D1 partially, D11) | user | explicit approval |
| S1 | Create `integration/campaign-features` from `main` **after session 17 is committed** (it was being added to the working tree while these plans were written: +17 events, +1 quest, +2 NPCs; the analyses above cover sessions 1–16) | TL | branch exists; every candidate list (commitments, arcs, battles, relations) re-checked against session 17 before it goes to the user for approval |
| S2 | **F0 foundation**: `ChronicleModel.use` + `ctx` helpers + exports + vocabularies; `ChronicleViews` registry, facade, generic mode switch, block/action slots, `beats` component; sections `arcs`/`battles` (and `now` hidden until phase 7), kinds `arc`/`battle`/`commitment`, modes `chronicle/calendar` and `characters/graph`, `FAV_KINDS`, `FIND_STATE`, icons, nav keys; empty stubs of every feature file, registered; `sw.js` PRECACHE + VERSION, `validate-data` FILES/`FEATURE_MODULES`, `package.json`, wiring tests | TL | `npm test` + `test:browser` green; base model deep-equal; no visible change except hidden-when-empty tabs |
| S3 | Spawn the four engineers, each in its worktree from S2 | TL | five worktrees, distinct branches |
| S4 | C1 calendar core reviewed and merged into integration; other branches rebase | calendar → TL | merged; three branches rebased |
| S5 | Reviews + merges in order calendar → arcs → battles → graph | TL | §8 gates per merge |
| S6 | Approved content added (commitments, arcs, battles, relation types) | engineers / TL | validator clean |
| S7 | Dashboard «Ahora» | TL | its plan's acceptance table |
| S8 | Integral QA + final report `docs/plans/QA_REPORT.md` | TL | report delivered |
| S9 | Merge to `main` / push | **only on the user's approval** | — |

### Parallel (after S3)

| Calendar | Arcs | Battles | Graph |
|---|---|---|---|
| C1: definition, `dateKey`, `when`, `dayIndex`, `currentDate`, `spanOf` | pure core, validation, search, i18n overlay (date-free) | pure core, validation, enums (date-free) | pure module, ego/expand/filters, layout, perf tests |
| commitments model + validation + search | list section | derived fields (after C1), search, filters | locales, static SVG, legend, list alternative |
| agenda + day panel | detail + timeline | list + detail + sides | interactions, viewport, keyboard |
| month grid (ships after D1) | blocks on other pages | blocks on other pages | routes/context, entry action |
| commitment page + blocks, CSS, browser tests | CSS, browser tests | CSS, browser tests | browser + a11y + perf tests |

## 6. Integration strategy

- One integration branch, never `main`; merges are `--no-ff` per feature so each can be reverted alone.
- Before each merge: the engineer's Phase-5 report (implementation summary, files, decisions, **real** test output, risks,
  limitations, manual test steps, branch/worktree state); the TL reviews the diff (`git diff --stat` limited to owned paths,
  contract conformance, duplication, a11y, tokens, no `Date`/`innerHTML`), runs the suites, and checks the feature in the
  browser pane at 1280 and 375 px.
- After each merge: full `npm test` + `npm run test:browser` on integration; cross-feature checks of what is now connected
  (e.g. battles' "Arcos" block once arcs are in).
- Duplication sweep at the end: one span calculator (calendar), one timeline component, one search matcher, one badge.
- Shared docs (`data-model.md`, `features.md`, `architecture.md`, `design-system.md`, `development.md`, READMEs, `CLAUDE.md`)
  updated by the TL from each `docs/<feature>.md`.
- Nothing is pushed or merged into `main` without the user's approval.

## 7. Decisions needed from the user

Code can start with **D1 partly open** (only the month grid waits) and **all content decisions open** (features are
built on fixtures). D11 must be answered before phase 7.

| # | Decision | Recommendation |
|---|---|---|
| **D1** (answered on 2026-12-23: the real dates; day 40 = 11 Misuthar 867, the recorded texts kept) | The data says "32…40 Horisal 867", canon Horisal has 29 days. Is 40 Horisal 867 = 11 Misuthar 867 (a labelling slip, canon calendar), or does your table use its own calendar? | Answer the question; nothing is corrected silently. If canon: you correct the dates through the Taller; we verify the ten other month lengths against the book before coding them. |
| D2 | Commitments content: `cassandra-limbo` (fulfilled; which "days left" estimate is authoritative), `ashardalon-24h` (pending; does it cover page 666 too?), `kraghammer-leave` (status?) | Approve the first two; the third only with a status. |
| D3 | Weekday of 1 Horisal 867, if known | Otherwise the grid has no weekday headers. |
| D4 | Optional `campaignDayEnd` + `datePrecision` on events (multi-day events, travel durations) | Approve the fields; values only where a log states them. |
| D5 | Arcs: `sorfon-origin`, `mortis-past`, `ereldra-patron` (+ optional child `the-fourteen`); a world arc on Torog? | Approve A, B, C; Torog only if you want it. |
| D6 | Locus as an arc or only the quest? Aristeia stays a quest unless you name its deeds. | Keep both as quests. |
| D7 | May engineers draft arc/battle `summary`/`situation`/`context` texts from session-log wording, marked as drafts for your review? | Yes, as drafts you approve. |
| D8 | Battles: is `s14_08` the start of the clearing battle; three engagements (sniper, duel, clearing) or one hunt; Elías/Eskeliga/Hungar one side or three | Three engagements; the warlocks as one side with notes, Hungar separate. **Decided 2026-12-22:** `s14_08` starts the clearing; **one** pursuit; Elías + Eskeliga one side, Hungar another. |
| D9 | Battle outcomes: "victory" for the party in the clearing; Ereldra's charm not a side change; include `siege-of-dis` (ongoing) and `kraghammer-dragon` (incomplete); unnamed fighters only in notes; rewards (revolver, hat, tome?) | As recommended in the battle plan. **Decided 2026-12-22:** the imp at Ubu's feet and `siege-of-dis` left out; `kraghammer-dragon` kept. |
| D10 | Relation classification table (41 records; R rows), split #38, arrow convention, default graph centre | Review the R rows; default centre = the protagonist with most edges. |
| **D11** (decided in the refinement round: home and first tab, phones Ahora · Crónica · Sesiones · Misiones · Más; `nextStep`/`priority` left out) | «Ahora» becomes the home and first tab; phones: Ahora · Crónica · Sesiones · Más (Misiones moves to Más); optional `partyAt` (sessions), `nextStep`/`priority` (quests) with Taller support | Approve the home; fields optional, can be a follow-up. |
| D12 | Wording: section «Combates», record «Enfrentamiento» | Approve. |
| D13 | Arcs/Combates tabs hidden while their file has no records | Approve (URLs still work). |

## 8. Technical risks

| Risk | Impact | Mitigation |
|---|---|---|
| F0 is a large change to `index.html`/model before any feature | regressions in existing sections | deep-equal model test, existing unit + browser suites, no visible change in F0 |
| The calendar's month lengths beyond Horisal come from memory | wrong dates | D1 + verification against the book before coding; position always from `campaignDay` |
| Over-reading the narrative (battle boundaries, arc membership, relation types) | invented facts | candidates only; user approval; validator guards (`participant-not-in-events`, `protagonistAbsent`, `sameAsQuest`) |
| Nine top tabs on desktop | crowded navigation | arcs/battles secondary and hidden when empty; design check in QA at 1024–1280 px |
| Day 40 holds 49 events across 5 sessions | dense calendar cell | session folding in the day panel |
| Taller unaware of new fields | data loss on save | Taller round-trip tests (graph); new kinds not editable there but validated |
| `npcs.json` compact layout | byte diffs | write through the same serializer rules; byte-identical test |
| Four branches rebasing on C1 | merge churn | C1 kept small and early; features only add files |
| Cost | four agents implementing in parallel + TL integration is a large token spend | approve per phase; the TL can pause or serialize engineers at any point |
| Node not on PATH | agents cannot run tests | the Electron-as-Node route from the project memory is in every brief |

## 9. Acceptance criteria

- Every criterion in the five specs, as mapped in each plan's §11 (dashboard: its §6), verified by a named unit or browser test.
- `node tools/validate-data.js` clean; `npm test` and `npm run test:browser` green on integration after every merge.
- The base model is deep-equal with and without all feature modules; every existing route behaves as before.
- No new runtime dependency, no backend, no device-clock use in features, no new colour outside tokens, no hard-coded text.
- Both languages complete (parity tests); keyboard path and 375 px layout verified for every new view.
- No narrative content in `data/` without the user's approval.

## 10. QA strategy (phase 8)

| Area | How |
|---|---|
| Functional | each spec's criteria; cross-feature flows: event → its arcs/battles/commitments → back; battle → arcs; calendar day → events → battle; graph node → page → back; dashboard links |
| Architecture review | contract conformance per module; single writers respected; no duplicated span/timeline/search logic; namespaces only |
| Data integrity | validator incl. every feature rule; references both ways; es-AR coverage; byte-identical layouts; Taller round trips |
| Regression | full existing unit + browser suites; screenshots of every existing section before/after |
| Responsive | 375, 720, 1024, 1280 px; reading pane beside lists; bottom nav |
| Accessibility | keyboard-only paths, focus order, `aria-*`, live counts, 44 px targets, colour never the only cue, graph list alternative, `prefers-reduced-motion` |
| Performance | model build time with all extensions (budget +20 ms on current data), graph budgets from its plan, no long tasks on pan/zoom, precache size delta |
| Offline | service worker serves every new file; `x-chronicle-offline` note |

Output: `docs/plans/QA_REPORT.md` with results, open issues and recommendations.
