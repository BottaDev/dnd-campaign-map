# Final QA report — refinement round

> Branch `integration/refinement`, code as of `d74b1f2`, on top of `main` @ `b3d0fd6`. Nothing pushed, nothing merged into
> `main`. Date: 2026-12-23. Technical Lead. Plan: [MASTER_REFINEMENT_PLAN.md](MASTER_REFINEMENT_PLAN.md).

## 1. Result

The refined navigation, calendar, battle log, relationship graph, dashboard and arcs work together, and every check passes.
**`data/` is unchanged.** What the audit found missing in the *data* (relations without a kind, no arcs, no deadlines, texts
the logs contradict) is drafted in [CONTENT_PROPOSAL.md](CONTENT_PROPOSAL.md) and waits for the DM.

| Check | Before (`main`) | Now |
|---|---|---|
| Validator | 0 warnings | 0 warnings |
| Unit tests | 294 of 294 | **317 of 317** |
| Browser checks, seven suites | 144 of 145 | **176 of 176** |
| Pages opened one by one (§3) | – | 1,800, no error, no dead link, none wider than its screen |

## 2. High-severity findings of the audit

| # | Finding | State |
|---|---|---|
| A-4 / N-04 | *Help* pushed off screen | **Closed.** Fixed bar with *Más*; measured at 13 widths in both languages |
| N-01, N-02 | Group wrongly together or apart | **Closed.** From shared scenes, or the log's own word (`partyAt`); tested after each of the 11 sessions and on a synthetic session 18 |
| N-05, N-07 | Every quest and every arc on every member | **Closed.** Own, shared and party goals told apart; only the arcs a member leads |
| C-01, C-02 | "40 Horisal 867" | **Closed** by the DM's answer: real dates (day 40 = 11 Misuthar 867). The recorded texts are intact and quoted where they differ |
| C-03 | The current or chosen day out of view | **Closed** |
| C-04 | A log ending on a day without events | **Closed** |
| B-2 | The dragon of Kraghammer missing from pages, listed last | **Closed** for session 8 and the order. **Waits for content** for Kraghammer's own page (C7) |
| B-3 | A past outcome read as the present | **Closed.** The page also links the latest event that names the person; its words wait for content (C4) |
| G-1 | The list left out relations | **Closed.** List and drawing agree at all 41 centres |
| G-2, G-3 | Unreadable once expanded; ties through the central person | **Closed**, with the limit in §5 |
| G-8, G-15 | "Desde…" from evidence; lines without a meaning | **Closed.** Only recorded changes are dated; ties carry their kind in words |
| B-1, G-10–G-12, N-11, A-1 | Data | **Wait for content** |

A-5 (the Taller lost sight of events used by arcs and battles) is closed. G-14 (relations without Spanish pairs) is now a
validator warning.

## 3. What was tested, and how

- **Automatic suites**, on the integrated branch after every merge: calendar, battle log, dashboard, graph.
- **Every page**: 300 addresses (every entry, every graph centre, every section and mode) × 1280, 768 and 375 px × Spanish and
  English, looking for errors, raw text keys, sideways overflow, controls without a name and links to entries that do not exist.
- **Updating from the published version**, with a real service worker: the cache is replaced, favourites survive, ten old
  addresses and an unknown one open what they should, and the site opens offline from its saved copy.
- **First visit**: the welcome on *Ahora* at 1280 and 375 px; `Esc` closes it and leaves the focus on a control.
- **With the drafted content**, on a throw-away copy: 0 validation issues, 1,854 pages without errors, screenshots of the
  dashboard, graph, arc, battle and character pages.
- **By eye**: screenshots of each feature at 1280 and 375 px.

## 4. Found and fixed during QA

- **Character pages wider than the phone's screen** (published too: Ayante, Percy, Elías, Melissa, Torog). A long relation did not
  wrap. Fixed, with a check that opens every entry at 375 px; the check fails when the defect is put back.
- **An ended or strained tie read as current** on a character's page. Fixed.
- **Different wordings for what a log wrote** (calendar, dashboard, graph). Now one.

## 5. Known limits

- With one or two people expanded, 2 of 2,384 lines of the graph still pass behind a third person; with everybody expanded,
  crossings are unavoidable. Both remain readable in the card and the list. *(Measured by the graph engineer.)*
- On phones the graph starts at a readable size, so someone may be partly off the plate until it is moved.
- The map page has no heading of its own; it had none before.
- The months' lengths agree in two online tables; they were not checked against the printed books.

**Not tested:** a real phone, a real screen reader, browsers other than Edge.

## 6. When the content is approved

- 8 unit tests and 13 browser checks state today's data ("no deadlines", "43 unclassified", "7 items in the menu") or run fixtures
  on top of it. They change in the same commit as the data they describe.
- Two of them are limits to look at again: with every draft, *The Hunt for Elías* is 3,653 px long on a phone (limit 3,500; leaving
  out the optional C13 shortens it), and four deadlines push the party's cards below the first screen.
- The rule `fate-no-evidence` is ready on `refine/battle-log` (`1c8e1c7`) and lands with C8a and C8b.

## 7. Releases, each with the DM's authorization

1. **Navigation, the four features and the new home**: this branch as it is. The plan offered the foundation apart; it is one
   branch now, tested as a whole, so publishing it in two steps would mean testing an intermediate version nobody needs.
2. **Approved content.**
