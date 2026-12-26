# Dashboard «Ahora» / Now — technical notes

Engineer-level detail of the campaign dashboard. Plans: `docs/plans/DASHBOARD_REFINEMENT.md` and, for how it looks
now, `docs/plans/UI_UX_REDESIGN_PLAN.md`; its criteria (AC-20 to AC-27): `docs/qa/UI_UX_AUDIT.md`; contracts:
`docs/plans/SHARED_ARCHITECTURE.md` §12, v1.5 and v1.6. Where they differ, the code wins.

## Files

| File | Role |
|---|---|
| `js/chronicle-now.js` | `ChronicleNow`: pure module, registered with `ChronicleModel.use` (`id:"now"`, `order:50`; hooks `build`, `validate`; `api`: `questRole`, `questOwner`) |
| `js/chronicle-now-view.js` | `ChronicleViews.register`: the section `now` |
| `locales/now.{en,es-AR}.js` | the `now` namespace (same keys in both; every key is used) |
| `css/now.css` | `.cc-now-*`: only the arrangement, tokens only. The head, plates, folds, rows and deadlines are the shared pieces of `css/base.css` (`docs/DESIGN_SYSTEM.md`) |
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

| State | When | Text (es-AR), beside the party's name |
|---|---|---|
| `together` | one group holds everyone | *Vistos juntos por última vez* · with `partyAt`: *Reunidos* |
| `samePlace` | one place, separate groups | *Mismo lugar, escenas distintas; no consta que sigan juntos* · with `partyAt`: *Mismo lugar, en grupos separados* |
| `partial` | several places, one holds more than half the party | *Separados en parte* |
| `several` | several places, none does | *Separados, en N lugares* |
| `unknown` | nobody placed, or one place and somebody missing | *No consta dónde están todos* · nobody placed: *No consta dónde está el grupo* |

Who is where is drawn, not told: each place is a heading, said once, over the cards of whoever is there. Several groups in
one place are told apart beside its name and never said to be together: *por separado* by the log, *en escenas distintas* by
their latest scenes; with a group of more than one, by name too (*Ereldra y Sorfon · Mortis, por separado*). Whoever the
latest session does not place is under *Sin lugar registrado en la sesión N*, and their card says where they were last seen.

`confirmed` = every placed member comes from `partyAt`. The line after the state says which it is (*Según sus últimas
escenas* / *Como los deja el registro*); not confirmed, each place says *Último lugar* too.

## Whose quest — `questRole(model, quest, pcId)`, `questOwner(model, quest)`

The first that applies: `personal` (its recorded protagonist, else the only member it names) · `group` (it names the whole
party) · `direct` (named with some others) · `secondary` (not named, in one of its events without the whole party) ·
`incidental` (not named, only in events where everyone was) · `null`. Cards show the first and the third; the block
*Misiones del grupo* shows the active quests that are on no card. The last two are not shown anywhere on the dashboard.

`questOwner` says it once for the whole quest, whatever its status: `{ kind: "personal" | "group" | "named", ids }`, or `null`
when it names no member. Both are the feature's `api`: other sections read them through `ChronicleModel.peer("now")`.

On a card a `direct` quest reads in one of two ways (`shared[].theirs`): *Compartido con …* when no protagonist is recorded,
*En un objetivo de …* when it is recorded as somebody else's own goal and only names this member too.

## The page, in order

What is most urgent comes first, then how the party stands, then what happened, the longer lists last. Two rules keep it
short: **a card carries what is a member's own, the blocks list the rest once**; and, with everything folded, **each place and
each commitment is named once**.

The head: the calendar's current date (day number first, linked to that day of the calendar; what the log recorded, when it
differs) and through which session all of this holds.

1. **Compromisos abiertos** — every open commitment (`deadlines`), overdue first, in the calendar's order and words. Those with
   a recorded deadline are plates whose first line is the deadline, with its icon and every qualification it has; the rest
   are a quiet list, *Sin plazo conocido*, also when nobody is recorded as answering for them (*No consta quién responde*).
   What the latest session settled, in one line. No commitments = no block: it never says that there are none.
2. **Bund Der Vier** — how the party stands, then a card each, by places. A card shut says how the member stands (the log's
   active effects naming them **alone**, by name or alias; else their latest scene), what of theirs is late, and how much more
   it holds (*5 compromisos · 3 misiones · 1 arco*). Open, all of it: those effects with their source; every commitment
   (`responsibleIds`: being named in one is not owing it); their personal goals, the shared ones and those of somebody else
   that name them; own arcs (as protagonist); and last their latest scene, which is already past.
3. **Para recordar** — the active effects that name nobody, or several members: the party's own situation.
4. **Última sesión** — its number and title, the closing line of its log, and where to read on: session, recap.
5. **Objetivos registrados** — `objectives` of active quests, only when recorded (none is today).
6. **Misiones del grupo**, latest update first · 7. **Historias abiertas**: active arcs that are no member's own.
8. **Secuelas de combates** — battles under way, and captured or escaped people with a recorded situation since
   (`later`), linked to the event that tells it. A past result alone is history and stays in the battle log. Its heading says,
   folded too, what came of them (`fateCounts`), as documented: *2 cayeron en cautiverio, 1 escapó*.

No list is cut short: each heading says how many it holds and all of them are there; quests and arcs end with a link to the
whole section.

The columns follow the page's width, not the screen's (`@container page`): from 760 px the undated stand beside the dated,
and 3–4 beside 5–6; from 1100 px the four cards are one row. On a wide screen (`ui.isWide`), when both have something, 7
goes on under 3–4 and 8 under 5–6 instead of opening a row of their own, so that a short list leaves no hole; there the
order of the markup is each column read down, as it is seen.

### Commitments that go together

`deadlines` is `peer("calendar").groupCommitments` over the open commitments, late ones first — the only grouping there is; a
calendar without it gives one row each. A group of several is a `<details>`. Folded, its deadline, its title (*Lo que exige
Ashardalon*), how many, who answers for them and the title of each can be read as they are. Open, a row each, to its page,
over who demands them and the event that set them. What is said of the group is only what all of them share: `ownerIds`
always (whoever is recorded as responsible; nobody when nobody is), the deadline and the event when `sameDue` and `sourceId`
say so; where they differ each says its own, folded or not, so a late one is never hidden. A group with a deadline on any of
its commitments is with the dated ones; the commitments of a group with none are listed one by one with the undated.

### What can be pressed

Everything is a target of 44 px or more on a phone, and none reaches into its neighbour's, except a link inside a sentence.
A plate or a row that leads to one page is a link, all of it. A member's card is the button that opens the rest under it,
all of it but the portrait and the name, which lead to the character.

### What folds

| What | At first |
|---|---|
| A group of commitments | open from 720 px; folded on phones, with every title in sight |
| *Sin plazo conocido* | open from 720 px; folded on phones, with how many, unless nothing has a deadline |
| Blocks 5–8 (their summary is the heading, with its count or, for battles, how each one ended) | open from 720 px, folded on phones |
| A member's card | shut: how they stand, cut to what fits, and what more it holds |
| The closing line, on phones, when longer than 130 characters | cut to three lines; its label is a button (`aria-expanded`) that opens all of it in place |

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
each recorded session and every state on small fixtures; roles of the real active quests and whose each one is; each `now.*`
code both ways; the Taller.

`tests/browser/now.mjs`, on the tests' frozen campaign and on fixtures: order of the blocks and texts; the first screen; each
place and commitment once when folded, and a link to everything it is made of when open; every width from 320 to 1920 px in
both languages, open and shut (rows of cards, columns that end together, nothing wider than its page, 44 px targets measured
as the area that really answers); few records and many deadlines; one feature not loaded; what folds and what opens in place;
beside an entry; keyboard; `partyAt` and who is where at 320 px; a session without events.

The page's length is held in screens, as its criterion is written (AC-25): at most 2 on a computer and 2.3 on a phone, as it
opens. Measured on the frozen campaign, in Spanish, on 2026-12-25: 1265 px at 1280×820 (1.5) and 1627 px at 375×812 (2.0).
