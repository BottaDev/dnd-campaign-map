# Relationship Graph — refinement plan

> Owner: `graph-engineer`. Spec: `specs/refinement/relationship-graph.md`. Base: `main` @ `b3d0fd6`. Status: **proposed, awaiting approval**.
> Nothing was changed in code or data. "Fixtures" below = the classification of §6 applied in memory to a copy of the data.
> "Prototype" = a patched copy of the two graph files served only to a headless browser; its numbers show the fix works, it is not the final code.

## 1. Verdict

1. **Solid:** direction (`role` → arrow), certainty, parallel relations, validation, Back keeping the context, one tab stop with arrow keys, 300 people laid out in under 10 ms.
2. **"Everything is unclassified" is a data gap** (D10 never answered), not a code defect: with fixtures, 43/43 relations classify with 0 `graph.*` issues.
3. **Wrong today, on real data:** the text list leaves out relations at 15 of 41 centres; at 6 centres somebody else's tie is drawn exactly through the central person; two expansions shrink names to 3.3 px; four "Likely…" ties are drawn as confirmed.
4. **Would be wrong the day D10 is written:** the panel says "Desde…" a date that is only the first *evidence*, and the character page lists every relation twice.
5. **Missing:** 10 documented relations (Sorfon–Sarenrae first), a way to record that a relation changed, and anything that explains a line before it is touched.

## 2. Observed problems of the spec

| Claim | Verdict | Evidence |
|---|---|---|
| 11 relations around Sorfon are "Sin clasificar" | **Confirmed, data** | 11 ties among 9 people; no record has `type` (`stats.untyped` = 43 of 43). |
| Family, religious and personal ties look alike | **Confirmed**, data first, then design | All neutral today. With fixtures 3 kinds still share the blue (friend, ally, romance) and 3 the violet (pact, patronage, binding): `chronicle-graph.js:32-46`. |
| Lines do not explain themselves at first sight | **Confirmed, code** | A label appears only when an end is selected or the tie is suspected (`chronicle-graph-view.js:148`); an unclassified tie never has one. |
| Sarenrae is not linked to Sorfon | **Confirmed, data** | `sarenrae` has no `relations`, `factionIds` or edges; `s2_03`, `s12_02`, `s16_06`, `s16_07` record the bond. |
| Navigation by centre may not scale | **Confirmed, worse than stated** | Sorfon + Ayante + Elías expanded: layout side 472 → 2,062 units, names 14.4 → 3.3 px at fit (G-2). |

## 3. Requirement coverage

| Requirement | State | Where / what is left |
|---|---|---|
| Extensible types, 14 categories | partial | 12 of 14 map; rivalry missing, magical bond only as "forced" (§5.1) |
| Audit of every relation, nine examples | done here | §6 |
| Reciprocal / directional, confirmed / suspected / unknown | done | `orient()`; the four "Likely" ties need the data (G-11) |
| Several relations per pair | done in the model, partial in the drawing | curves side by side; their labels collide (G-16) |
| Evolution tied to events | missing | §5.2 |
| Colour + dashes + arrows | done; membership dots clash with "dashed = suspected" | G-19 |
| Readable labels, detail by touch and keyboard | partial | tapping lines works at 375 px (4 of 4 tried, 13 px hit width); at rest no labels; keyboard loses focus (G-6) |
| Highlight on selecting | partial | thicker lines, nothing else recedes; the card covers the graph (G-17) |
| Choose centre, expand, zoom, pan, fit | partial | G-2, G-4, G-20 |
| Filters match the data | partial | G-5, G-9 |
| To pages and events, Back keeps context | done | event opened from a relation panel → Back: same panel, same centre |
| Full screen evaluated | done here | §5.6 |
| Text list = graph | **no** | G-1 |
| No needless layout work, growth | memoized: done; growth: no | G-2 |

## 4. Findings

**Functional — confirmed defects**

- **G-1 · high · The text list is not the graph.** It prints only the ties between a person and the one they hang from (`view.js:313`), while its title counts all (`:323`). Ereldra: 11 in the title and the drawing, 6 listed; Sorfon 11/8; Elías 9/5; 15 of 41 centres. The SVG's own label tells screen readers the list "dice lo mismo en palabras". *Fix:* after the nested list, a group "Entre ellos" with the remaining ties.
- **G-2 · high · Expanding makes the graph unreadable.** A ring's radius is `labels ÷ the parent's sector` (`graph.js:285-286`), and sectors shrink at each level: sides of 708, 2,062, 4,393 units with 1, 2, 3 expansions; 22,265 with everybody around Ereldra. At 4,205 units (three expansions around Ereldra) even maximum zoom gives 9 px names. *Fix:* pack each ring on the whole circle, near its parents (§5.3). Prototype: 944 and 1,180 (Sorfon, 2 and 3 expansions), 1,652 (everybody around Ereldra), no two nodes closer than 67 units, ring 1 unmoved.
- **G-3 · high · A line that reads as a different relation.** A tie between two opposite people passes through the centre: Fungrim–Ashardalon is indistinguishable from Fungrim–Ereldra plus Ereldra–Ashardalon. Real data, distance 0 at 6 centres: Ereldra, Percy (Ripley–Cassandra), Eskeliga, Dargan, Ripley, Agro. *Fix:* such ties curve around the centre; people tied to each other sit side by side.
- **G-4 · medium · Expanding moves and shrinks everything on screen.** The world is always 100 % of the plate's width, so a larger layout rescales it: Pelor's node goes 48.7 → 32.5 → 10 px after two expansions, though the code promises not to move what is shown (`graph.js:262`). *Fix:* keep the view in pixels per unit around the centre.
- **G-5 · medium · A kind filter hides ties of that kind already on screen.** Ereldra + "Patronazgo" (fixtures) leaves 1 tie; Ashardalon's three other patronages, visible a moment before and connected to her through him, vanish. The comment at `graph.js:211-212` promises the opposite. Cause: `ego` walks only from expanded people. *Fix:* walk the filtered ties inside the set already shown.
- **G-6 · medium · Keyboard focus is lost** on opening a relation from the card: focus falls to `BODY`, and `Esc` then no longer closes the panel (`view.js:246-247`). *Fix:* move focus to the panel's heading; on closing, back to the person.
- **G-7 · medium · A click without a press is ignored** after any earlier press elsewhere, because `g.down` is never cleared (`view.js:175`). Reproduced with a synthetic click, which is how assistive technology usually activates a button; not tried with a real screen reader. *Fix:* clear it once the click is handled.
- **G-8 · high once classified · "Desde…" states a false start.** The panel dates the relation by its earliest cited event (`view.js:258,267`). With fixtures, Pelor → Sorfon reads "Desde 26 Horisal 867", the day Ayante *learned* of a lifelong devotion. *Fix:* say it only for a recorded `start` (§5.2). **Must land before any `eventIds` is written.**
- **G-9 · medium · Filters that can only empty the graph.** "Sospechadas" with 0 suspected ties, and every faction with a tie anywhere (`view.js:280,285`): around Sorfon, *La Toma* and *shadar-kai* leave one node and a notice. *Fix:* offer a value only if the current view has it, or it is active.

**Data**

- **G-10 · high ·** 43 of 43 relations have no type, role, certainty or event. §6.1 proposes all.
- **G-11 · high, live now ·** Four ties worded "Likely…" (`gerard-cousland:0`, `fungrim:1`, `elias:1`, `eskliga:0`) are drawn solid and pass the "Confirmadas" filter, since missing = confirmed. This can be corrected without waiting for the rest of D10.
- **G-12 · high ·** Documented relations with no record: §6.2.
- **G-13 · medium ·** One record holds two facts: `raven-queen → mortis`, "Her devotee; once her mortal lover". It cannot be typed honestly without splitting it.
- **G-14 · medium · Trap when adding relations:** Spanish relations are positional. Adding an English one without its Spanish pair turns **all** of that person's relations to English (seen with fixtures on Eskeliga). Both files change in one commit; the validator already warns.

**UX/UI**

- **G-15 · high ·** Nothing says what a line means until it is touched. *Fix:* the central person's own ties carry their kind at rest.
- **G-16 · medium ·** Labels collide once they appear. Over the 42 centres of the full fixture, centre selected, 1280 px: **36 clashes** (5 with nodes, 21 with names, 10 with each other), 34 at 375 px. Prototype: **6 and 7**, all against names; lines through a third person **10 → 0**. No node or name overlaps another, today or after.
- **G-17 · medium ·** Choosing somebody opens a card over the graph that often hides that very person: 3 of 8 around Ereldra, 4 of 10 around Sorfon at 1280 px; 5 of 8 and 6 of 10 at 375 px. The rest of the graph does not recede.
- **G-18 · medium, once classified ·** "Relaciones en detalle" repeats the page's own Relationships list: on Sorfon's page 10 relations again, 19 event rows, 1,895 px.
- **G-19 · low ·** Memberships are dotted, which reads as "suspected"; the legend does not explain it.
- **G-20 · low ·** "Ajustar" fits a square around the centre, not the content: after expanding one side, about half the plate is empty.
- **G-21 · low ·** In the Taller, changing the *person* of a relation keeps type, role, certainty and events, which then describe another pair. Otherwise the Taller is correct: it keeps every field, nested `changes` included, and `npcs.json` round-trips byte for byte.

## 5. Design of the solution

### 5.1 Vocabulary — one new key, one renamed role, one relaxed rule

No record uses these keys yet, so nothing migrates.

| Spec category | `type` | Change |
|---|---|---|
| Familiares · Amistades · Alianzas | `family` · `friend` · `ally` | — |
| **Rivalidades** | **`rival`** (new, symmetric, conflict colour) | No current record needs it; it exists because the spec asks and costs one line and two labels. Never shown while unused. |
| Enemistades · Pactos · Mentoría | `enemy` · `pact` · `mentorship` | — |
| Devoción · Protección · Románticas · Facciones | `devotion` · `protection` · `romance` · `membership` (derived) | — |
| Patronazgo | `patronage` | Role `warlock` → **`client`**: Mortis and Sorfon have patrons and are not warlocks. |
| **Vínculos mágicos** | `binding` | Label "Vínculo forzado" → **"Vínculo mágico"**; direction becomes optional, because who bound Aldis is not recorded. |
| Desconocidas | `unknown` | — |

`acquaintance` and `service` stay: real records need them. The convention stays: arrow from the acting or senior party; `role` = the target's.

**Words instead of role labels.** The panel says "Patronazgo · brujo: Ereldra". Replace it with one sentence per directed type, without tense or gender, so it also holds for what is over: "Patronazgo de Ashardalon sobre Ereldra", "Devoción de Sorfon por Pelor", "Vínculo mágico de Sylas sobre Cassandra", "Sorfon es hijo o hija de Elira". Nine sentences replace eighteen role words in each language.

### 5.2 Evolution — one optional list

```json
{ "id": "ereldra", "type": "binding", "role": "bound", "eventIds": ["s15_03", "s15_06"],
  "changes": [{ "eventId": "s15_03", "kind": "start" }, { "eventId": "s15_06", "kind": "end" }] }
```

- `kind`: `start` · `strain` · `break` · `betrayal` · `reconciliation` · `end`. Only for what **happens** in that event; what is merely *learned* there goes in `eventIds`. Nothing to translate, dates come from the event through the calendar.
- State is derived from the last change: `strain` → strained; `break`, `betrayal`, `end` → past; `start`, `reconciliation` → current. No stored status.
- **Temporary alliance** = `ally` with `start` and `end`. **Change of nature** = the old relation ends and another starts at the same event; the model already allows two per pair.
- Drawing: a past tie is thinner and its label ends in "· pasada", a strained one in "· resentida". Dashes stay for certainty only. The panel lists the changes in story order.

| Need | Real case | Verdict |
|---|---|---|
| Start | pact `s1_03`; bind spell `s2_04`; charm `s15_03`; kiss `s17_09`; Torog's pact `s17_13` | needed |
| End | the charm on Ereldra breaks, `s15_06` | needed |
| Strain | "the bond they were forging cracks", `s17_15` | needed; the spec only names "ruptura", which says more than the event does |
| Betrayal | Caval's is before the campaign, so no event *is* it (`s10_02` only tells it). Fungrim's shove (`s15_05`): "whether that was betrayal, the party cannot tell" | allowed, unused |
| Reconciliation, temporary alliance | none. The quarrel of `s17_08` is staged | allowed, unused |

Rejected: a dated history per relation, `since`/`until` fields (a second source for dates), free-text notes (translation burden; the event already tells it).

### 5.3 Drawing (`chronicle-graph.js`, pure)

- `ego`: ring 1 ordered so tied people are neighbours. `applyFilters`: walk the filtered ties within the base view (G-5).
- `layout`: every ring packed on the full circle, close to its parents; ring 1 never moves; radius 150 → 172.
- `edgeGeometry`: ties between others curve around the centre; the label point sits by the outer end, staggered for parallel ties.
- New `listOf(view)` → `{tree, between}`: the text list and a test share one definition of "the same set".

### 5.4 View (`chronicle-graph-view.js`, `css/graph.css`)

- Labels at rest on the centre's ties; when somebody is chosen, on theirs, and everything else recedes. A suspected tie between others shows only "?".
- View kept in pixels per unit; zoom limits follow the layout's size; "Ajustar" fits the content.
- With a card open the viewport **shrinks** beside or above it and brings the chosen person into view. Panning cannot do it: `MapViewport.clamp` pins a world smaller than its plate.
- G-6, G-7, G-9, G-19 as stated. Membership becomes a thin solid line, named in the legend.

### 5.5 Character page (G-18)

The page's own Relationships rows show the kind, with "?" if suspected (CCR-1). The graph's block keeps only ties with events or changes, folded in one `<details>`.

### 5.6 Full screen — worth it on desktop, not on phones

At 1280×820 the plate starts at y = 446 and shows 374 of its 523 px. A CSS-only trial covered the window correctly (top bar included) and scaled the graph ×1.56. At 375 px the width is the limit (341 of 375 px), so it would add at most 10 %. *Proposal:* an "Ampliar" button from 720 px up, visit state only, `Esc` closes, no Fullscreen API and no history entry. **Last step, droppable:** G-2 and G-20 solve most of the need.

### 5.7 Not doing

A graph library; a graph of everybody at once; ties inferred from shared events; a relation editor in the Taller; pairwise "companions" among the four; an `api` for `peer("graph")` (it is `null` today and nobody asks; one line if arcs or the dashboard do).

## 6. Content for the DM to approve

Arrow = who acts or ranks higher → the other. **R** = needs your eye; the rest follow the recorded words. "log N" = that session's log.

### 6.1 The 43 recorded relations

| # | Stored on → target | Recorded label | Proposed type | Arrow | Certainty | Evidence | R |
|---|---|---|---|---|---|---|---|
| 1 | ayante → sorfon | Pact sworn beneath the noon sun | pact · start `s1_03` | ↔ | conf. | `s1_03` | |
| 2 | diomedes → ayante | His student | mentorship | Diomedes → Ayante | conf. | `s1_01` `s1_03` | |
| 3 | sorfons-mother → sorfon | Her son | family | Elira → Sorfon | conf. | `s16_07` | |
| 4 | allura → mortis | Bound by her spell | binding · start `s2_04` | Allura → Mortis | conf. | `s2_04` `s2_05` | **R** ended? 2 h were left at `s2_05` |
| 5 | vox-machina-emissary → raven-queen | Whose emissary they are | service | Queen → emissary | conf. | log 2 | |
| 6 | cassandra → percy | Her brother | family | ↔ | conf. | `s13_05` | |
| 7 | ubu → bahamut | Whose guard he is | service | Bahamut → Ubu | conf. | `s10_04` | |
| 8 | caval → mortis | The one he betrayed | enemy | Caval → Mortis | conf. | `s10_02` | |
| 9 | locus → sorfon | Paid his bounty to redeem him | protection · start `s11_02` | Sorfon → Locus | conf. | `s11_02` `s12_02` | |
| 10 | gerard-cousland → sorfon | Likely kin | family | ↔ | **susp.** | `s12_06` | |
| 11 | vaxildan → raven-queen | The goddess he serves as champion | service | Queen → Vax'ildan | conf. | `s12_03` | |
| 12 | fungrim → ereldra | His friend, given a pendant | friend | ↔ | conf. | `s13_03` `s13_11` | |
| 13 | fungrim → ashardalon | Likely his patron | patronage | Ashardalon → Fungrim | **susp.** | `s13_11` | **R** Q3 |
| 14 | fungrim → elias | Someone close to him | friend | ↔ | conf. | `s16_02` (stole together as boys), `s14_01` | **R** friend, or leave unknown |
| 15 | elias → ereldra | The warlock he hunted | enemy | Elías → Ereldra | conf. | `s13_11` `s15_01` `s15_11` | |
| 16 | elias → ashardalon | Likely his patron | patronage | Ashardalon → Elías | **susp.** | `s15_08` `s15_09` | **R** Q3 |
| 17 | elias → ayante | The fighter from a bar in Emon | acquaintance | ↔ | conf. | `s14_04` | |
| 18 | eskliga → ashardalon | Likely her patron | patronage | Ashardalon → Eskeliga | **susp.** | `s16_01` | **R** Q3 |
| 19 | eskliga → ereldra | The warlock she charmed | binding · start `s15_03`, end `s15_06` | Eskeliga → Ereldra | conf. | `s15_03` `s15_06` | |
| 20 | melissa → ayante | …kissed her under the stars | romance · start `s17_09` | ↔ | conf. | `s16_17` `s17_09` | **R** romance after one kiss? |
| 21 | melissa → sorfon | Shared her wine | acquaintance | ↔ | conf. | `s16_15` `s16_16` | |
| 22 | dargan → sorfon | The son he raised as his own | family | Dargan → Sorfon | conf. | `s16_07` | |
| 23 | dargan → sorfons-mother | The woman he took in | protection | Dargan → Elira | conf. | `s16_07` | **R** or family |
| 24 | ripley → percy | The de Rolo she tortured | enemy | Ripley → Percy | conf. | `s16_05` | |
| 25 | ripley → cassandra | The one sibling she did not kill | enemy | Ripley → Cassandra | conf. | `s16_05` | |
| 26 | zerxus → pike | Knew him when still a paladin | acquaintance | ↔ | conf. | `s16_08` | **R** `s15_10` says "special bond" |
| 27 | zerxus → ashardalon | Besieges Dis, his plane | enemy | Ashardalon → Zerxus | conf. | `s16_08` | |
| 28 | strahd → locus | Bred to be his hound | binding | Strahd → Locus | conf. | `s11_04` `s12_03`; log 12: the Geas holds while Strahd lives | **R** binding, or enemy |
| 29 | strahd → raven-queen | Robbed of Ravenloft and Barovia | enemy | Strahd → Queen | conf. | `s12_03` | |
| 30 | sylas-briarwood → cassandra | Enthralled by him | binding | Sylas → Cassandra | conf. | `s13_06` | |
| 31 | agro → elias | His rider | service | Elías → Agro | conf. | `s14_06` `s16_03` | **R** or friend |
| 32 | agro → ereldra | A rider from an old camp | acquaintance | ↔ | conf. | `s14_06` | |
| 33 | aldis → sorfon | Bound in the plate he wears | binding, no role | ↔ | conf. | `s12_06` `s14_08` `s17_17` | |
| 34 | melissas-blink-dog → melissa | His mistress | service | Melissa → dog | conf. | `s17_06` | same answer as 31 |
| 35 | ashardalon → ereldra | His warlock | patronage | Ashardalon → Ereldra | conf. | `s8_04` `s13_08` `s15_09` `s17_13` | |
| 36 | pelor → sorfon | His devotee | devotion | Pelor → Sorfon | conf. | `s1_02` `s8_05` `s12_04` | |
| 37 | pelor → ayante | His devotee | devotion | Pelor → Ayante | conf. | `s1_03` | |
| 38 | pelor → torog | The Betrayer God he cast down | enemy | Pelor → Torog | conf. | `s12_04` `s16_12` | |
| 39 | raven-queen → mortis | Her devotee; once her mortal lover | patronage (and N3) | Queen → Mortis | conf. | `s2_01` `s12_03` `s17_03`; quest `raven-queen`: "Mortis's patron" | **R** Q2 |
| 40 | bahamut → cromulus | His old dragon companion | friend | ↔ | conf. | log 11 | |
| 41 | torog → haftifaflmorhen | The dragon he corrupted | binding | Torog → dragon | conf. | `s11_06` `s12_04` `s17_13` ("a puppet of Torog's") | |
| 42 | torog → ereldra | The warlock who made a pact with him | pact · start `s17_13` | ↔ | conf. | `s17_13` | |
| 43 | shadar-kai → raven-queen | The goddess they serve | devotion | Queen → shadar-kai | conf. | `s11_05` | |

**The spec's nine examples:** Elira (3), Dargan (22), Ayante (1; the text records pact and *friendship*, see N4, not a separate alliance), Pelor (36), Sarenrae (N1), Aldis (33), Raven Queen (39 + N3), Ashardalon (35), Mortis–Ereldra (N2). All nine have evidence.

### 6.2 Missing relations

Words = `label` · `reverseLabel`, written from what the event or log says.

| # | Stored on → target | Type, arrow | English | Spanish | Evidence | R |
|---|---|---|---|---|---|---|
| N1 | sarenrae → sorfon | patronage, Sarenrae → Sorfon; strain `s16_07` | Her paladin, chosen for his good heart · The goddess who chose him as her paladin | Su paladín, elegido por su buen corazón · La diosa que lo eligió como su paladín | `s2_03` `s12_02` `s16_06` `s16_07` | **R** patronage? strain? Not devotion: chosen "not for his faith" |
| N2 | mortis → ereldra | ally ↔; strain `s17_15` | The bond they were forging has cracked (both) | El vínculo que estaban forjando se quebró (ambos) | `s10_02` `s17_14` `s17_15` | **R** ally or friend; strain or break |
| N3 | raven-queen → mortis (second) | romance ↔ | Her lover when she was mortal · His lover when she was mortal | Su amante cuando ella era mortal (ambos) | `s12_03` `s16_14` `s17_03` | **R** Q2; #39 then keeps only "Her devotee" · "His matron" ("Su devoto" · "Su patrona") |
| N4 | ayante → sorfon (second) | friend ↔ | His friend (both) | Su amigo (ambos) | `s17_08`, "An Act of Friendship" | **R** |
| N5 | eskliga → ereldra (second) | enemy, Eskeliga → Ereldra | The warlock she was hunting · One of the warlocks hunting her | La bruja a la que cazaba · Una de los brujos que la cazaban | `s15_03` |  |
| N6 | la-toma → locus | enemy, La Toma → Locus | The dampir they hunt · The guild that hunts him | El dampir al que persiguen · El gremio que lo persigue | `s11_02` `s12_02` |  |
| N7 | la-toma → mortis | enemy, La Toma → Mortis, **suspected** | Said to be their prey · Said to be hunting him | Dicen que es su presa · Dicen que lo persigue | `s10_04` says so; `s13_10`: Mortis believes the imp lied | **R** |
| N8 | sarenrae → sorfons-mother | devotion, Sarenrae → Elira | Her devotee, a priestess of her temple · Her goddess | Su devota, sacerdotisa de su templo · Su diosa | logs 1 and 2; `s16_06` |  |
| N9 | sarenraes-faithful → sarenrae | devotion, Sarenrae → the faithful | The goddess they follow · Her faithful | La diosa a la que siguen · Sus fieles | the faction's own name; `s16_04` |  |
| N10 | sarenrae → raven-queen | ally ↔ | Her ally (both) | Su aliada (ambas) | log 2 only: "an ally of the Raven Queen", as Mortis recognised | **R** |

N1–N10 are what the fixtures measured. **Also evidenced, left to you:** Sorfon protects Percy and Cassandra (`s8_05`, Pelor's charge; two more lines around the busiest person); Torog → Mortis, `enemy` (`s16_13` `s16_14`: he "infected Mortis's mind to reach her"); Baba Yaga ↔ Strahd, `ally`, suspected (`s11_04`; log 13 calls it the "best guess"); Marco → Pelor, `service` (`s10_01`).

**Looked at and not proposed:** Pike–Sarenrae (she is "only visiting" that temple, `s13_02`; no devotion recorded), Haftifaflmorhen–Cassandra (one act), Elías–Eskeliga (only a shared patron), Fungrim–La Toma ("trying to join", quest `hunted`), Aldis and "a Cousland" (which one is not said), Cromo (?) (no entry exists; not assumed to be Cromulus), the four companions pairwise.

## 7. Files, dependencies, CCRs

**Mine:** `js/chronicle-graph.js`, `js/chronicle-graph-view.js`, `locales/graph.{en,es-AR}.js`, `css/graph.css`, `tests/graph.test.js`, `tests/browser/graph.mjs`, `docs/graph.md`; after approval `relations[]` in `data/{characters,npcs}.json` and `people.<id>.relations` in `data/i18n/es-AR.json` (shared file: merge slot from the TL). No new file, so no `PRECACHE` change.
**Dependencies:** none to start. Dates keep coming from `event.when`. Data waits for the user and for steps 1 and 2.

| CCR | What and why | Rejected alternative |
|---|---|---|
| **CCR-1** · `index.html`, `_personVm` | Relationships rows show the kind from `p.relationEdges` (already a contract property), so the page does not list relations twice | Moving the list into the graph's block: blocks sit at the end, below every appearance |
| **CCR-2** · `js/chronicle-taller.js`, low | Changing a relation's person drops `type`, `role`, `certainty`, `eventIds`, `changes` (G-21) | A validator rule: it cannot tell that the person changed |
| **CCR-3** · `docs/data-model.md`, `docs/features.md`, `CLAUDE.md` | `rival`, `client`, optional `binding`, `changes`; drop "no real record carries these fields" when data lands | — |

## 8. Implementation steps

| # | Step | Verified by |
|---|---|---|
| 1 | "Desde" only from `start`; vocabulary; `changes` in build and validation (`graph.badChange`; `graph.unknownEvent` covers their events) | unit: each code both ways; no `start` → no "Desde"; state from the last change |
| 2 | Text list = graph (`listOf`) | unit: for every centre, with and without filters, listed ids = drawn ids |
| 3 | Layout, order, geometry | unit: side ≤ 2,000 with everybody expanded; ring 1 still; no tie within the centre's radius unless it is hers |
| 4 | Filters (walk + offered values) | unit: Patronazgo at Ereldra keeps the four; browser: no option empties the graph by itself |
| 5 | View: units, fit, labels at rest, receding, viewport beside the card, focus, click without press, membership line, sentences | browser at 1280 and 375 px |
| 6 | Folded block, with CCR-1 | browser: each relation once on Sorfon's page |
| 7 | Approved data, English and Spanish together. The four "Likely" ties may go first | `npm test`, 0 warnings; unit test 11 rewritten: today it asserts 43 unclassified |
| 8 | "Ampliar" (if approved) | browser: `Esc`, focus back, absent below 720 px |
| 9 | `docs/graph.md`, CCR-3 | review |

Steps 1–6 need no decision and can be merged with today's data. **Browser tests to add:** label clashes at Sorfon, Ereldra and Mortis at both widths; a node keeps its size on screen after expanding; the chosen person is never under the card; focus after opening a relation, and `Esc`; the event → Back path; a fixture with parallel and past ties.

## 9. Risks and acceptance

**Risks.** Classifying is interpretation: every R row waits for the DM. The prototype leaves 6–7 label clashes, all with names (Torog, Sarenrae's faithful, Cassandra, the Raven Queen), to finish in step 3. In crowded expansions a line can still pass behind a third person (3–4 cases in two tested), where it stays selectable from the card. Changing the stored view's units resets zoom once per visit only, since it is never persisted.

| Criterion of the spec | Checked by |
|---|---|
| Known relations correctly classified | §6 approved, unit test on counts and directions |
| Without evidence, they stay unknown | no `type` written for rows the DM leaves open |
| Directional ones drawn correctly | existing tests 2–3 plus rows 2, 9, 13, 35 |
| Filters match available data | step 4 |
| Important documented relations appear | N1–N10 as approved |
| Narrative origin can be consulted | panel lists events and changes; no invented start (step 1) |
| List and graph consistent | step 2, every centre |
| Desktop and mobile | step 5 at both widths |

## 10. Decisions for the user

| # | Decision | Recommendation | Blocks |
|---|---|---|---|
| Q1 | Approve §6.1 (this closes D10) and N1–N10 | Approve, answering only the **R** rows you disagree with | step 7 |
| Q2 | Mortis and the Raven Queen: two relations? Is the love over? | Two: patronage and romance, with no "ended" mark: `s16_14` calls her "the woman who loves him" | rows 39, N3 |
| Q3 | Fungrim, Elías and Eskeliga: warlocks of Ashardalon for certain? | Keep suspected while the text says "Likely". The later quest text ("Eskeliga, another of them") points to certain; if you confirm it, the wording changes too | rows 13, 16, 18 |
| Q4 | Record changes with the short list of §5.2, including "se resintió" | Yes | the evolution part of step 1 |
| Q5 | "Ampliar" on desktop | Yes, last | step 8 |

**Not verified:** a real screen reader or phone (all at emulated 375 px), other browsers than Edge, and how CCR-1 looks, since `index.html` was not touched.
