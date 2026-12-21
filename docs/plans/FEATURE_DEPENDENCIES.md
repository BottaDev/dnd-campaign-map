# Feature dependencies

> Status: **proposed — awaiting approval** (Technical Lead). Contracts: `SHARED_ARCHITECTURE.md` v1.

## 1. Dependency graph

```
                    ┌─────────────────────────────┐
                    │ F0  Foundation (TL)          │  ChronicleModel.use · vocabularies · exports
                    │     main → integration/…     │  ChronicleViews · facade · slots · routes/kinds/modes
                    └──────────────┬──────────────┘  stubs · sw/validator/package/test wiring
                                   │ hard (everyone)
                 ┌─────────────────▼───────────────┐
                 │ C1  Calendar core (calendar eng.)│  event.when · spanOf · dateKey · labelFor · currentDate
                 └───┬─────────────┬───────────────┘
            soft     │             │ soft                     (graph: optional, event dates in its edge panel)
          ┌──────────▼───┐   ┌─────▼──────────┐   ┌──────────────────────┐
          │ Arcs         │──►│ Battles        │   │ Relationship graph    │
          │              │soft│ arcIds via    │   │ (independent of the   │
          └──────┬───────┘   │ event.arcIds   │   │  other three)          │
                 │           └──────┬─────────┘   └──────────┬───────────┘
                 │   Calendar (rest: commitments, month grid, agenda)       │
                 └──────────┬───────┴──────────┬─────────────┘
                            ▼ hard (all four integrated)
                   ┌────────────────────────────────┐
                   │ Dashboard «Ahora» (TL, phase 7) │
                   └────────────────────────────────┘
```

- **Hard**: cannot start without it. **Soft**: consumes an interface when present, works (empty/omitted) when absent; the
  interface is fixed in the contracts, so work proceeds in parallel against it.

## 2. Interface matrix (who consumes what)

| Provider → consumer | Interface | Kind | Needed by step |
|---|---|---|---|
| F0 → all | `use()`, `ctx` helpers, `findIn`, `CERTAINTY`, `DATE_PRECISION`, `ChronicleViews`, `ui` facade, routes/kinds/modes, stubs | hard | first line of code |
| Calendar C1 → arcs | `event.when`, `spanOf`, `dateKey`/`viewHref("chronicle","calendar",key)` | soft | arcs step 5 (detail: first/last appearance) |
| Calendar C1 → battles | `spanOf` (battle `when`), `dateKey` link | soft | battles step 2 (derived fields) |
| Calendar C1 → graph | `event.when` (dates in edge panel) | optional | graph step 6 |
| Arcs → battles | `event.arcIds`, `model.arcById`, arcs' `searchRow` (`entityRow("arc")`) | soft | battles step 6 (detail "Arcos") |
| Calendar → dashboard | `currentDate`, `openCommitments`, `commitmentState().remaining` | soft | phase 7 |
| Arcs → dashboard | `activeArcs`, `arc.lastUpdate`, `recentBeats`, `openItems` | soft | phase 7 |
| Battles → dashboard | `ongoing`, `pendingFates`, `recent`, `mainOutcome` | soft | phase 7 |
| Graph → dashboard / arcs | `stats`, `relationsOf`, `edgesAmong` | optional | phase 7 / later |
| Battles → graph | *nothing*: battle sides never become relation edges (explicit rule) | — | — |

## 3. Sequencing

| Order | Work | Who | Parallel with | Gate to next |
|---|---|---|---|---|
| 0 | F0 foundation on `integration/campaign-features` (from `main` @ `35c4ef3`) | TL | — | `npm test` + `test:browser` green; stubs load; base model deep-equal |
| 1 | C1 calendar core (steps 1–2 of its plan) | calendar | arcs/battles/graph start their pure-core steps that need no dates (arcs 1–3, battles 1, graph 2–5) | TL review + merge of C1 into integration; others rebase |
| 2 | The four features, rest of their plans | 4 engineers | each other | each branch green; review §Phase 5 report |
| 3 | Merge: calendar → arcs → battles → graph | TL | — | full suite + browser check after each merge |
| 4 | Content after approval (commitments, arcs, battles, relation types) | each engineer on its branch, or TL on integration if the branch already merged | — | validator clean, byte-identical layouts |
| 5 | Dashboard | TL | — | phase 8 QA |

Why this merge order: calendar has no dependencies and provides dates; arcs depend softly on calendar; battles on both;
the graph depends on nothing but touches the Characters section (merged last so the Characters wiring is reviewed once
the other sections are in).

## 4. Shared files and conflict risk

| File | Touched by | Risk | Mitigation |
|---|---|---|---|
| `index.html` | TL only (F0, integration) | high if shared | every slot/registration created in F0; features never edit it |
| `js/chronicle-model.js` | TL only | high if shared | `use()` hook; requests go to TL |
| `locales/en.js`, `es-AR.js` | TL only | medium | all `nav.*`/`kinds.*` keys in F0; features have their own locale files |
| `sw.js`, `tools/validate-data.js`, `package.json`, wiring tests | TL only | medium | all four features listed up front in F0 |
| `data/i18n/es-AR.json` | calendar, arcs, battles (own top-level key each) | low | separate keys; TL resolves the (textual) merge |
| `data/npcs.json`, `characters.json` | graph only (`relations[]`) | low | byte-identical layout test; Taller round-trip test |
| `data/{commitments,arcs,battles}.json` | one owner each | none | new files |
| `docs/*.md`, READMEs, `CLAUDE.md` | TL only (integration) | low | engineers write `docs/<feature>.md` |

## 5. Blocking decisions (from the user) per feature

| Decision | Blocks | Does not block |
|---|---|---|
| D1 Horisal / calendar definition | calendar month grid (step 7) shipping | everything else (agenda, `when`, `dateKey`, commitments) |
| D2 commitments content | `data/commitments.json` | the feature (fixtures) |
| D4 `campaignDayEnd`/`datePrecision` on events | real multi-day events | the feature (fixtures + session spans) |
| D5–D7 arcs content and drafting | `data/arcs.json` | the feature |
| D8–D9 battles content | `data/battles.json` | the feature |
| D10 relation classification | writing `type/role/certainty` | the graph (all `unknown` until then) |
| D11 «Ahora» as home + optional fields | phase 7 home switch / `partyAt`, `nextStep`, `priority` | the derived dashboard |
