# Battle Log «Combates» — refinement plan

> Owner: `battlelog-engineer`. Spec: `specs/refinement/battle-log.md`. Status: **proposed — nothing implemented, awaiting approval**.
> Audited on `main` @ `b3d0fd6`, with the real data, in headless Edge at 1280 × 820 and 375 × 812.
> D8/D9 stay as decided. Their *content* is audited against the events; only new evidence is reported.

## 1. Verdict

- **Solid:** the model (any number of sides, joins, leaves, side changes, perspectives, evidence), validation, search, filters, links. The boundaries of `hunt-for-elias` hold. No battle is missing, and sessions 16–17 record none.
- **Wrong, data:** the record says Elías is held "to be handed over to the law". Session 15's log says "Elías's fate is not settled".
- **Wrong, behaviour:** *The Dragon at Kraghammer* is missing from Kraghammer's page, from session 8 and from both filters. It is always listed last, although it came before the hunt. The dashboard shows its dragon with no source.
- **Confusing:** an outcome reads as a present state. Cassandra's page says "Murió" with nothing about her return (`s13_04`). A recorded withdrawal reads "Destino desconocido".
- **Missing:** the compact summary, battles on quest pages, and a "last documented situation". The hunt is 7.4 phone screens long.

## 2. The spec's concerns, checked

The spec lists requirements rather than observed faults. These are the faults it implies.

| Claim | Result | Evidence |
|---|---|---|
| The general result is slow to find | **Not reproduced** | The verdict badge is 130 px (1280) and 142 px (375) below the top of the article, on the first screen |
| Individual results are hard to read | **Confirmed** | At 375 px, Elías's outcome is 1,475 px down and Hungar's 1,830 px, 2.1 and 2.6 screens. All use the same muted 13 px line |
| Too much vertical scrolling | **Confirmed** | 4,610 px in a 708 px pane (6.5 screens) at 1280; 5,103 px in 692 px (7.4) at 375 in Spanish, 4,979 px in English |
| Battles reduced to two teams | **No** | Three sides on the real page; a four-side fixture renders correctly |
| Outcome confused with current state | **Confirmed** | §4 B-3 |
| A capture read as still in force | **Partly** | The dashboard says "registrado en la sesión 15", never "still". It ignores what session 16 records |
| Undated battles treated as dated | **Partly** | Shown as "Fecha desconocida", never as day 32. But their position is wrong and unexplained (B-2) |
| Terminology drift between languages | **Confirmed** | §4 B-12 |
| Moment types hard to tell apart | **Confirmed** | 8 of the 15 core moments say "Acción"; icon and colour show the event's type, not its role in the battle |

## 3. Requirement coverage

| Requirement | State | Where / gap |
|---|---|---|
| Original spec: list, detail, participants, results, search | done | `js/chronicle-battles.js`, `js/chronicle-battles-view.js`; the TL's browser run passes 12/12 |
| R1 compact summary; separate counts | **missing** | Only a byline and one badge |
| R1 nothing inferred | done | An omitted outcome is `unknown` |
| R2 third parties, neutrals | partial | Modelled; `neutral: true` is labelled "Tercero / Third party", which is a different thing |
| R2 late joiners | done | "se sumó en «…»" |
| R2 withdrawals, side changes | partial | Modelled; shown as "Destino desconocido" (B-4) |
| R2 temporary allies | partial | Fungrim, Locus and Aldis are listed among the party with no distinction |
| R3 grouped by session, links kept | done | `ui.beats`; all 19 moments link to their event |
| R3 role distinction, folding, before/after | partial | B-6, B-7 |
| R4 result / consequences / rewards | done | Separate parts, each with its evidence |
| R4 what followed | **missing** | B-3 |
| R5 search, person, result, order control, empty states | done | Checked in the browser |
| R5 place, session, undated order | **partial** | B-2 |
| R7 events, people, search, favourites, history | done | §4.3 |
| R7 quests, arcs, calendar, undated place/session | **partial** | B-2, B-5, §4.3 |
| R8 keyboard, touch, responsive | done | No horizontal overflow; chips, moments and disclosures ≥ 44 px. Session headings are 32 px and inline links shorter |

## 4. Findings

### 4.1 Confirmed defects

**B-1 · data · high — Elías's fate is stated as settled.** `consequences[0]` ("Elías is held, to be handed over to the law"), his note ("kept for the law") and the `s15_11` moment note ("Elías is kept for the law") all say so. In `s15_11` that is Sorfon's position. Session 15's plot A says "What to do with the prisoners is still open" and "Elías's fate is not settled"; session 16 opens with "everyone arguing over the prisoners". In `s15_10` Ereldra also offers Ashardalon Elías's heart, and "it is left unclear which stands". → Correct the three texts in both languages (§6).

**B-2 · functional · high — an undated battle cannot be reached and is misplaced.** `kraghammer-dragon` has one moment, the aftermath `s8_01`, and context moments neither date nor place a battle. Hence:
- `places/place/kraghammer` and `sessions/session/8` show no battle; neither value appears in the filters; searching `8` finds nothing.
- The page of a battle titled "…de Kraghammer" says "Sin lugar registrado".
- `byFirst` puts it last in **both** orders, so "Más antiguos primero" shows day 40 before a fight that ended by day 32.
- Its quest is not listed (`s8_01` is linked to `cassandra`).

It does not appear in the calendar, which is correct. → §5.2.

**B-3 · UX/UI · high — a battle outcome reads as the person's present state.**
- Character block: "Cassandra de Rolo … Murió". She breathes again in `s13_04` and is "asleep, and well" in `s16_04`.
- Battle page: Aldis reads "Destino desconocido"; he steps out of Sorfon's plate in `s17_17`.
- Dashboard: "Elías — capturado · registrado en la sesión 15", although `s16_04` documents him later.

→ State the moment ("Al terminar el combate"), and add the last documented situation (§5.3).

**B-4 · UX/UI · medium — withdrawals and side changes read as unknown fates.** Aldis: "Destino desconocido · se sumó en «El claro» · se retiró en «El claro»". In a fixture, a person who changes sides is "Destino desconocido" on the first and "Capturado" on the second, with no word that they changed. → §5.1.

**B-5 · functional · medium — quests do not link back.** The battle lists its four quests; none of their pages has a battle block (checked on `the-fourteen`, `cassandra`, `corrupted-dragon`). Arc pages have none either. → `quest` and `arc` blocks.

**B-6 · functional · low — disclosures stay open from one battle to the next.** Open "4 momentos antes o después", then choose the other battle: its disclosure is already open. The `article` has no React key (`js/chronicle-battles-view.js:178`). This matters more once sessions fold. → Key it by battle id.

**B-7 · UX/UI · medium — "before" and "after" share one disclosure.** The prelude `s13_10` and the aftermath `s15_08`, `s15_09`, `s15_11` are folded together at the end, so the prelude comes after the outcome. → Two disclosures, in story order.

**B-8 · data · medium — fates without evidence.** In `kraghammer-dragon`, neither Haftifaflmorhen (`escaped`) nor Cassandra (`dead`) names an event, and no validation rule notices. `pendingFates` falls back to the last *core* event; there is none, so the dashboard row has no session. → Add `evidence: "s8_01"`, a warning, and a fallback to any moment.

**B-9 · data · low — small contradictions in `hunt-for-elias`.**
- Locus "joins" at `s15_01`, but he already takes part in the core moment `s14_07`, following the blood.
- The outcome note says "Elías tied up" with evidence `s15_07`; the rope is in `s15_11`.

**B-10 · UX/UI · low — wording.** "Victoria — para El grupo" / "Victory — for The party" (article after a preposition). "Indirecta" alone as a participant's line. Notes that repeat the title: "La pelea fingida / La pelea fingida en la puerta del templo".

**B-11 · UX/UI · low — uneven moments.** Twelve core moments are 87 px tall. `s15_04`, `s15_05` and `s15_07` have no note and print the whole event summary: 318, 295 and 295 px at 375.

**B-12 · data · low — language drift.**

| Where | Now | Should be |
|---|---|---|
| `personal.captured` / `defeated` (es) | "Capturado", "Derrotado": wrong for Eskeliga, on three pages | Forms without gender: "Cayó en cautiverio", "Perdió" |
| Dashboard `now.fate` (es) | "capturado", "huyó" (battle page: "Escapó") | Reuse `battles.personal.*` |
| The dragon (es) | "expulsado" | "ahuyentado", as in `s8_01` and session 8 |
| Elías's note (es) | "el Hold Person de Mortis" | "el Inmovilizar persona de Mortis" (`s15_05`) |
| Eskeliga's note (es) | "Aturdida", a different game condition | "Sin sentido" (`s15_07`) |
| `s14_01` note (es) | "puertas atrancadas" | "puertas trabadas" (the event) |
| Revolver (es) | "contienda de voluntades" | "pulso de voluntades" (`s15_08`) |
| Fungrim's note (en) | "Beat Sorfon for show" | "Beat Sorfon for real, to sell the staged fight" (`s14_02`; the Spanish already says so) |

### 4.2 Narrative audit

**`hunt-for-elias`** has **19** moments, not 20: 1 prelude, 15 core, 3 aftermath. Roles and boundaries agree with the events.

| Moments | Verdict |
|---|---|
| `s13_10` prelude, `s13_11` start | Correct: the first shot is in `s13_11` |
| `s14_01`, `_02`, `_04`–`_07` action | Correct for a single pursuit (D8). `s14_03` (the mushroom) is rightly left out |
| `s14_08` turn | Correct: the clearing begins (D8) |
| `s15_01`–`_03` join | Correct: Locus, Hungar, Eskeliga |
| `s15_04`–`_06`, `s15_07` outcome | Correct |
| `s15_08`, `s15_09`, `s15_11` aftermath | Correct roles; the `s15_11` note is overstated (B-1) |

- **Fungrim:** from `s13_11` on. The shove (`s15_05`) is recorded as undecided, as in the log ("the party cannot tell").
- **The charm on Ereldra** (`s15_03`–`s15_06`) is not a side change (D9); her note agrees with `s15_04` and `s15_06`.

**`kraghammer-dragon`** agrees with `s8_01` and session 8's log. `s11_06`, `s13_03` and `s13_04` contradict nothing.
**New evidence:** `docs/battles.md` left Fungrim out as known "only from Mortis's memory in `s13_03`", but the summary of quest `the-fourteen` states that he "fought Haftifaflmorhen at Kraghammer". Whether the party fought is still not recorded.

**No new battle.** The last `combat` event is `s15_07`. Not battles: `s16_03` (a horse's kick), `s16_13`/`s17_01` (Mortis seized), `s17_06` (play), `s17_08` (a staged quarrel), `s17_14` (a contested roll). Session 11's log says the dragon "has appeared" twice; that does not evidence a second fight.

**What followed each consequence**

| Consequence | Last documented | Later silence |
|---|---|---|
| Elías and Eskeliga prisoners | `s16_04`: laid in the middle of the temple hall; session 16 effects: "bound" | No session 17 event links either |
| Golden revolver → Ereldra | `s15_11`; session 15 effects: her pact weapon | No later event names it |
| Burgundy hat → Ereldra | `s16_03`: she is wearing it | – |
| Hungar | `s15_07`: ash | – |
| Haftifaflmorhen | `s17_13`: Torog says he will answer Ereldra's call | A statement, not a sighting |
| Cassandra | `s13_04` alive again; `s16_04` asleep, and well | – |
| Aldis | `s17_17`: steps out of the plate | – |

### 4.3 Navigation, checked in the browser

| Battle ↔ | From the battle | Back to it |
|---|---|---|
| Events | yes | yes, with its role |
| Sessions | yes | yes; **not** session 8 (B-2) |
| People | yes | yes |
| Places | yes | yes, parent places included; **not** Kraghammer (B-2) |
| Quests | yes | **no** (B-5) |
| Calendar | yes, when dated | Only through an event's page |
| Arcs | code ready; `arcs.json` is empty | **no** (B-5) |
| Dashboard | – | yes |
| Global search, favourites, history | yes | yes (TL's browser run) |

## 5. Design

### 5.1 The page

New order: title · byline · **summary** · lead · sides · how it went · consequences · rewards · context · quests · arcs.

The **summary** (a `dl`) replaces the badge and the final "Resultado" part, so nothing is shown twice:

```
RESULTADO       ✓ Victoria · El grupo — Hungar reducido a cenizas…   (Registrado en «…»)
PARTICIPANTES   10 conocidos, en 3 bandos
AL TERMINAR EL COMBATE
  El grupo             7 · 6 sobrevivieron · 1 se retiró antes del final
  Elías y Eskeliga     2 · 2 cayeron en cautiverio: Elías, Eskeliga
  Hungar (?)           1 · 1 murió
```

- Name, date, sessions and places stay in the title and byline just above it.
- `tally(battle)` counts survived, dead, captured, defeated, escaped, **left** and unknown separately. `left` = a recorded `leftAt`, no outcome, and no later side. Someone who changes sides counts once, on the last one. Names are listed for every outcome except survived.
- Every recorded outcome is shown, not only the main one.
- **Sides:** party members first, then "Junto al grupo en este combate" / "With the party in this fight" for the others on their side (derived from `kind`). `neutral` is labelled "Neutral"; a hostile third side needs no label. A withdrawal reads "Se retiró en «…»", a side change "Pasó a <bando> en «…»". Outcomes get the existing status icon and tone, always with text.
- **How it went:** with more than one session and more than 8 core moments, each session is a closed `<details>` naming its count and turning points; shorter battles stay open. "Antes" and "Después" are separate disclosures. This uses `ui.beats` once per session with `groupBySession: false`, so it needs no contract change.
- **Role distinction:** turning points and the outcome get a gilt marker and a stronger label, through CCR-1.

Hiding the lists of all three sessions and the final part on the live page left 2,899 px at 375, from 5,103. With the summary added I expect about 3,300 px, under 5 screens.

**No internal index:** `#anchors` collide with the hash router, and the folded session headings already do that job.

### 5.2 Undated battles

- **Place:** new optional battle field `locationIds: []`, for what the events cannot say; merged into `placeIds`, so page, filter and block follow.
- **Bound**, derived only without core events: `bound = { before: eventId | null, after: eventId | null }` from its aftermath and prelude. It gives no date and does not touch `when` or `days`.
- **Wording:** "Fecha desconocida · a más tardar el Día 32" / "Date unknown · Day 32 at the latest". The battle may have been fought on day 32 itself. The page links the event.
- **Sessions:** `knownFrom` = the sessions of its context moments. Filter, search and the session's block use it, worded "Conocido por la sesión 8", never as a session where it was fought.
- **Order:** placed just before its `before` event (or after its `after`), so both orders are right. A battle with no events at all stays last, as today.
- **Quests:** without core events, taken from its context moments.

### 5.3 Last documented situation

- **Stored**, optional, on a participant: `later: { eventId, text, closed? }`. The text is approved by the DM and translated positionally. `closed: true` = the DM records that the thread is over.
- **Derived:** `mention` = the latest event after the outcome that links the person. It is worded "Última mención: sesión N" and never as a situation. It is null when it is not newer than `later`, so an outdated `later` shows by itself.
- Shown under the person on the battle page and in the character block: "En el combate: murió · Después: … (sesión 13)".

**What the dashboard reads** — `ChronicleModel.peer("battles").pendingFates(model)`:

```
[{ battleId, personId, sideId, outcome, evidence, session,      // as today; evidence/session never null when a moment exists
   later:   { eventId, session, text } | null,
   mention: { eventId, session } | null }]
```

Only `captured` / `escaped`, without those `closed`. There is no "still open" flag, because nothing records it. `dashboard-engineer` asked for this shape and has it, marked as a proposal.

### 5.4 Validation

`fate-no-evidence` (warning: dead, captured, escaped or defeated without evidence), `unknown-place`, `later-no-text`, `later-before-outcome`; `unknown-event` also covers `later`. `participant-not-in-events` accepts a participant whose `evidence` event links them.

### 5.5 Decided not to do

An internal index; battle lists inside the calendar (two taps through the event; `calendar-engineer` can ask for a helper); a status filter; a stored order preference (CR7 was rejected); helpers such as Percy or Tessa as participants; inferring who survived; editing battles in the Taller.

## 6. Content for the DM to approve

| # | Record | Proposed (en / es) | Evidence | Certainty |
|---|---|---|---|---|
| C1 | `consequences[0]` | "Elías is a prisoner; Sorfon wants him taken before the law, but his fate is not settled." / "Elías queda prisionero; Sorfon quiere llevarlo ante la ley, pero su destino no está decidido." | `s15_11`, session 15 plot A | explicit |
| C2 | Elías's note, `s15_11` note | Replace "kept for the law" with "tied up; there is a 5,000 gp bounty on him in Emon" / "atado; hay una recompensa de 5.000 po por él en Emon" | `s15_11` | explicit |
| C3 | `later`: Elías, Eskeliga | "Laid as a prisoner, with Eskeliga, in the middle of the hall at the Temple of Sarenrae." / "Queda, con Eskeliga, en medio de la sala del Templo de Sarenrae, entre los prisioneros." (hers names Elías) | `s16_04` | explicit |
| C4 | `later`: Cassandra | "Pike brought her back: she draws breath again." / "Pike la trajo de vuelta: vuelve a respirar." | `s13_04` | explicit |
| C5 | `later`: Haftifaflmorhen | "Torog (?) says he will answer Ereldra's call when she needs a distraction." / "Torog (?) dice que responderá al llamado de Ereldra cuando ella necesite una distracción." | `s17_13` | Torog's claim |
| C6 | `later`: Aldis | "Steps out of Sorfon's plate in Tyr's forge." / "Sale de la armadura de Sorfon en la forja de Tyr." | `s17_17` | explicit |
| C7 | Kraghammer `locationIds` | `["kraghammer"]` | `s8_01`, session 8 opening | explicit |
| C8 | Kraghammer fates | `evidence: "s8_01"` on both | `s8_01` | explicit |
| C9 | Fungrim at Kraghammer | Participant on "At Kraghammer", outcome not recorded, evidence `s13_03` | `s13_03`, quest `the-fourteen` | **ask** |
| C10 | Locus | `joinedAt: "s14_07"` | `s14_07` | **ask** |
| C11 | Outcome note | "Hungar reduced to ash, Eskeliga senseless, Elías held." / "Hungar reducido a cenizas, Eskeliga sin sentido, Elías inmovilizado." | `s15_05`, `s15_07` | explicit |
| C12 | Notes for `s15_04`, `s15_05`, `s15_07` | "Ereldra, charmed, strikes Hungar (?) in a column of light." · "Ayante bounces the light at Elías; Mortis pins him." · "Hungar (?) burns to ash; Eskeliga falls senseless." (Spanish to match) | the events | explicit |
| C13 | New consequence | "The Barûk-Kazad is now physically in Ereldra's hand." / "El Barûk-Kazad está ahora físicamente en la mano de Ereldra." | `s15_08` | explicit; optional |
| C14 | Wording | The rows of B-12 | cited there | explicit |

## 7. Files, dependencies, contract changes

- **Mine:** `js/chronicle-battles.js`, `js/chronicle-battles-view.js`, `locales/battles.{en,es-AR}.js`, `css/battles.css`, `tests/battles.test.js`, `tests/browser/battles.mjs`, `docs/battles.md`. After approval: `data/battles.json` and only the `battles` key of `data/i18n/es-AR.json`.
- **`dashboard-engineer`** depends on §5.3. Existing field names stay, so either side can land first.
- **Calendar:** nothing new needed. **Arcs:** the block shows only once `arcs.json` has records.
- **No new files**, so no `PRECACHE` change. `quest` and `arc` blocks need no contract change: the page runs the slots for any kind (`index.html:3906`).

| CCR | What | Why | Rejected alternative |
|---|---|---|---|
| CCR-1 (`index.html`, `beatsEl`) | `data-role={ref.role}` on each `.cc-beat` | Lets a feature style roles; arcs unaffected | A second timeline in the battles view: duplicate markup |
| CCR-2 (shared docs) | `data-model.md`: new fields and codes, and line 502, which says no `battles` translation is written (it is); `features.md`; `CLAUDE.md` | Repo rule, plus a stale statement | – |
| CCR-3 (`now` locale and view, via `dashboard-engineer`) | Use `battles.personal.*` instead of `now.fate.*` | One wording, no "Eskeliga — capturado" | Keeping two lists in step by hand |

## 8. Implementation steps

1. **Model:** `tally`, `bound`, `knownFrom`, `locationIds`, quests without core events, order. *Unit:* counts with a withdrawal, a side change and unknowns; both orders; place and session filters; `when` still null.
2. **`later` / `mention` and `pendingFates`.** *Unit:* stored, derived, neither; `closed`; the fallback evidence; Spanish overlay.
3. **Validation codes** (§5.4). *Unit:* each code fires on its own case and never on the valid fixture.
4. **Locales:** labels without gender, tallies with plurals, new wording. *Unit:* parity (existing test).
5. **Page:** summary, sides, folding, before/after, article key. *Browser:* step 8.
6. **Blocks:** quest, arc; new character wording. *Browser:* `the-fourteen`, `cassandra`, Kraghammer, session 8.
7. **Content**, only the approved rows of §6, in both languages; `npm test` with 0 warnings.
8. **Browser suite**, 1280 and 375, both languages: the summary on the first phone screen; page ≤ 3,500 px at 375; folds closed on another battle; every moment still links; keyboard through the disclosures; undated wording and order.
9. **Docs:** `docs/battles.md`; text for CCR-2.

Existing tests that change on purpose: 12 (a battle with only context moments gets a position), 13 (`pendingFates` shape) and 17 (its comment says Kraghammer has no place).

## 9. Risks and acceptance

**Risks**
- *`later` goes stale:* `mention` shows a newer event by itself.
- *Folding hides the story:* each heading names its turning points; the content stays in the page.
- *Order without a date read as a date:* the wording is always beside it; `when` and `days` stay empty.
- *`fate-no-evidence` would break the 0-warning baseline:* steps 3 and 7 must be merged together.

| Acceptance criterion | Check |
|---|---|
| General result understood quickly | Browser: result, sides and counts on the first screen at 375 |
| Sides and individual results easy to read | Browser: tallies and labels; fixture with four sides, a side change, a neutral |
| No narrative lost | Browser: 19 moment links; every stored text present in the DOM |
| Filters and order work | Unit: §8 step 1; browser: Kraghammer by place and by session 8 |
| Incomplete battles shown properly | Browser: Kraghammer's page and card |
| Past results not mistaken for the present | Browser: Cassandra's and Aldis's pages; the dashboard's rows |
| All references valid | `npm test`, 0 warnings |

## 10. Decisions for the user

1. **Elías's fate (C1, C2).** Correct it to "not settled"? *Recommended: yes.* Blocks those texts.
2. **"Last documented situation" (C3–C6).** Approve the texts? *Recommended: yes.* Without them the pages show only the last mention.
3. **Who fought the dragon at Kraghammer?** Add Fungrim (C9)? Did the party fight too? *Recommended: add Fungrim; the party only if you confirm it.* Blocks C9 only.
4. **Position of an undated battle.** By what is known of it, with "a más tardar el Día 32", or in a separate "Sin fecha" group at the end? *Recommended: by what is known.* Blocks the order in step 1.
5. **Locus (C10).** Does he join when he follows the blood (`s14_07`) or when he reaches the clearing (`s15_01`)? *Recommended: `s14_07`.*
6. **Small texts (C7, C8, C11–C14).** Approve as a group? *Recommended: yes.* Without C7, Kraghammer's page stays without its battle.
