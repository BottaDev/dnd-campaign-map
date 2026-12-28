# Dashboard «Ahora» / Now — technical notes

Engineer-level detail of the campaign dashboard. Plans: `docs/plans/DASHBOARD_REFINEMENT.md` and, for how it looks
now, `docs/plans/UX_IMPLEMENTATION_PLAN.md`; its criteria (AC-20 to AC-27): `docs/qa/UI_UX_AUDIT.md`; contracts:
`docs/plans/SHARED_ARCHITECTURE.md` §12, v1.5 and v1.6. Where they differ, the code wins.

## Files

| File | Role |
|---|---|
| `js/chronicle-now.js` | `ChronicleNow`: pure module, registered with `ChronicleModel.use` (`id:"now"`, `order:50`; hooks `build`, `validate`; `api`: `questRole`, `questOwner`, `memberOf`, `lastOf`, `castOf`, `castFilter`, `castOptions`) |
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
| `several` | several places, none does | *Separados, en N lugares*; on screen *En N lugares*, whole for a screen reader and in its title |
| `unknown` | nobody placed, or one place and somebody missing | *No consta dónde están todos* · nobody placed: *No consta dónde está el grupo* |

Who is where is said on each member's card, under their name, and the cards of those in one place stand side by side. Several
groups in one place are told apart there and never said to be together: *por separado* by the log, *en escenas distintas* by
their latest scenes; a group of more than one, by name (*con Mortis*). Whoever the latest session does not place is said to be
so before the last place known (*Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): …*).

`confirmed` = every placed member comes from `partyAt`. Confirmed, the source of the state is only for screen readers (the
head already names the session); not confirmed, a line says it (*Según sus últimas escenas*) and each place, *Último lugar*.

## Whose quest — `questRole(model, quest, pcId)`, `questOwner(model, quest)`

The first that applies: `personal` (its recorded protagonist, else the only member it names) · `group` (it names the whole
party) · `direct` (named with some others) · `secondary` (not named, in one of its events without the whole party) ·
`incidental` (not named, only in events where everyone was) · `null`. Cards show the first and the third; the block
*Misiones del grupo* shows the active quests that are on no card. The last two are not shown anywhere on the dashboard.

`questOwner` says it once for the whole quest, whatever its status: `{ kind: "personal" | "group" | "named", ids }`, or `null`
when it names no member. Both are the feature's `api`: other sections read them through `ChronicleModel.peer("now")`.

On a card a `direct` quest reads in one of two ways (`shared[].theirs`): *Compartido con …* when no protagonist is recorded,
*En un objetivo de …* when it is recorded as somebody else's own goal and only names this member too. The latter goes last on
the card and is never in the number: `questIds` = their goals and the shared ones, the same quests as *De quién* finds in Quests.

## The page, in order

A situation panel: what is most urgent, how the party stands, what happened; the longer lists last and folded. Two rules keep
it short: **a card carries what is a member's own, the blocks list the rest once**; and **what a line shortens is whole one
step away** — opened in place, on the entry's page and in the accessible name.

The head: the calendar's current date (day number first, linked to that day of the calendar), what the log wrote for it, quiet,
when it differs, and the session all of this holds through.

**The counters** — *Compromisos*, *Misiones*, *Arcos*, *En el mapa*: an icon, a number and a word, each the way to exactly what it
counts: the open commitments (moves the focus to block 1), the active quests, the arcs under way, the places marked on the map
(`now.spots`, one per position: not the Places section's entries). No filter changes a number, and `ui.linkTo(section, want)`
clears the search and the filters left at its destination; it is an ordinary link, so in a new tab nothing changes here. One
whose feature is absent, or that has none, is left out. On a phone what the log wrote of the date goes with its link (title and
screen reader).

1. **What has a deadline** (`deadlines`), overdue first, in the calendar's order: never folded. Each group is one block that says
   once who demands it, the deadline in few words with every doubt (`ui.dueFact`: *≈ Día 41 · hora no registrada*) and, as
   portraits, who answers for it; under it a row for each thing owed: its own icon (`c.icon`), its name, the link to its page.
   They are records, not a to-do list: nothing can be ticked. What the latest session settled, in one line. No commitments = no
   block: it never says that there are none.
2. **Sin plazo** (`someday`; *Sin plazo conocido* for a screen reader) — the next line, with its count: the open commitments whose deadline is not recorded, so
   that both together add up to the counter. Said once, here: nothing above points to it. When none has a deadline they stand in
   block 1, unfolded.
3. **Bund Der Vier** — how the party stands, then a card each: portrait, name, class (`M.classOf`), place, the first clause of
   the log's active effect that names them **alone** (`M.firstClause`; else their latest scene), what of theirs is late, and how
   much more it holds as counters. Open, all of it: those effects whole with their source; every commitment (`responsibleIds`:
   being named in one is not owing it); their personal goals, the shared ones and those of somebody else that name them; own
   arcs (as protagonist); the place and the latest scene.
4. **Para recordar** — the active effects that name nobody, or several members: the party's own situation, as recorded.
5. **Última sesión** — its number, title, date played, events and the last long rest (`rest`, from the session's `ig.rest`: the
   moon and its day; the log's whole sentence for a screen reader and in the tooltip, and on the session's page); how its log
   closes, on opening; the recap.
6. **Objetivos registrados** (`objectives` of active quests; none is today) · 7. **Misiones del grupo**, latest update first ·
   8. **Historias abiertas**: active arcs that are no member's own.
9. **Secuelas de combates** — battles under way, and captured or escaped people with a recorded situation since
   (`later`), linked to the event that tells it. A past result alone is history and stays in the battle log. Its heading says,
   folded too, what came of them (`fateCounts`), as documented: *2 cayeron en cautiverio, 1 escapó*.

No list is cut short: each heading says how many it holds and all of them are there; quests and arcs end with a link to the
whole section.

The columns follow the page's width, not the screen's (`@container page`): from 760 px blocks 4 and 5 stand side by side and
6–9 in two columns; the cards go two by two from 480 px, and four in a row from 1000 px.

### Commitments that go together

`deadlines` is `peer("calendar").groupCommitments` over the open commitments, late ones first — the only grouping there is; a
calendar without it gives one row each. What is said of the group is only what all of them share: `ownerIds` always (whoever is
recorded as responsible; nobody when nobody is), the deadline when `sameDue` says so; where they differ each says its own, so a
late one is never hidden. A group with a deadline on any of its commitments is with the dated ones; the commitments of a group
with none are listed one by one with the undated.

### What can be pressed

Everything is a target of 44 px or more on a phone, and none reaches into its neighbour's, except a link inside a sentence.
A row that leads to one page is a link, all of it. A member's card is the button that opens the rest under it, all of it but
the portrait and the name, which lead to the character.

### What folds

| What | At first |
|---|---|
| What has a deadline | never folded |
| Blocks 2 and 6–9 (their summary is the heading, with its count or, for battles, how each one ended) | open from 720 px, folded on phones |
| A member's card | shut: how they stand, in its first clause, and how much more it holds |
| How the latest session ended | shut: its label is a button (`aria-expanded`) that opens it in place |

What the reader opens or folds is kept for the visit in `ui.local.open` (by key), across entries, sections and languages.

## What it reads from the others (only through `ChronicleModel.peer`)

| Feature | Used | When it is missing |
|---|---|---|
| calendar | `currentDate`, `dateInfo` (else `labelFor`), `dateKey`, `openCommitments`, `groupCommitments`, `commitmentState` (`display`, `label`, `tone`, `dueText`, `leftText`), `settledIn`; a commitment's `icon`; its strings `calendar.dueUnknown`, `whoUnknown`, `imposedBy`, `responsible`, `recordedAs` | the latest dated event's day; no commitments |
| arcs | `activeArcs`, `roleOf` | no arcs |
| battles | `ongoing`, `pendingFates` (`later`, `mention`) | no block |

The words for a deadline or a fate belong to those features (`calendar.*`, `battles.personal.*`, `battles.fate.*`): never re-worded here.
They are whole sentences, so the rows join them with plain spaces and wrap (`ui.metaLine` would keep each in one piece).

## The cast — `castOf`, `castFilter`, `castOptions`, `memberOf`, `lastOf`

What the Characters section lists and filters (`index.html`, `_buildPeople`) is gathered here, because it crosses features: one
record per character, cached per model, nothing written on the people.

| Field | What it is |
|---|---|
| `kind` | `party`, or the character's recorded category |
| `ties[{id, labels, suspected}]` | the party members they have a recorded relation with, in the log's words; `suspected` when no tie between the two is confirmed; a refuted one is no tie |
| `fates[{battleId, fate, session, later}]` | how they ended each battle that records it (`peer("battles").fateOf`), in story order; `later` = what was documented after it, always shown beside a death |
| `inLast` | the latest session with a log **names** them — an event's `npcIds` are everyone it names, there or not —: *Mención en la sesión 17*. Never "present", "alive" nor "active": nobody records that |
| `commitmentIds` | the open commitments that name them |

`castFilter(model, {kind, tie, fate, now}, ids?)` = who meets all of them, among a search's matches when given;
`castOptions(model, filters, ids?)` = what each filter offers with the others as they stand: only values that match somebody,
each with how many (the one chosen stays, to be taken back). `memberOf(model, id)` = a party member's record in `nowOf`, for
their counters in Characters, the index of their page and its first block: one source, so the same number stands beside the same
icon everywhere. `lastOf(model, id)` = the last the records say of somebody, `{eventId, session, present, placeId}`: a party member
was in their latest event, and has its place (*Última escena*); anyone else is only named by it, and never gets a place from it
(*Última mención*) — or by the log of a later session, which is then the last word (`eventId` null). Without this feature Characters has its list and search, no
filters.

## When a session is added

Moves by itself: date, group, scenes, closing line, effects, order of quests, arcs' latest update, time left. Logged
before its events, everyone is "not recorded" for the group and the cards say as of which session. Kept by hand, and so able
to go stale: quest `status` and `characterIds`/`protagonistIds`, commitment and arc `status`, a battle's `later` (when the
person appears in a later session, the row says so).

## Tests

`tests/now.test.js`: stand-in peers with and without the v1.5 and v1.6 additions; the real campaign (every effect once, every
quest on a card or below, Ashardalon's demands one group); groups whose deadlines or sources differ; the group after
each recorded session and every state on small fixtures; the cast, its filters and its options, with and without the other features; roles of the real active quests and whose each one is; each `now.*`
code both ways; the Taller.

`tests/browser/now.mjs`, on the tests' frozen campaign and on fixtures: the order of the blocks, the counters against their
destinations; the first screen; each dated commitment once, with its icon; every width from 320 to 1920 px in both languages,
open and shut (rows of cards, nothing cut nor wider than its page, 44 px targets measured as the area that really answers, the
height of the head, the counters and the cards); few records and many deadlines; one feature not loaded; what folds and what
opens in place; beside an entry; keyboard; `partyAt` and who is where at 320 px; a session without events. The filters are
tested on the page in `tests/browser/smoke.mjs` (*characters · filters*).

The page's length is held in screens, as its criterion is written (AC-25): at most 2 on a computer and 2.3 on a phone, as it
opens; and in words on a phone (at most 245 on the frozen campaign).
