# QA report — campaign features (phase 8)

> Branch `integration/campaign-features` @ `5f97060` (plus the shared-docs update, see §9), on top of `main` @ `4049d33`
> (session 17). Nothing pushed; nothing merged into `main`. Date: 2026-12-21. Technical Lead.

## 1. Summary

The five features are built, integrated in dependency order and verified together: the **campaign calendar** (with
commitments), **narrative arcs**, the **battle log**, the **relationship graph** and the dashboard **«Ahora» / "Now"**.
Every unit test passes (294/294), every feature's browser suite passes, the base app's suites pass except one check that
already fails on `main`. The campaign data is untouched: the three new data files are empty (`[]`) until the DM's content
decisions (D1–D13), so on the real site today the visible changes are the calendar mode, the graph mode, the «Ahora» tab
and their blocks; Arcs and Battle Log tabs appear as soon as their files have records.

| Area | Result |
|---|---|
| Validator (`tools/validate-data.js`) | OK — 0 warnings |
| Unit tests (`node --test tests/*.test.js`) | **294 pass, 0 fail** |
| Browser · smoke | **76/77** — the failing check fails on `main` too (§6.1) |
| Browser · Taller | **18/18** |
| Browser · calendar / arcs / battles / graph / now | **10/10 · 12/12 · 12/12 · 10/10 · 6/6** |
| Data diff vs `main` | only `data/{commitments,arcs,battles}.json` added, each `[]` |

## 2. How it was built (phases 4–7)

| Commit | What |
|---|---|
| `08bb83e` | F0 foundation: `ChronicleModel.use`, `ChronicleViews`, the `ui` facade, routes/modes/kinds, stubs, precache, validator wiring |
| `cc00630` | Contract v1.2: reverse-index properties are ordinary properties (`EXTENSION_PROPS`, `baseView`) |
| `4af79a7` | Precache budget sized for the features (≤ 600 KB a file, ≤ 2.5 MB total) |
| `b46a921` | Favourites/history accept arcs, battles, commitments (found by the arcs engineer) |
| `ac1c545` | Feature CSS may use `@media` / `@supports` |
| `c881e0c` | Contract v1.3: features reach each other only through `ChronicleModel.peer(id)` |
| `e5a56e1` · `2c3ddd0` · `f080780` · `3162bfc` | Merges: calendar → arcs → battles → graph (arcs/battles switched to `peer()` during integration; battles' browser suite now uses the real calendar instead of a stand-in) |
| `6090dcc` | Contract v1.4: no texture tokens in feature CSS (their `url()`s 404 from `css/`) |
| `91cb2d8` | The dashboard «Ahora» (phase 7) |
| `5f97060` | De-duplication: `ui.sectionHead`, `ui.why(…, labelOf)` shared by arcs, battles, now |

Each engineer worked in its own git worktree and branch (`feature/campaign-calendar`, `feature/narrative-arcs`,
`feature/battle-log`, `feature/relationship-graph`), touched only its own files, and sent contract change requests to the
TL instead of editing shared files: 9 requests, all resolved (5 accepted as TL commits above, 1 rejected — non-enumerable
properties —, 3 folded into integration).

## 3. Functional QA

| Feature | Verified (browser, desktop 1280 + phone 375) |
|---|---|
| Calendar | mode switch on the Chronicle, deep links `#/chronicle/calendar/d0039`, `/m0867-01`, invalid key; agenda (default) and month grid; keyboard grid; Back to the selected day; filters; language; commitment page, star, Saved, history, blocks, Ctrl+K; empty/404 file |
| Arcs | tab only with records; status/scope/character filters and orders; section search (accents, reasons, session number); arc page (timeline, open items, span from the real calendar); star/Saved/history; blocks on character/quest/session/place; Ctrl+K; keyboard; language; phone |
| Battle log | tab only with records; search + filters (AND) + order; battle page (sides with side changes, development, outcome with perspective, consequences); real-calendar date and link, and the recorded days without it; blocks; Ctrl+K; star/history; keyboard; phone |
| Graph | List ↔ Graph switch; deep link by person; arrows/dashed suspected edges (fixtures); card, expand/collapse, edge panel; filters; Back restoring centre, expansion, zoom, selection, filters; keyboard; wheel/drag/fit; search lighting; language; phone bottom sheet |
| «Ahora» | the tab; the latest session's own closing line and effects; party "last seen" (never "is at"); quests by latest update, "priority not recorded"; quick links only to what exists; links open beside the dashboard, Back; arcs and battles blocks appear with fixture records; language; phone fits (a real overflow of the party cards was found and fixed) |

**Interactions between the five** (the brief's focus): dates in arcs, battles and the graph's edge panel come only from the
calendar (`peer("calendar")`), and each degrades when it is absent (unit-tested both ways); battles list their arcs through
the arcs' rows; the dashboard reads calendar, arcs and battles only through `peer()` — tested with stub apis, with the
real modules, and with no feature loaded. Battle sides never become relation edges (graph rule).

## 4. Architecture review

- One registry (`ChronicleModel.use`) for build / validate / translations / search / entity kinds; one view registry
  (`ChronicleViews`); one facade (`ui`). No feature edits `build()`, `index.html` or the main locales.
- Single source of truth: features derive everything at read time; nothing copied into data. The base model is
  deep-equal with or without the features (`tests/extensions.test.js` #1, through `baseView`).
- No new dependency; no backend; no `Date`, `innerHTML`, `fetch` or storage in feature code (enforced by a test).
- Duplications removed at integration: two ways to find the calendar (global / `require.cache`) → `peer()`; three copies of
  the section heading and two of the search reason line → the facade.
- Remaining by design: each view keeps tiny local helpers (e.g. a sessions-range label) — not worth a shared API.

## 5. Data integrity

- `data/*.json` unchanged except the three new empty files; validator 0 warnings; every feature's validation codes are
  tested positive and negative; translation checks for each feature's Spanish overlay.
- The Taller keeps the graph's optional relation fields through edit/translate/move/add/remove/rename/export
  (`tests/graph.test.js`); `tools/apply-draft.js` reads the extension files when present.
- The calendar flags, but does not "fix", the logs' "32–40 Horisal 867" against canon Horisal (29 days):
  `ChronicleCalendar.dateMismatches` lists them; `calendar.igDateMismatch` activates only once D1 confirms the definition.

## 6. Regression, responsive, accessibility, performance

1. **Regression** — all base suites as on `main`. Smoke's `find · 320px` (the Sessions hint, 195 px, in a 174 px field)
   **fails on a clean `main` too**: pre-existing, not addressed here. Two smoke counts were updated for the new «Ahora»
   entry (More sheet, help's section list).
2. **Responsive** — every feature suite runs at 1280 and 375 px: no sideways scroll, entries full screen on phones, the
   mode kept beside an open entry at ≥ 1024 px, 44 px touch targets where the suites measure them.
3. **Accessibility** (probe over `#/now`, an event from it, both calendar views, the graph with and without a centre, a
   character and session 17, at 1280 and 375 px): no unnamed control, no duplicate id, no unlabelled SVG; the graph has a
   text alternative (`aria-describedby` list); keyboard paths tested per feature. Pre-existing, not from this work: the
   Chronicle has no visible `h1` on phones (also on `#/chronicle`), and the session page's «Misión ›» badges are < 24 px
   tall on phones.
4. **Performance** (Node, median of 15, real data, es-AR): model build 23.7 ms base vs 23.6 ms with all five features
   (empty data files); `searchAll` 0.5 ms; `nowOf` < 1 ms (cached per model); graph build + layout for 300 people / 600
   relations under 10 ms (its unit test). Precache 1.74 MB of the 2.5 MB budget; the five features add ~254 KB of JS/CSS.

## 7. Pending — decisions only the DM can take

| | Blocks | Until then |
|---|---|---|
| D1 calendar definition (logs' 32–40 Horisal vs. canon 29 days) | month view as default; computed dates; `igDateMismatch` | agenda default, month view marked provisional |
| D2 / D4 commitments content; event date precision fields | `data/commitments.json` | empty, no block shown |
| D5–D7 arcs content (and drafting of texts) | `data/arcs.json` | empty, no Arcs tab |
| ~~D8 / D9 battles content~~ — **decided 2026-12-22**: `hunt-for-elias`, `kraghammer-dragon` | — | the Battle Log tab shows |
| D10 relation types (43 records now; new candidates from session 17: Melissa → Ayante romance, the blink dog service, Torog → Ereldra pact) | typed edges, arrows | every edge drawn plain |
| D11 «Ahora» as home page and first tab | the home switch, tour/onboarding update | a normal tab (More on phones) |
| D3, D12, D13 | weekday headers; wording; hidden empty tabs | as proposed in the master plan |

## 8. Risks and recommendations

- **Calendar month lengths**: only Horisal = 29 days is verified; the other ten months were entered from memory (the
  wikis refused automated fetches). Verify them before confirming D1 — they only affect the month view.
- **Fixture ids**: the feature browser suites point at real event ids (e.g. `s14_08`, `s16_07`); renumbering events
  means updating those fixtures.
- **Pending fates** (battles) say "documented in session N", never "still captured" — keep that wording when content lands.
- Recommended next: answer D1–D13 (content can then be entered with the Taller or by the engineers' candidate lists);
  fix the pre-existing 320 px hint; decide D11; then review and merge `integration/campaign-features` into `main`.

## 9. Housekeeping

- Shared documentation (`docs/features.md`, `data-model.md`, `architecture.md`, `development.md`, `CLAUDE.md`, READMEs)
  updated from the engineers' notes — see the commit after `5f97060`.
- The four engineer worktrees under `.claude/worktrees/` and their `feature/*` branches are fully merged and can be
  removed (`git worktree remove`, `git branch -d`) once you no longer need them.
- `test-results/qa-a11y.mjs` (git-ignored) is the throw-away accessibility probe used for §6.3.
