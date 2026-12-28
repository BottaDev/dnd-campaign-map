# Battle log «Combates» — technical notes

> Folded into the shared documentation at integration ([features](features.md#battle-log), [data model](data-model.md#battlesjson--the-battle-log), [architecture](architecture.md#campaign-features-extensions), [development](development.md#tests)); kept for the engineer-level detail. Where they differ, the shared docs and the code win.

For the Technical Lead to fold into `docs/data-model.md`, `docs/features.md`, `docs/architecture.md` and `CLAUDE.md` at
integration. Plan: `docs/plans/BATTLE_LOG_PLAN.md`; contracts: `docs/plans/SHARED_ARCHITECTURE.md` §12.

## Files

| File | Role |
|---|---|
| `js/chronicle-battles.js` | `ChronicleBattles`: pure module, registered with `ChronicleModel.use` (`id:"battles"`, `order:30`, `files:["battles"]`, `kinds.battle`) |
| `js/chronicle-battles-view.js` | `ChronicleViews.register`: the section, the `battle` detail, blocks on character/event/session/place/quest/arc pages, the character's action, `searchRow` |
| `locales/battles.{en,es-AR}.js` | the `battles` namespace (same keys in both) |
| `css/battles.css` | `.cc-bt-*` styles, tokens only |
| `tests/battles.test.js`, `tests/browser/battles.mjs` | unit tests on fixtures; browser suite (fixtures through `page.route`; the real hunt only for the page's length) |
| `data/battles.json` | two battles, as the DM decided (D8/D9): `hunt-for-elias`, `kraghammer-dragon` |

## Data — `data/battles.json` (optional; 404 = no battles)

An array, English, `id` first, 2-space pretty JSON. A battle stores only what its events cannot say.

```json
{
  "id": "battle-in-the-clearing", "title": "…", "status": "finished", "scale": "major",
  "summary": "…", "context": "…", "locationIds": ["mountain-clearing"],
  "sides": [
    { "id": "party", "label": "…", "note": "…", "participants": [
      { "id": "ereldra", "involvement": "confirmed", "outcome": "survived" },
      { "id": "locus", "joinedAt": "s15_01" },
      { "id": "aldis", "leftAt": "s14_08", "later": { "eventId": "s17_17", "text": "…" } } ] },
    { "id": "watcher", "neutral": true, "participants": [{ "id": "ashardalon", "involvement": "indirect" }] }
  ],
  "moments": [{ "eventId": "s14_08", "role": "start" }, { "eventId": "s15_04", "role": "action", "note": "…", "certainty": "suspected" }],
  "outcomes": [{ "side": "party", "result": "victory", "evidence": "s15_07", "note": "…" }],
  "consequences": [{ "text": "…", "eventId": "s15_11" }],
  "rewards": [{ "text": "…", "eventId": "s15_08", "personIds": ["ereldra"] }]
}
```

| Field | Values |
|---|---|
| `status` (required) | `ongoing` · `finished` · `unknown` |
| `scale` | `major` (default) · `minor` (a skirmish worth keeping, told by one event or two): recorded, never derived from who won or from the length of its text (contract v1.6) |
| side `label` | how the side is named; without one, by its people. An opponent the chronicle has no page for (an imp, a pack of wolves) is a side with a `label`, a `note` and no participants — nobody is invented to fill it |
| `locationIds` | places it was fought at that none of its own events records; added to its events' places |
| participant `involvement` | `confirmed` (default) · `indirect` · `unknown` |
| participant `outcome` | `survived` · `defeated` · `dead` · `captured` · `escaped` · `unknown` (default): how *this battle* ended for them, never their state today |
| participant `evidence` | the event that proves the outcome; without an outcome, the one that says they were there (it may lie outside the moments) |
| participant `later` | `{eventId, text, closed?}` — the last situation the records document after the battle, in words the DM approved; `closed: true` = the DM records that the thread is over |
| participant `joinedAt` / `leftAt` | event ids among the battle's moments; a side change = the same person on two sides, `leftAt` on the first before `joinedAt` on the next |
| moment `role` | `prelude` · `start` · `join` · `action` · `turn` · `revelation` · `outcome` · `aftermath` — prelude and aftermath are context: they do not date, place or session the battle |
| moment `certainty` | `confirmed` (default) · `suspected` (`ChronicleModel.CERTAINTY`) |
| `outcomes[]` | `{side, result, note?, evidence?}` — `side` required (every result has a perspective); first = main; `result`: `victory` · `defeat` · `retreat` · `interrupted` · `inconclusive` · `ambiguous`; none while `ongoing` |

Sides are per battle and never relation edges. Spanish: `battles` in `data/i18n/es-AR.json`, keyed by id —
`title`, `summary`, `context`, `sides[i].label/note`, `sides[i].participants[j].note`, `sides[i].participants[j].later.text`, `moments[i].note`,
`outcomes[i].note`, `consequences[i].text`, `rewards[i].text` — positional in the file's order (moments are sorted after
the overlay, so a note follows its moment), arrays used only when as long as the English (`ctx.textsOf`).

## Model

`build()` writes `model.battles` (story order, `order` below; battles without events last) and `model.battleById`. Per battle:
`title`/`titleEn`, `status`, `statusTone`, `scale`, `summary`, `context`, `sides[{id,label,ownLabel,neutral,note,participants[{personId,
involvement,outcome,joinedAt,leftAt,evidence,note,later: {eventId,session,text,closed} \| null}],personIds}]` (a side without a label is named by its people),
`moments[{eventId,role,note,certainty}]` sorted by `chronoIndex`, `outcomes[{side,result,tone,note,evidence}]`,
`consequences`, `rewards`, `eventIds`, `coreEventIds`, `sessionNos`, `placeIds` (core events' places and `locationIds`),
`allPlaceIds` (+ ancestors), `days` (recorded `campaignDay`s), `when` (the calendar's `spanOf(model, coreEventIds)` when loaded, else
`null` — never computed here), `questIds`, `arcIds` (from core events' `arcIds`, only arcs in `model.arcById`), `personIds`,
`pcIds`, `first`/`last` (chronoIndex), `order` (its place in the story), `eventConsequences` (the events' own `consequences[]` with their source), and the
search fields `name`, `nameEn`, `nameKeys`, `searchText`, `contextText`, `find`, `findText`.

**A battle known only from what surrounds it** (moments, but none of the fight itself: `kraghammer-dragon`) is never dated:
`days`, `sessionNos` are empty and `when`, `first`, `last` null. Instead it has `bound = {before, after}` — the first
aftermath event and the last prelude event, or null —, `knownFrom` — the sessions of those events, which tell of it — and
`order` just before `before` (or just after `after`), so both list orders are right; its quests and arcs are read from those
events. `sessionsOf(b)` = `sessionNos`, else `knownFrom`: what the session filter, the number search and `session.battleIds`
use. With core events `bound` is null and `knownFrom` empty.

**How everyone ended:** `fateOf(b, personId)` → `{fate, side, participant}`, the last outcome recorded for them, else `left`
(a recorded `leftAt` and no outcome), else `unknown`; `tally(b)` → `{count, sides: [{side, count, moved, fates: [{fate,
personIds}]}]}`, each person once, on the side they ended on (`moved` = those who left it for another), fates in
`FATE_TONES` order. Nothing is inferred: a missing outcome is `unknown`, never `survived`. `FATE_ICON` gives each way of ending its icon, one
table for every page (`peer("battles").FATE_ICON` for Characters and the character's page), and `FATE_EMBLEM`, beside it, its
filled emblem (the same names; `moved` → `faction`). `emblemOf(b)` = the battle's: its main result's tone, `combat` while it goes on,
`unknown` when no result is recorded — never worked out from how anybody ended; `momentEmblem(b, role)` = what a moment wears on the
timeline (`ROLE_EMBLEM`; the outcome wears the result's; what surrounds the fight, none). `endings(b)` → `[{fate, count, lines:
[{side, eventId, personIds}]}]` is the same people by outcome, the gravest first (`dead`, `captured`, `defeated`, `escaped`, `left`,
`moved`, `survived`, `unknown`; none empty): a line is the people of one side whom the same event tells of — the recorded evidence, or
the event they withdrew in; `null` when none is recorded —; whoever changed sides is under `moved` too.

**What came later:** `later` is recorded; `mentionOf(model, b, participant)` → `{eventId, session}` is the latest event, after
the battle and newer than `later`, that names the person — worded "last mentioned", never as a situation —, else null.

Build is tolerant (what the validator reports as an error is skipped; the page never breaks). Reverse indexes — ordinary
enumerable properties, set only on entities that have battles (absent = none; read them as `x.battleIds || []`):
`event.battleIds` (every moment, context too), `person.battleIds`, `session.battleIds` (`sessionsOf`), `place.battleIds`
(its places and every place they lie in). Quests and arcs get no index: `forQuest` / `forArc` filter `questIds` / `arcIds`.

Soft dependencies: the calendar through `ChronicleModel.peer("calendar")` (contract v1.3; `ChronicleBattles.calendar()`),
the same in the page and in Node — never required from here; no calendar, a calendar without `spanOf`, or one that
throws leaves `when` null. Arcs through `ev.arcIds` / `model.arcById` only.

API: `STATUS`, `SCALES`, `RESULTS` (result → tone), `INVOLVEMENT`, `PERSONAL_OUTCOMES`, `MOMENT_ROLES`, `CORE_ROLES`, `FATE_TONES`, `FATE_ICON`, `FATE_EMBLEM`, `FATE_ORDER`, `ROLE_EMBLEM`, `FIELDS`;
`has`, `all`, `find(model, q)` (`findIn`; a number = that session), `list(model, {query, session, person, place, result,
scale, order})` (AND; place includes sub-places; `result`: a result of the main outcome, `"ongoing"`, `"none"`; the scale never changes
the order), `filterOptions` (only what the data holds),
`mainOutcome`, `emblemOf`, `momentEmblem`, `roleIn`, `sidesOf` (a person's sides in the order they joined them), `sideOf`, `sessionsOf`, `fateOf`, `tally`, `endings`,
`mentionOf`, `byFirst(order)`, `forEvent`/`forPerson`/`forSession`/`forPlace`/`forQuest`/`forArc`, and for the dashboard
`ongoing(model)`, `recent(model, n=3)` (dated battles only) and `pendingFates(model)` (contract v1.5) → `[{battleId, personId,
sideId, outcome, evidence, session, later: {eventId, session, text} | null, mention: {eventId, session} | null}]`: the
captured and escaped, without those whose `later` is `closed`; `evidence` falls back to where they left, then to the
battle's last moment. Whether it still holds is not recorded: word it "documented in session N", with `battles.personal.*`.

Universal search (`search.kind:"battle"`): name = title (both languages); own text = summary, context, participants'
names/aliases, places (with ancestors), status/result labels, "skirmish" for a minor one (the page never says "major battle", so nobody finds one by it); context = its events, quests and notes. `byNumber`: a session
number → the battles of that session; a bare number with no such session → the battles of that campaign day.

## Validation codes (`battles.<code>`)

Errors: `file-shape`, `no-id`, `duplicate-id`, `no-title`, `no-status`, `unknown-status`, `unknown-scale`, `unknown-result`,
`unknown-involvement`, `unknown-personal-outcome`, `unknown-role`, `unknown-certainty`, `unknown-event` (moment, evidence,
`later`, consequence/reward event), `duplicate-moment`, `unknown-person` (participant, reward recipient), `duplicate-participant`,
`no-side-id`, `duplicate-side-id`, `outcome-no-perspective`, `unknown-side`, `duplicate-perspective`,
`unknown-place` (`locationIds`), `later-no-text`, `participant-two-sides` (no recorded change), `change-not-moment`, `change-order`, `ongoing-with-outcome`.
Warnings: `no-moments` (an incomplete battle is allowed), `side-empty` (neither participants nor a label that says who they were), `outcome-no-evidence`, `fate-no-evidence` (someone
defeated, dead, captured or escaped without the event that says so), `evidence-before-battle`,
`later-before-outcome` (`later` is not after the event that ends the battle for them),
`participant-not-in-events` (a confirmed participant in none of its events, nor in their own `evidence` — the guard against
invented participants),
`unknown-field` (e.g. `hp`, `initiative`: out of scope). Translations: `i18n-unknown`, `i18n-length` (warnings).
Codes added beyond the plan: `unknown-certainty`, `duplicate-participant`, `no-side-id`.

## UI

- `#/battles` (tab only while `has(model)`; the URL always works and says «Todavía no hay enfrentamientos registrados.»):
  search field (`ui.findVm("battles")`, count, the reason line), a *Filtros* panel (session, character, place, result, and scale
  once the data holds both — visit state in `ui.local`, a count on the button, *Borrar filtros*), *Antiguos / Recientes
  primero*. The count names what the list is narrowed to ("1 de 2 enfrentamientos · Ayante"); with the panel folded, *Borrar
  filtros* stands beside it.
- The page is a desk (`.cc-page.is-desk`). Every battle is a tile lit from its emblem in the colour of its result
  (`.cc-bt-card.tone-<tone>`), in two densities (`ui.view`; the switch, `ui.density()`, in the heading's band). **Compact**: `ui.line`
  with the emblem in a medallion, the title, a quiet line of facts — each recorded result, "Escaramuza", the date or what bounds it,
  the place ("Templo de Sarenrae +2" when there are more than two, all of them for a screen reader and the mouse) —, how many
  ended it each way (`.cc-pip`, an emblem and a number, said whole to a screen reader) and the party's figures. **Detailed**
  (`.is-full`): the emblem large, the result in words, the first clause of the text and everyone as a figure under how they
  ended it.
- **Whose result it is.** The page's own party, named exactly as the page names it, with a victory, a defeat or a withdrawal reads
  «Victoria del grupo»; any other side keeps its name first: "Haftifaflmorhen: retirada" — a bare "Retirada" on the dragon's
  card read as the party's. Tones: ongoing → `active`, inconclusive → `undecided`, none → `other`, and every other result its own name.
  Fates have theirs too (`survived`, `died`, `captured`, `escaped`), never a quest's. `retreat`, `interrupted` and `escaped`
  share the cool ink: the warm orange is a deadline's.
- A skirmish says *Escaramuza* on its card (with a lesser title), its page's kicker, its rows and its search result; a battle
  needs no word.
- Without a date: "Fecha desconocida · a más tardar el Día 32" / "Date unknown · Day 32 at the latest" (it may have been
  fought that same day; "no antes del …" after a prelude, "entre …" with both) and "Conocido por la sesión 8" instead of a
  session it was fought in — on the page (linked to the event that bounds it, never to a calendar day) and the search result;
  a line, a card or a row says only what bounds it, and the whole phrase to a screen reader and the mouse.
- `#/<section>/battle/<id>`, in this order:
  - the **banner** (`ui.entryHead`, `.cc-bt-banner`): the result's emblem, kicker, title and every recorded result with the event that
    proves it (`.cc-bt-outs`); under it, the byline — when (linked to `#/chronicle/calendar/<dateKey>`, with the calendar's
    `labelFor` date when it is loaded), at which sessions (S13 on a phone, whole for a screen reader) and where, each after its own mark (`.cc-by`);
  - up to four **tabs** (`ui.tabs`), the open one in the address (`ENTRY_TABS.battle`: `#/battles/battle/<id>/sides`; the first
    has none), so another battle starts at its first; the strip is every entry's (`.cc-doctabs`, stuck under the bar), its counts from the battle. One part only = no tabs. The parts are all in the page, the others hidden:
    - *Desenlace*: *Al terminar el combate* (`endings`), a tray per outcome with its emblem, its word and how many; inside, each
      person a figure over their name (`ui.token`, with the outcome's mark for whoever did not simply survive), the event that tells
      it and their side when an outcome befell several; *N participantes conocidos*. Then *Qué se supo después*: the recorded
      `later` or only the last mention, apart, so that how the battle ended for somebody is never read as how they are. Then the text
      (`ui.more`). With nobody's outcome the tab is not there and the text stands above the parts;
    - *Bandos*: the first side against the others («vs»), side by side from 460 px of the entry's width; the neutral ones under them, dashed and
      labelled. A side without a recorded result says so, quietly, and nothing else: no defeat follows from another's victory. In
      each, the party's own first, then "Junto al grupo en este combate"; who joined, withdrew or changed side, and when; the notes
      about each one folded under *Qué hizo cada quien* when they are long (`NOTES_OPEN`);
    - *Desarrollo*: *Contexto* and the moments (`ui.beats` with `mark`: an emblem per role on the line). Over `FOLD_OVER` (8) moments in several
      sessions, each session is a closed fold naming its turning points and outcome; *Antes del combate* / *Después del combate*
      are folds of their own, open when nothing of the fight itself is recorded. The article is keyed by battle, so a fold
      never stays open on the next one. No internal index: `#anchors` belong to the router;
    - *Consecuencias*: a tile per consequence (stored, then "Según los acontecimientos") and per reward, in the record's words, each
      opening its event;
  - under the tabs, always: *Misiones* and *Arcos narrativos*, as tiles with their emblem (`ui.relRow({emblem})`).
  - Touch: on phones every link of the page gives 44 px and none lies over another's words (checked at 320, 375 and 390 px).
    A figure and its name are one link;
  - Length: at 375 and 1280 px the result and the first of its people are on the first screen, and at 375 px the hunt for
    Elías, the longest, takes at most 2,600 px as it opens (checked by the browser suite; 3,700 before the tabs).
- A character's page leads to their battles from its summary (`actions.character`): *Ver su combate* opens the only one, *Ver sus N
  combates* opens the section filtered by them (its own filter, so it is named, counted and cleared like any other; the old
  search and filters are dropped). The block with the detail is the *Combates* tab, a tile each.
- Blocks: character «Combates» (side(s), "En el combate: …", their note, then "Después: …" or "Última mención: …"), event «Parte de un
  enfrentamiento» (role), session, place (incl. sub-places: "en <lugar>"), quest «Enfrentamientos de esta misión», arc
  «Enfrentamientos de este arco». A row is the title over its facts, with the icons of the list, the results among them.
- `battles.personal.*` and `battles.fate.*` are the one wording of a person's outcome, in verbs ("Cayó en cautiverio"): no
  label supposes a gender. Other features reuse them.

## The shipped content (D8/D9, decided 2026-12-22)

The DM chose one battle for the whole hunt for Elías — the sniper at the temple, the duel by the stream and the clearing, which begins at `s14_08` —, Elías and Eskeliga one side, Hungar another; the dragon at Kraghammer kept; the imp at Ubu's feet and the siege of Dis left out (D9). The outcome is "victory" for the party (Hungar ash, Eskeliga in chains, Elías tied up, `s15_07`/`s15_11`). For Kraghammer the dragon is now linked on `s8_01` (`npcIds`), the event whose text says it was driven off (session 8's log names Haftifaflmorhen); Fungrim is on it by Mortis's memory in `s13_03` and the quest `the-fourteen` (approved 2026-12-23, C9), worded as a memory; who of the party fought there is still the DM's to say (U7), and its page says that it is not recorded.

Names written by ear carry their mark, «(?)», the first time a text says them (Hungar, Fungrim, Aldis). What a character
tells is told as theirs, and in the past, for it was said once: that Fungrim refused to kill Ereldra is his own word
(`s13_11`), that the dragon answers only as a distraction is Torog's (`s17_13`). The consequences and "Después: …" say what
the records tell of that day, in the past too; the moments' notes keep the timeline's present.

## Candidate content after session 17 (kept for reference)

Session 17 records no combat event and no fight: `s17_01` (the grey hands take Mortis — seen, not fought, like `s16_13`
already rejected), `s17_14` (a contested roll over page 666), `s17_06`/`s17_07` (play with the blink dog), `s17_17` (the
satyr) are not battles.

Every event and session log was read again in refinement round 2 (2026-12-24) for fights not catalogued:

| Candidate | Verdict |
|---|---|
| `s10_04` the imp at Ubu's feet (session 10's log: launched off a staff, finished with Toll the Dead) | The only other fight the party had on record. The DM left it out on 2026-12-22 (D9), before `scale: "minor"` existed: asked again, not loaded |
| `s13_10` the second imp, seized and charmed | already the hunt's prelude; nobody fights |
| `s13_11`, `s14_02`, `s14_05`, `s14_08`, `s15_01`–`s15_07` | one pursuit, the hunt (D8) |
| `s13_07`, `s13_08` the siege of Dis | seen by Ereldra's astral self; not the party's battle (D9) |
| `s16_13`, `s17_01` the grey hands; `s15_08`, `s17_14` contests of will and rolls; `s17_08` a staged quarrel; `s16_03` the spooked horse | not fights |
| `s14_04`, session 14's log: Ayante killed dwarves in a bar in Emon | told by Elías, in no recorded session: known by hearsay only |
| Session 14's log: Elías once shot out one of Haftifaflmorhen's eyes; session 11's: the dragon "twice" appeared | told, not recorded |
| `s2_01`–`s2_04` the disturbance at Greyskull Keep | its "damages" are mentioned, no fight is told |
