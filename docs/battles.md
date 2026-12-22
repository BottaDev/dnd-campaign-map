# Battle log «Combates» — technical notes

> Folded into the shared documentation at integration ([features](features.md#battle-log), [data model](data-model.md#battlesjson--the-battle-log), [architecture](architecture.md#campaign-features-extensions), [development](development.md#tests)); kept for the engineer-level detail. Where they differ, the shared docs and the code win.

For the Technical Lead to fold into `docs/data-model.md`, `docs/features.md`, `docs/architecture.md` and `CLAUDE.md` at
integration. Plan: `docs/plans/BATTLE_LOG_PLAN.md`; contracts: `docs/plans/SHARED_ARCHITECTURE.md` §12.

## Files

| File | Role |
|---|---|
| `js/chronicle-battles.js` | `ChronicleBattles`: pure module, registered with `ChronicleModel.use` (`id:"battles"`, `order:30`, `files:["battles"]`, `kinds.battle`) |
| `js/chronicle-battles-view.js` | `ChronicleViews.register`: the section, the `battle` detail, blocks on character/event/session/place pages, `searchRow` |
| `locales/battles.{en,es-AR}.js` | the `battles` namespace (same keys in both) |
| `css/battles.css` | `.cc-bt-*` styles, tokens only |
| `tests/battles.test.js`, `tests/browser/battles.mjs` | unit tests on fixtures; browser suite (fixtures through `page.route`) |
| `data/battles.json` | two battles, as the DM decided (D8/D9): `hunt-for-elias`, `kraghammer-dragon` |

## Data — `data/battles.json` (optional; 404 = no battles)

An array, English, `id` first, 2-space pretty JSON. A battle stores only what its events cannot say.

```json
{
  "id": "battle-in-the-clearing", "title": "…", "status": "finished",
  "summary": "…", "context": "…",
  "sides": [
    { "id": "party", "label": "…", "note": "…", "participants": [
      { "id": "ereldra", "involvement": "confirmed", "outcome": "survived" },
      { "id": "locus", "joinedAt": "s15_01" },
      { "id": "aldis", "leftAt": "s14_08" } ] },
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
| participant `involvement` | `confirmed` (default) · `indirect` · `unknown` |
| participant `outcome` | `survived` · `defeated` · `dead` · `captured` · `escaped` · `unknown` (default) |
| participant `joinedAt` / `leftAt` | event ids among the battle's moments; a side change = the same person on two sides, `leftAt` on the first before `joinedAt` on the next |
| moment `role` | `prelude` · `start` · `join` · `action` · `turn` · `revelation` · `outcome` · `aftermath` — prelude and aftermath are context: they do not date, place or session the battle |
| moment `certainty` | `confirmed` (default) · `suspected` (`ChronicleModel.CERTAINTY`) |
| `outcomes[]` | `{side, result, note?, evidence?}` — `side` required (every result has a perspective); first = main; `result`: `victory` · `defeat` · `retreat` · `interrupted` · `inconclusive` · `ambiguous`; none while `ongoing` |

Sides are per battle and never relation edges. Spanish: `battles` in `data/i18n/es-AR.json`, keyed by id —
`title`, `summary`, `context`, `sides[i].label/note`, `sides[i].participants[j].note`, `moments[i].note`,
`outcomes[i].note`, `consequences[i].text`, `rewards[i].text` — positional in the file's order (moments are sorted after
the overlay, so a note follows its moment), arrays used only when as long as the English (`ctx.textsOf`).

## Model

`build()` writes `model.battles` (story order: first core event; event-less last) and `model.battleById`. Per battle:
`title`/`titleEn`, `status`, `statusTone`, `summary`, `context`, `sides[{id,label,ownLabel,neutral,note,participants[{personId,
involvement,outcome,joinedAt,leftAt,evidence,note}],personIds}]` (a side without a label is named by its people),
`moments[{eventId,role,note,certainty}]` sorted by `chronoIndex`, `outcomes[{side,result,tone,note,evidence}]`,
`consequences`, `rewards`, `eventIds`, `coreEventIds`, `sessionNos`, `placeIds` (core events' places), `allPlaceIds`
(+ ancestors), `days` (recorded `campaignDay`s), `when` (the calendar's `spanOf(model, coreEventIds)` when loaded, else
`null` — never computed here), `questIds`, `arcIds` (from core events' `arcIds`, only arcs in `model.arcById`), `personIds`,
`pcIds`, `first`/`last` (chronoIndex), `eventConsequences` (the events' own `consequences[]` with their source), and the
search fields `name`, `nameEn`, `nameKeys`, `searchText`, `contextText`, `find`, `findText`.

Build is tolerant (what the validator reports as an error is skipped; the page never breaks). Reverse indexes — ordinary
enumerable properties, set only on entities that have battles (absent = none; read them as `x.battleIds || []`):
`event.battleIds` (every moment, context too), `person.battleIds`, `session.battleIds` (core sessions), `place.battleIds`
(core places and every place they lie in).

Soft dependencies: the calendar through `ChronicleModel.peer("calendar")` (contract v1.3; `ChronicleBattles.calendar()`),
the same in the page and in Node — never required from here; no calendar, a calendar without `spanOf`, or one that
throws leaves `when` null. Arcs through `ev.arcIds` / `model.arcById` only.

API: `STATUS`, `RESULTS` (result → tone), `INVOLVEMENT`, `PERSONAL_OUTCOMES`, `MOMENT_ROLES`, `CORE_ROLES`, `FIELDS`;
`has`, `all`, `find(model, q)` (`findIn`; a number = that session), `list(model, {query, session, person, place, result,
order})` (AND; place includes sub-places; `result`: a result of the main outcome, `"ongoing"`, `"none"`), `filterOptions`,
`mainOutcome`, `roleIn`, `sidesOf`, `sideOf`, `byFirst(order)`, `forEvent`/`forPerson`/`forSession`/`forPlace`, and for the
dashboard `ongoing(model)`, `pendingFates(model)` → `[{battleId, personId, sideId, outcome, evidence, session}]` (captured /
escaped; whether still so is not recorded — word it "documented in session N"), `recent(model, n=3)`.

Universal search (`search.kind:"battle"`): name = title (both languages); own text = summary, context, participants'
names/aliases, places (with ancestors), status/result labels; context = its events, quests and notes. `byNumber`: a session
number → the battles of that session; a bare number with no such session → the battles of that campaign day.

## Validation codes (`battles.<code>`)

Errors: `file-shape`, `no-id`, `duplicate-id`, `no-title`, `no-status`, `unknown-status`, `unknown-result`,
`unknown-involvement`, `unknown-personal-outcome`, `unknown-role`, `unknown-certainty`, `unknown-event` (moment, evidence,
consequence/reward event), `duplicate-moment`, `unknown-person` (participant, reward recipient), `duplicate-participant`,
`no-side-id`, `duplicate-side-id`, `outcome-no-perspective`, `unknown-side`, `duplicate-perspective`,
`participant-two-sides` (no recorded change), `change-not-moment`, `change-order`, `ongoing-with-outcome`.
Warnings: `no-moments` (an incomplete battle is allowed), `side-empty`, `outcome-no-evidence`, `evidence-before-battle`,
`participant-not-in-events` (a confirmed participant in none of its events — the guard against invented participants),
`unknown-field` (e.g. `hp`, `initiative`: out of scope). Translations: `i18n-unknown`, `i18n-length` (warnings).
Codes added beyond the plan: `unknown-certainty`, `duplicate-participant`, `no-side-id`.

## UI

- `#/battles` (tab only while `has(model)`; the URL always works and says «Todavía no hay enfrentamientos registrados.»):
  search field (`ui.findVm("battles")`, count, the reason line), a *Filtros* panel (session, character, result, place — visit
  state in `ui.local`, a count on the button, *Borrar filtros*), *Más antiguos / Más recientes primero*. Cards reuse
  `.cc-qcard` with the verdict's tone: ongoing → `active`, victory → `done`, defeat → `failed`, retreat/interrupted →
  `pending`, inconclusive/ambiguous/none → `other`; the badge always names the side ("Victoria — para …").
- `#/<section>/battle/<id>`: kicker, title, byline (days — linked to `#/chronicle/calendar/<dateKey>` with the calendar's
  date when it is loaded — sessions, places), verdict, summary, *Contexto*, *Bandos* (one `section` per side, person chips
  whose second line is involvement · own fate · joined/left in which event; neutral sides dashed), *Desarrollo*
  (`ui.beats`, grouped by session; prelude/aftermath folded), *Resultado*, *Consecuencias* (stored, then "Según los
  acontecimientos"), *Recompensas*, *Misiones*, *Arcos narrativos* (`ui.entityRow("arc", …)` when arcs are loaded).
- Blocks: character «Combates» (side(s), own fate, verdict), event «Parte de un enfrentamiento» (role), session, place (incl.
  sub-places: "en <lugar>").

## The shipped content (D8/D9, decided 2026-12-22)

The DM chose one battle for the whole hunt for Elías — the sniper at the temple, the duel by the stream and the clearing, which begins at `s14_08` —, Elías and Eskeliga one side, Hungar another; the dragon at Kraghammer kept; the imp at Ubu's feet and the siege of Dis left out. The outcome is "victory" for the party (Hungar ash, Eskeliga in chains, Elías tied up, `s15_07`/`s15_11`). For Kraghammer the dragon is now linked on `s8_01` (`npcIds`), the event whose text says it was driven off (session 8's log names Haftifaflmorhen); Fungrim's part, known only from Mortis's memory in `s13_03`, is left out.

## Candidate content after session 17 (kept for reference)

Session 17 records no combat event and no fight: `s17_01` (the grey hands take Mortis — seen, not fought, like `s16_13`
already rejected), `s17_14` (a contested roll over page 666), `s17_06`/`s17_07` (play with the blink dog), `s17_17` (the
satyr) are not battles. The plan's six candidates are unchanged.
