# Battle Log «Combates» — implementation plan

> Owner: **Battle Log Engineer** (agent `battlelog-engineer`). Branch: `feature/battle-log`.
> Spec: `docs/plans/specs/battle-log.md`. Contracts: `SHARED_ARCHITECTURE.md` (v1). Status: **proposed — awaiting approval**.
>
> **TL review:** accepted. CR1–CR6 accepted into the contracts (report levels normalised; build helpers on `ctx`; `findIn`
> /`numberQuery` exported + `search.byNumber`; `resolveRef` for registered kinds; facade members; `place.battleIds` includes
> sub-places). CR7 (`battlesOrder` pref) **rejected for now**: the order is visit state, like the Quests status — revisit
> after release. Dates come from the calendar's `spanOf` (no second span calculator). Content waits for D8–D10.

## 1. Analysis

**Combat in the data.** 10 `combat` events and 16 `encounter` events. A `combat` event is one scene, not a whole fight.
Three things tie scenes together: `relatedEventIds` (e.g. `s15_01` → `s14_08`); session `startedHere`/`endedHere` lines that
resume exactly where the last one stopped; session plots — session 15 `completedPlots[0]` names one outright: "The Battle in
the Clearing" ("Closed this session"). Unnamed fighters (the imp at Ubu's feet, Elías's imp, the imps and fiends in Dis) are not
in `npcs.json` and cannot be participants. Relevant ids: `elias`, `eskliga` (sic; name "Eskeliga"), `hungar` (faction `la-toma`),
`fungrim`, `locus`, `aldis` (creature/spirit), `ashardalon`, `haftifaflmorhen`, `zerxus` (alias "The lord of Dis"). No session has
`global` notes: no achievements/allies/enemies are recorded anywhere.

**Reference case — Elías, Eskeliga and Hungar (sessions 14–15).** The evidence supports **one battle in the clearing**, distinct
from the hunt before it:

- **Start — `s14_08` "The Clearing"** (`mountain-clearing`): Elías's shots, the imp's bomb, Aldis bringing Elías down and fading;
  Elías "rises, pistol in hand". Session 14 `endedHere` ("Elías standing before them, pistol in hand") and session 15 `startedHere`
  ("Elías standing before the party with a golden revolver") are the same moment; `s15_01.relatedEventIds = ["s14_08"]`;
  session 14 effects: "Aldis has faded **for this fight**" → the fight was still going when session 14 ended.
- **Core:** `s15_01` (golden revolver; Locus arrives), `s15_02` (Hungar joins), `s15_03` (Eskeliga joins, charms Ereldra),
  `s15_04` (the Barûk-Kazad's light on Hungar), `s15_05` (mirror shield; Fungrim's ambiguous shove; Hold Person pins Elías),
  `s15_06` (the charm breaks; Mortis drained).
- **End — `s15_07`:** Hungar reduced to ash; Eskeliga knocked out and chained.
- **Aftermath:** `s15_08` (the fight over the pistol — its last note is in the battle plot's notes); `s15_11` ("Ten minutes have
  passed"; session 15 `ig.end` "some ten minutes after the fight"); `s15_09` optional (Ashardalon admits "the others were sent to
  hurry her" — motive after the fact).
- **Not part of it:** `s16_01`–`s16_04` (session 16 records them as their own closed plot, "Down from the Clearing").
- **Derived:** sessions 14–15; place `mountain-clearing`; day 40 (40 Horisal 867), exact.

**What the data does NOT establish:** that the DM treats `s14_08` as the start ("this fight" suggests it); that Elías, Eskeliga
and Hungar acted together (Hungar's reason is not recorded; relations only call Elías/Eskeliga "Likely" Ashardalon's warlocks);
whether Fungrim's shove was betrayal (`s15_05`: "the party cannot tell"); that Ereldra changed sides (charmed, yet she hit Hungar
and refused Eskeliga); the word "victory" (only "beaten" and tied up, unconscious and chained, ash); Aldis's fate ("fades,
burning"; can be summoned again each fight) and Locus's during the battle (present in `s16_03`); who saw through the charm.

**Earlier fights in sessions 13–14 are separate engagements** (other place/people/session-log frame): the sniper at the temple
(`s13_11`, `s14_02`); Ayante's duel by the stream (`s14_04`, `s14_05`). The DM could instead want one long "hunt for Elías"
(`s13_11` → `s15_08`); the model supports both (decision D8).

## 2. Data model — `data/battles.json` (optional; 404 = none)

Array, English, `id` first. Whatever events already say is derived, never stored.

| Field | Req | Notes |
|---|---|---|
| `id`, `title`, `status` | ✔ | `status`: `ongoing` · `finished` · `unknown` |
| `summary`, `context` | – | DM-approved text (context = why the fight happened) |
| `sides[]` | – | `{id, label?, neutral?, note?, participants[]}` — `id` local to the battle; `label` defaults to participants' names; `neutral: true` = third party |
| participant | – | `{id: personId, involvement?, joinedAt?, leftAt?, outcome?, evidence?, note?}` — `involvement`: `confirmed` (default) · `indirect` · `unknown`; `outcome`: `survived` · `defeated` · `dead` · `captured` · `escaped` · `unknown` (default); `joinedAt`/`leftAt` = event ids among the battle's moments; `evidence` = any event id |
| `moments[]` | – | `{eventId, role, note?, certainty?}` (shared event reference) — `role`: `start` · `join` · `action` · `turn` · `revelation` · `outcome` + `prelude` · `aftermath` (context outside the fight) |
| `outcomes[]` | – | `{side, result, note?, evidence?}` — `result`: `victory` · `defeat` · `retreat` · `interrupted` · `inconclusive` · `ambiguous`; `side` **required** (every result names its perspective); first entry = main |
| `consequences[]`, `rewards[]` | – | `{text, eventId?}` (rewards + `personIds?`) — documented only |

A side change = the same person on two sides, `leftAt` on the first before `joinedAt` on the second. Sides are per battle —
never a permanent ally/enemy attribute (and never graph edges).

**Derived in `build()`:** `eventIds` (all moments), `coreEventIds` (no prelude/aftermath); from the core events `sessionNos`,
`placeIds`, `when` (via the calendar's `spanOf` — exact / approximate if any day is inferred / unknown); `questIds` (union of
the events'), `arcIds` (via `event.arcIds`), `personIds`, `pcIds`; `first`/`last` chronoIndex; `eventConsequences` (the battle
events' own `consequences[]`, labelled with their source — none yet). Moments always sorted by `chronoIndex`.

**Spanish** — `battles` key in `data/i18n/es-AR.json` (positional arrays used only when lengths match):

```json
"battles": { "battle-in-the-clearing": { "title": "La batalla del claro", "summary": "…", "context": "…",
  "sides": [{ "label": "…", "note": "…", "participants": [{ "note": "…" }] }],
  "moments": [{ "note": "…" }], "outcomes": [{ "note": "…" }],
  "consequences": [{ "text": "…" }], "rewards": [{ "text": "…" }] } }
```

(The session log already uses "La batalla del claro", es-AR.json line 1573.)

## 3. Model API — `ChronicleBattles` (`js/chronicle-battles.js`)

`ChronicleModel.use({ id:"battles", order:30, files:["battles"], build, validate, checkTranslations, search:{kind:"battle", entries:m=>m.battles, byNumber} })`.

- **`build`:** `model.battles`, `model.battleById`; reverse indexes `event.battleIds` (role via `roleIn(battle, eventId)`),
  `person.battleIds`, `session.battleIds` (core sessions), `place.battleIds` (at the place **or inside it**, like `allEventIds`);
  `nameKeys`, `searchText` (title, summary, context, participant and place names, translated result/status labels, session
  labels), `contextText` (event titles, quests, consequences, rewards), `find[]` parts for the section search.
- **Helpers:** enums `STATUS`, `RESULTS`, `INVOLVEMENT`, `PERSONAL_OUTCOMES`, `MOMENT_ROLES`, `CORE_ROLES`; `find(model,q)`,
  `list(model,{query,session,person,result,place,order})`, `filterOptions(model)`, `forPerson`, `forEvent`, `forSession`,
  `forPlace`, `mainOutcome(b)`, `ongoing(model)`, `pendingFates(model)`, `recent(model,n)`. Filters AND; place filter includes
  ancestors; `result:"none"` = no recorded outcome, `"ongoing"` by status; sort by `first` both ways, event-less battles last.
- **Validation (`battles.<code>`)** — errors: `file-shape`, `no-id`, `duplicate-id`, `no-title`, `no-status`, `unknown-status`,
  `unknown-result`, `unknown-involvement`, `unknown-personal-outcome`, `unknown-role`, `unknown-event`, `duplicate-moment`,
  `unknown-person`, `duplicate-side-id`, `outcome-no-perspective`, `unknown-side`, `duplicate-perspective`, `participant-two-sides`
  (two sides without a recorded change), `change-not-moment`, `change-order`, `ongoing-with-outcome`. Warnings: `no-moments`
  (incomplete battle — allowed), `side-empty`, `outcome-no-evidence`, `evidence-before-battle`, `participant-not-in-events`
  (a `confirmed` participant in none of the battle's events — the guard against invented participants), `unknown-field` (e.g.
  `hp`, `initiative` — keeps the scope tight). `checkTranslations`: unknown ids, length mismatches (English shown).

## 4. UI — `js/chronicle-battles-view.js`, `css/battles.css`, `locales/battles.<code>.js`

- **Routes:** `#/battles`, `#/<section>/battle/<id>` (reading pane).
- **List:** the `.cc-toolbar` search field (`findVm("battles")`, count + reason via `why`); a "Filtros" disclosure with four
  selects (session, character, result, place) and the Sessions-style asc/desc toggle (visit-only). Cards: title (marked while
  searching); status/result badge **with its perspective**, existing tones only (victory → `tone-done`, defeat → `tone-failed`,
  retreat/interrupted → `tone-pending`, inconclusive/ambiguous/none → `tone-other`, ongoing → `tone-active`) + `statusIcon`;
  meta "Día 40 · Sesiones 14–15 · place"; party seals involved.
- **Detail:** kicker "Combate" (combat event icon), title, badge "Victoria — desde el grupo"; summary; facts row (date linked
  to the calendar when present, session links, place chips); **Contexto**; **Bandos** — one `<section aria-labelledby>` per side,
  person chips whose second line is involvement · personal outcome · "se sumó en…"/"se retiró en…", neutral sides marked; stacked
  on phones, CSS auto-fit grid from 720 px; **Desarrollo** — `<ol>` of event rows (`evRow`) with role label + note, prelude and
  aftermath in folded `<details>`; **Resultado**, **Consecuencias** (stored first, then "Según los acontecimientos"),
  **Recompensas**, **Misiones** (`questRow`), **Arcos**.
- **Blocks** (`null` when empty): character "Combates" (outcome for that person, their side, the battle's result); event
  "Parte de: X — Inicio"; session; place (including sub-places).
- **Empty/unknown:** "Todavía no hay combates registrados", "Resultado no registrado", "Fecha desconocida", "Sin lugar
  registrado"; an unknown personal outcome is omitted on cards, "Desconocido" on the detail page.
- A11y: list semantics, aria-labels combining title/status/result, icons `aria-hidden` next to text, live counts via `say`.
- **Facade requests:** `evRow`, `questRow`, `dayText`, `metaLine`, `why(hit,words,own)`, `options(list,anyLabel)`,
  `isOpen`/`curOf`, `cmp`, `openSearch(q)`, `findVm`/`setFind` with key `battles`.

## 5. Candidate initial content (DM approval required — D8–D10)

| Proposed id | Events (role) | Sess. | Place | Participants (evidence) | Outcome (only if recorded) |
|---|---|---|---|---|---|
| `imp-at-ubus-feet` | `s10_04` | 10 | main-avenue | 4 PCs; `la-toma` unknown (the imp named it; s13 notes doubt it); Ubu present but oblivious (left out) | Party: imp killed (`s10_04`; s10 plot C note) — "victory" to confirm |
| `sniper-at-the-temple` | `s13_10` prelude, `s13_11` start, `s14_01` pause, `s14_02` action | 13–14 | temple-of-sarenrae | PCs; Fungrim (staged beating); Elías (`s13_11` names the shooter); Ayante leaves at `s14_02` | none recorded — shows an incomplete battle |
| `duel-by-the-stream` | `s14_04` prelude, `s14_05`, `s14_06` aftermath | 14 | vasselheim-mountain | Ayante vs Elías | Ayante "breaks away, bleeding" → retreat (Ayante's side), `escaped` — to confirm |
| `battle-in-the-clearing` | see §1 | 14–15 | mountain-clearing | Party: 4 PCs (survived; "badly hurt"), Locus (joined `s15_01`), Fungrim (joined `s15_01`; note on the shove), Aldis (left `s14_08`); Elías (captured, `s15_11`); Eskeliga (joined `s15_03`; captured, `s15_07`); Hungar (joined `s15_02`; dead, `s15_07`) + `la-toma` unknown; Ashardalon neutral/indirect (`s15_08`, `s15_09`) | Party: "victory" to confirm. Rewards: golden revolver → Ereldra (`s15_08`); hat (`s15_11`) |
| `siege-of-dis` | `s13_07`, `s13_08`, `s15_09` | 13, 15 | dis | Ashardalon confirmed; Zerxus unknown (named lord of Dis only in `s16_08`); Ereldra neutral observer, wounded | **ongoing** (`s15_09`: machines stopped) |
| `kraghammer-dragon` | `s8_01` aftermath only | — | kraghammer | Haftifaflmorhen; Cassandra dead; Fungrim (`s13_03`). Whether the party fought is not recorded | dragon "driven off" (s8 `startedHere`); sessions 3–7 unlogged |

All 10 combat events are covered. Rejected as battles: `s16_03` (Agro's kick), `s16_13` (the grey hands), `s11_02` (Locus seized
and paid for) — none is recorded as a fight.

## 6. Incremental steps

0. TL foundation. 1. Pure module: enums, normalisation, validation, unit tests on small fixture campaigns. 2. Derived fields +
reverse indexes; arcs/calendar used only when present. 3. Universal search entries, section `find`, filters, order.
4. UI locales, es-AR overlay, `checkTranslations`. 5. View: list, toolbar, filters, empty states. 6. Detail. 7. The four blocks.
8. CSS (mobile-first) + a11y pass. 9. Browser tests on fixtures. 10. DM review → `data/battles.json` + es-AR → `npm test`.
11. `docs/battles.md` for the TL.

## 7. Files

**Create:** `js/chronicle-battles.js`, `js/chronicle-battles-view.js`, `locales/battles.en.js`, `locales/battles.es-AR.js`,
`css/battles.css`, `tests/battles.test.js`, `tests/browser/battles.mjs`, `docs/battles.md`, `data/battles.json` (after approval).
**Modify:** `data/i18n/es-AR.json` (`battles` key only). **Requests to the TL:** `index.html` (registry, slots, facade,
`FIND_STATE.battles`, `FAV_KINDS.battle`), `js/chronicle-model.js` (CR2–CR4), `sw.js`, `tools/validate-data.js`, `package.json`,
`nav.battles`/`kinds.battle`.

## 8. Tests

**Unit:** normalisation + defaults; every validation code positive and negative; side change valid / wrong order / two sides
without change; missing or unknown perspective; ongoing with outcome; battle with no moments; moments sorted whatever the file
order; duplicate moments; `participant-not-in-events`; derived sessions/places/`when` (exact, approximate, unknown); multi-session
battle; reverse indexes incl. a parent place; `arcIds` with and without the arcs extension; es-AR overlay/fallback/positional
mismatch/unknown id; universal search (name scores 0, participant 4, session number 4 via `byNumber`); section find reason;
filters AND; order both ways; missing file → `[]` and base model identical with/without the module; locale parity; no
`innerHTML`/`dangerouslySetInnerHTML`; real data validates once approved.

**Browser (Edge, desktop + 375 px, fixture via `page.route`):** list, search ("Hungar", "claro"), each filter, order toggle;
detail + links to events, characters, places; blocks on Ereldra's page, `s15_04`, session 15, `mountain-clearing`,
`vasselheim-mountain`; Ctrl+K; favourite + history; keyboard-only path; language switch keeps the route; `battles.json` 404 →
empty state, no console errors, no regressions.

## 9. Interfaces offered / needed

**Offered (dashboard):** `ongoing(model)`, `pendingFates(model)` (captured/escaped outcomes with battle, evidence, session — whether
still pending is unknown, so worded "documented in session N"), `recent(model,n)`, `mainOutcome(b)`.
**Needed:** calendar `event.when`, `spanOf`, `dateKey` (optional); arcs `event.arcIds`, `model.arcById`, arc `searchRow`.
**For the graph:** battle sides never become permanent relation edges.

## 10. Risks, questions, contract change requests

- **Risks:** over-reading boundaries/result labels (mitigated by DM approval + `participant-not-in-events`); stored consequences
  overlapping session `effects` (keep short or empty until events get `consequences`); the Taller cannot edit battles but its
  draft validation reports battles pointing at deleted events; in Spanish the event type "Combate" vs a "Combate" record could be
  confused (labels: type "Combate", section "Combates", record kicker "Enfrentamiento" — TL decision, see master plan).
- **Questions (→ D8–D10):** is `s14_08` the start; three engagements or one hunt (s13–15); Elías/Eskeliga/Hungar one side or
  three; may the clearing be "victory" from the party's side; Fungrim's side + note, Ereldra's charm (recommended: not a side
  change); add `siege-of-dis` (ongoing) and `kraghammer-dragon` (incomplete)?; unnamed fighters only in side notes (recommended)
  or free-text participants; Aldis's outcome; which rewards count (revolver, hat, Eskeliga's tome — lent, she can call it back);
  show the section when there are no battles?
- **CR1** normalise report levels; **CR2** build helpers on `ctx` (`variants`, `vocab`, `part`, `textsOf`, `within`, `dayRange`,
  `dateLabel`); **CR3** export `findIn`/`numberQuery`, `search.byNumber`; **CR4** `resolveRef` for registered kinds; **CR5** facade;
  **CR6** `place.battleIds` includes sub-places; **CR7** `battlesOrder` pref (rejected for now).

## 11. Acceptance

| Spec criterion | Covered by |
|---|---|
| Several events and sessions per battle | `moments[]`, derived `sessionNos`; the clearing spans 14–15 (unit + browser) |
| Participants linked to entities | `unknown-person` error; chips; `person.battleIds` |
| Overall and individual results | `outcomes[]` with required perspective; personal outcome + evidence; badges |
| Character → battles and back | character block + detail chips (browser) |
| Filters and search | `list`/`find` unit tests; universal hook; browser |
| No invented narrative | approval first; evidence fields; `participant-not-in-events`; nothing inferred |
| Incomplete battles consistent | `no-moments` only a warning; status unknown/ongoing; unknown states |
| No regressions | base model unchanged with/without the module; `npm test` + `test:browser` green |
