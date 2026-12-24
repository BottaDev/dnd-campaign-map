# Dashboard «Ahora» / Now — technical notes

Engineer-level detail of the campaign dashboard. Plan: `docs/plans/DASHBOARD_REFINEMENT.md`; contracts:
`docs/plans/SHARED_ARCHITECTURE.md` §12, v1.5 and v1.6. Where they differ, the code wins.

## Files

| File | Role |
|---|---|
| `js/chronicle-now.js` | `ChronicleNow`: pure module, registered with `ChronicleModel.use` (`id:"now"`, `order:50`; hooks `build`, `validate`) |
| `js/chronicle-now-view.js` | `ChronicleViews.register`: the section `now` |
| `locales/now.{en,es-AR}.js` | the `now` namespace (same keys in both; every key is used) |
| `css/now.css` | `.cc-now-*` styles, tokens only |
| `tests/now.test.js`, `tests/browser/now.mjs` | unit tests; browser suite (fixtures through `page.route`) |

Everything is derived when the page is drawn (`nowOf(model)`, cached per model). No file of its own, no priority, no next
step, no progress figure: none of them is recorded.

## Two optional fields

| Field | Meaning | Without it |
|---|---|---|
| `sessions.json` → `partyAt: [{characterIds[], locationId}]` | Where the log leaves each party member at the end of the session. One entry = one group; two entries with one place = there, but not together | The members' latest scenes: "last seen", never confirmed |
| `quests.json` → `protagonistIds[]` | Whose own goal the quest is (a subset of its `characterIds`) | The only member the quest names, if there is just one |

`build` reads them from the raw files into `model.now = { partyAt: Map(session → [{placeId, characterIds}]), protagonists:
Map(questId → ids) }`, skipping what is wrong; the base entities get nothing. Only the latest session's `partyAt` is ever
read, so an old one cannot go stale. No text, so nothing to translate. `validate` reports, as errors:

| Code | When |
|---|---|
| `now.party-at-shape` | not an array of `{characterIds, locationId}`, or an entry without members |
| `now.party-at-place` | unknown or missing place |
| `now.party-at-person` | not a party member, or listed twice |
| `now.protagonist-unknown` | not an array, or not a party member |
| `now.protagonist-not-named` | not in the quest's `characterIds` |

The Taller has no form for them; it keeps both through an edit and reports the edit that breaks one.

## Where the party is — `membersOf`, `groupState`

Two members share a group only when the log says so (same `partyAt` entry) or their latest scene is the **same event** of
the latest session. Having been last seen in the same place is not enough. Equal or nested places (a temple in its city)
count as one place, which goes by the widest. A member who is not in the latest session, or whose latest scene has no
place, is `unknown` for the group; their card still says when and where they were last seen.

| State | When | Text (es-AR) |
|---|---|---|
| `together` | one group holds everyone | *Vistos juntos por última vez en …* · with `partyAt`: *Reunidos en …* |
| `samePlace` | one place, separate groups | *Mismo lugar (…), escenas distintas; no consta que sigan juntos* · with `partyAt`: *… en grupos separados* |
| `partial` | several places, one holds more than half the party | *Separados en parte* + who is where |
| `several` | several places, none does | *Separados, en N lugares* + who is where |
| `unknown` | nobody placed, or one place and somebody missing | *No consta dónde están todos* + who is where, and who is missing |

Who is where = a line for each place, by its name: *La forja de Tyr: Sorfon*. A group is named as one (*Ereldra y Mortis*);
several groups in one place are told apart by a dot and said to be so, never together: *Ereldra · Mortis, por separado* by
the log, *…, en escenas distintas* by their latest scenes.

`confirmed` = every placed member comes from `partyAt`. The line under the state says which it is (*Según sus últimas
escenas* / *Como los deja el registro*), and so does each card (*Último lugar* / *Al cierre*).

## Whose quest — `questRole(model, quest, pcId)`

The first that applies: `personal` (its recorded protagonist, else the only member it names) · `group` (it names the whole
party) · `direct` (named with some others) · `secondary` (not named, in one of its events without the whole party) ·
`incidental` (not named, only in events where everyone was) · `null`. Cards show the first and the third; the block
*Misiones del grupo* shows the active quests that are on no card. The last two are not shown anywhere on the dashboard.

On a card a `direct` quest reads in one of two ways (`shared[].theirs`): *Compartido con …* when no protagonist is recorded,
*En un objetivo de …* when it is recorded as somebody else's own goal and only names this member too.

## The page, in order

What is true now comes first, what already happened after it, the longer lists last. One rule keeps it short: **a card
carries what is a member's own; the blocks list the rest, once.**

1. **Situación actual** — the calendar's current date (day number first, linked to that day of the calendar; what the log
   recorded, when it differs) and the party's state.
2. **Compromisos abiertos** — every open commitment (`deadlines`), overdue first, in the calendar's order and words, also when
   nobody is recorded as answering for it (*No consta quién responde*). What the latest session settled, in one line.
   No commitments = no block: it never says that there are none.
3. **Última sesión** — its number and title, the closing line of its log, and where to read on: session, recap.
4. **El grupo** — a card each: place; *Situación actual* (the log's active effects naming that member **alone**, by name or
   alias); all their commitments (`responsibleIds`: being named in one is not owing it); their personal
   goals, the shared ones and those of somebody else that name them; own arcs (as protagonist); and last, under a line, their
   latest scene, which is already past.
5. **Para recordar** — the active effects that name nobody, or several members: the party's own situation.
6. **Objetivos registrados** — `objectives` of active quests, only when recorded (none is today).
7. **Misiones del grupo**, latest update first · 8. **Historias abiertas**: active arcs that are no member's own.
9. **Secuelas de combates** — battles under way, and captured or escaped people with a recorded situation since
   (`later`), linked to the event that tells it. A past result alone is history and stays in the battle log. Its heading says,
   folded too, what came of them (`fateCounts`), as documented: *2 cayeron en cautiverio, 1 escapó*.

No list is cut short: each heading (2, 6 to 8) says how many it holds and all of them are there; quests and arcs end with a
link to the whole section. Where the page is wide enough, 2 stands beside 3, and 6–7 beside 8–9.

### Commitments that go together

`deadlines` is `peer("calendar").groupCommitments` over the open commitments, late ones first — the only grouping there is; a
calendar without it gives one row each. A group of several is a `<details>`, folded: its title (*Lo que exige Ashardalon*), how
many, who answers for them, when, and the title of each can be read as it is. Open, a row each — its page, its state — under
who demands them and the event that set them. What is said of the group is only what all of them share: `ownerIds` always
(whoever is recorded as responsible; nobody when nobody is), the deadline and the event when `sameDue` and `sourceId` say
so; where they differ each says its own, folded or not, so a late one is never hidden. A card gives the group by its
name and count, names the late ones, and opens in place to the member's own.

### What can be pressed

Everything is a target of 44 px or more on a phone, and none reaches into its neighbour's. On a card, whatever leads to one
page is a tile (`.is-tile`): its label over its title, two side by side, and the whole of it the link. A cut text is one
button, all of it; once open, its label has a row of its own, and so does each link.

### What folds

| What | At first |
|---|---|
| A group of commitments | folded, with every title in sight |
| Blocks 6–9 (`<details>` whose summary is the block's heading and count; for battles, how each one ended) | folded on phones, open from 720 px |
| A text of the log longer than 130 characters (260 for the closing line from 720 px), or several about one member | cut to three lines; its label is a button (`aria-expanded`) that opens all of it in place, and covers all of it: nothing else in a cut text can be pressed |

What the reader opens or folds is kept for the visit in `ui.local.open` (by key), across entries, sections and languages.

## What it reads from the others (only through `ChronicleModel.peer`)

| Feature | Used | When it is missing |
|---|---|---|
| calendar | `currentDate`, `dateInfo` (else `labelFor`), `dateKey`, `openCommitments`, `groupCommitments`, `commitmentState` (`display`, `label`, `tone`, `dueText`, `leftText`), `settledIn`; its strings `calendar.dueUnknown`, `whoUnknown`, `groupCount`, `imposedBy`, `setBy` | the latest dated event's day; no commitments |
| arcs | `activeArcs`, `roleOf` | no arcs |
| battles | `ongoing`, `pendingFates` (`later`, `mention`) | no block |

The words for a deadline or a fate belong to those features (`calendar.*`, `battles.personal.*`, `battles.fate.*`): never re-worded here.
They are whole sentences, so the rows join them with plain spaces and wrap (`ui.metaLine` would keep each in one piece).

## When a session is added

Moves by itself: date, group, scenes, closing line, effects, order of quests, arcs' latest update, time left. Logged
before its events, everyone is "not recorded" for the group and the cards say as of which session. Kept by hand, and so able
to go stale: quest `status` and `characterIds`/`protagonistIds`, commitment and arc `status`, a battle's `later` (when the
person appears in a later session, the row says so).

## Tests

`tests/now.test.js`: stand-in peers with and without the v1.5 and v1.6 additions; the real campaign (every effect once, every
quest on a card or below, Ashardalon's demands one group); groups whose deadlines or sources differ; the group after
each recorded session and every state on small fixtures; roles of the real active quests; each `now.*` code both ways; the
Taller. `tests/browser/now.mjs`: order of the blocks, texts, size of the page (with the tests' frozen campaign, in Spanish, ≤ 1900 px at
1280 and ≤ 2150 px at 375; the published one, with more arcs and commitments, measured about 2,090 and 2,310 px on 2026-12-24), what folds and what opens in place, beside an entry, keyboard, `partyAt`, who is where at 320 px, a
session without events, both languages, and on phones the area that really answers for each link and button.
