# Narrative arcs — status and resolution plan

> Technical Lead, 2026-12-23. Base: `main` @ `b3d0fd6` (published). Spec: [`specs/refinement/narrative-arcs.md`](specs/refinement/narrative-arcs.md);
> original spec [`specs/narrative-arcs.md`](specs/narrative-arcs.md), plan [`NARRATIVE_ARCS_PLAN.md`](NARRATIVE_ARCS_PLAN.md), notes [`../arcs.md`](../arcs.md).
> Finding prefix: `A-`. **Analysis only: no code or data was changed.**

## 1. Current state

**The feature is implemented, tested, merged and published. It has no content, and it hides itself while it has none.**

`data/arcs.json` is `[]`. An empty file means no tab, no blocks and no dashboard section (decision D13, "tabs hidden while their
file has no records"). The external review saw exactly that. Content was never entered because decisions **D5–D7** (which arcs,
Locus and aristeia as arcs or quests, who drafts the texts) are still open.

| Possible state in the spec | Answer |
|---|---|
| Implemented completely | **Yes**, the code |
| Implemented but without navigation | **In effect, yes**: the navigation exists and is hidden for lack of records |
| Partially implemented / integrated elsewhere / not in the published branch / discarded / never built | No |

## 2. Evidence

| What | Evidence |
|---|---|
| Built and merged | `9546f2b` (model), `3e58556` (branch tip), merge `2c3ddd0`; `feature/narrative-arcs` is an ancestor of `main` |
| Published | On the live site `js/chronicle-arcs.js` and `index.html` are identical to `main` (same hash, line endings aside); `data/arcs.json` is served as `[]` |
| Why there is no tab | `js/chronicle-arcs-view.js`: `has: m => arcsOf(m).length > 0`. `#/arcs` works by URL and shows "Aún no hay arcos narrativos registrados." |
| Tests | `tests/arcs.test.js` 19 checks, `tests/browser/arcs.mjs` 12 of 12, both on fixtures |
| It works with real events | Six candidate arcs over real events, served as fixtures: 0 validation issues; tab, list, page, blocks, search and dashboard section all appear |

## 3. Arcs and quests

The model keeps them apart, and the rule "do not turn every quest into an arc" is enforced:

- An arc references quests (`questIds`) and events (`beats`); it never copies them. Its status is its own.
- One arc can hold several quests, and one quest can belong to several arcs. Verified: `soul-forge` shows two arcs.
- One event can belong to several arcs. Verified: `s17_13` shows two arcs.
- `arcs.sameAsQuest` warns when an arc is just one quest under another name; `questDisjoint` and `oneSession` guard the other edges.

## 4. Requirements

| Requirement | State | Where / note |
|---|---|---|
| List, search, filters by status, kind and character, two orders | Done | section `#/arcs` |
| Individual page, narrative statuses, resolution | Done | `active`, `suspended`, `resolved`, `abandoned` |
| Related events, chronological evolution, roles | Done | shared timeline `ui.beats`, grouped by session |
| Protagonists apart from participants | Done on the arc page | the dashboard mixes them: **A-3** |
| Related quests, places, first and last appearance | Done | |
| Facts apart from hypotheses, no percentages | Done | `certainty`, dashed beats, "Hipótesis" badge |
| Two-way navigation | **Partial** | character, event, quest, place, session, battle → arc work; **arc → battle is missing: A-2** |
| Dashboard | **Partial** | the block exists; needs a limit and protagonists only: **A-3** |
| Direct links, favourites, history, global search | Done | browser suite |
| Mobile | Done | 375 px, no sideways scroll; an 11-beat arc is 3,396 px long |
| Spanish and English | Done for the interface | content has a Spanish overlay ready, empty |
| **Content** | **Missing** | needs the DM: §6 |

## 5. Problems detected

| # | Type | Severity | Problem | Proposed solution |
|---|---|---|---|---|
| **A-1** | data | high | No arc is recorded, so the whole feature is invisible | Approve content (§6) and enter it with its Spanish text |
| **A-2** | functional | medium | An arc's page does not list its battles. A battle lists its arcs, but `js/chronicle-battles-view.js` registers blocks only for character, event, session and place | The battle log adds an `arc` block, derived from shared core events (`battle.arcIds`). The slot already exists in the contract |
| **A-3** | functional | medium | On the dashboard each party card lists arcs where the person merely takes part. With the six candidates every card shows 5 or 6 arcs | Use `roleOf(...) === "protagonist"` on the cards; limit the arcs block and link to the section |
| **A-4** | UX/UI | **high, blocks A-1** | A ninth tab pushes buttons off screen. With 9 tabs *Help* is unreachable at 720, 768, 1180, 1280 and 1366 px. It already happens today with 8 tabs at 720 and 1180 px | Fix the top bar **before** entering arcs (navigation step of the master plan) |
| **A-5** | functional | medium | The Taller re-reads published data without `arcs`, `battles` and `commitments` (`js/chronicle-taller.js`, `fetchPublished`). If the published data changed while it was open, deleting an event used by an arc or a battle is no longer flagged. With the data loaded at start it is flagged (checked with `s15_07`) | Add `Model.extensionFiles()` to that list, as optional files; unit test |
| **A-6** | UX/UI | low | A person's page mixes arcs they lead with arcs they appear in, ordered by date only | Protagonist first; fold the rest beyond three |
| **A-7** | UX/UI | low | The status filter shows even when every arc has the same status, right above a second control also starting with "Todos" | Hide it with a single status, as the kind filter already does |
| **A-8** | data | low | `docs/arcs.md` says the Taller does not check arcs at all; outdated, see A-5 | Correct the note |

## 6. Candidate arcs, for the DM to approve

Checked against all 97 events and the session logs up to session 17. Roles are proposals; `?` marks a link that is itself a hypothesis.

| Arc | Verdict | Beats | Quests it holds |
|---|---|---|---|
| **Sorfon's Origin** (`sorfon-origin`) · individual, Sorfon | **Recommended** | `s1_02` step · `s2_03` conflict · `s12_02` revelation · `s12_06`? revelation (the plate's Cousland, "likely Sorfon's kin") · `s13_02` step · `s16_06` revelation · `s16_07` turning point · `s16_08` step · `s16_16` decision | `temple-sarenrae` |
| **Mortis's Past** (`mortis-past`) · individual, Mortis | **Recommended** | `s2_04` step · `s10_02` revelation (Caval) · `s12_03` revelation (Morgas) · `s13_06` step · `s16_12` revelation · `s16_14` step · `s17_02` step · `s17_03` decision (refuses the deal) | `raven-queen` |
| **Ereldra and Ashardalon** (`ereldra-ashardalon`) · individual, Ereldra | **Recommended** | `s8_04` step · `s12_05` revelation (genocide) · `s13_08` step · `s13_09` revelation · `s13_11` conflict · `s15_08` decision · `s15_09` turning point · `s15_10` step · `s16_02` step · `s17_05` step · `s17_13` turning point (the pact to be free of him) | `ashardalon`, `the-fourteen`, `hells-audience`, `soul-forge` |
| **The Conflict with Torog** (`torog`) · world, no protagonist | **Recommended**; session 17 made it the best supported | `s11_06`? revelation · `s12_04` revelation · `s12_05` decision · `s16_11`? step · `s16_12`? revelation · `s16_13`? decision · `s16_14` step · `s17_03` decision · `s17_11` revelation (named) · `s17_12` revelation · `s17_13` turning point | `corrupted-dragon`, `voice-beneath-temple`, `soul-forge` |
| **The Redemption of Locus** (`locus-redemption`) · individual, Locus | **Optional** | `s11_02` decision · `s11_04` revelation · `s12_01` step · `s12_02` step · `s12_03` revelation · `s14_07` conflict · `s15_06` step · `s16_03` step | `locus`, `strahd` |
| **Ayante's Aristeia** (`ayante-aristeia`) · individual, Ayante | **Not yet** | only `s1_01`, `s1_03`, `s16_17`, `s17_09` | `aristeia` |

Notes:

- **Locus.** The quest `locus` already is the redemption, and 6 of the 8 beats belong to it. The arc adds what Strahd made of him. No event records a redemption achieved, so its status could only be *active*.
- **Aristeia.** Four events in three sessions, three of them the quest's own. They tell what Ayante *wants* the deed to be; none records a deed. Counting `s14_05` or `s15_05` as part of it would be our inference. It stays a quest unless the DM names the deeds.
- **Torog's identity.** The logs write "Torog (?)" up to session 16. `s17_11` names him without the mark while other session 17 texts keep it. The DM should confirm from which event the name is certain.
- **Mortis's age.** Session 2 says about 300 years out of time; session 16 says he has been dying for 800. The arc's text will give no figure unless the DM settles it.
- **The fourteen warlocks** stay the quest `the-fourteen`, held by Ereldra's arc.
- Open items to record, all quoted from events: Sorfon means to go back to his mother (`s16_16`); Sorfon and Ayante were not told about Caval (`s10_02`).
- Summaries and "current situation" would be drafted from log wording and delivered for approval together with the Spanish text (D7). Nothing goes into `data/` before that.

## 7. Dependencies

- **Top bar fix (A-4)** must land before the content.
- **Dashboard** (A-3) and **battle log** (A-2) own their side of the integration.
- **Calendar**: the span and day links already come from it. No new need.
- **DM**: decisions in §10.

## 8. Resolution plan

| Step | Work | Owner | Check |
|---|---|---|---|
| 1 | Top bar with nine sections (master plan, navigation) | TL | buttons on screen at 720, 768, 1024, 1180, 1280, 1366, 1440 px, both languages |
| 2 | A-5: the Taller re-reads the features' files | TL | unit test: deleting a referenced event is flagged after a re-read |
| 3 | A-2 and A-3 | battle log / dashboard | unit and browser tests on fixtures |
| 4 | A-6, A-7, A-8 | TL | unit test of the order; browser check |
| 5 | Draft the approved arcs in English and Spanish, deliver for review | TL | the DM's approval, record by record |
| 6 | Enter them in `data/arcs.json` and `es-AR.json`; update the checks that expect no arcs (`tests/browser/now.mjs`, `smoke.mjs`) | TL | validator with 0 warnings; every suite green |

No second system is built: every change extends what exists.

## 9. Acceptance criteria

- The *Arcos* section is reachable from the navigation on desktop and phone, and no top-bar button is off screen.
- Every beat, protagonist and quest exists and is linked both ways, battles included.
- No arc is a quest under another name (`arcs.sameAsQuest` silent), and hypotheses are marked.
- A party card shows only the arcs that person leads.
- Every text was approved by the DM and exists in both languages.

## 10. Decisions for the user

| # | Decision | Recommendation | Blocks |
|---|---|---|---|
| **A-D1** (was D5) | Which arcs to record | The four marked *Recommended* | step 5 |
| **A-D2** (was D6) | Locus as an arc as well as a quest; aristeia | Locus optional; aristeia stays a quest | step 5 |
| **A-D3** (was D7) | May I draft summaries and situations from the logs for your review | Yes | step 5 |
| **A-D4** | From which event is "the voice" certainly Torog | `s17_11` | certainty marks of the Torog arc |
