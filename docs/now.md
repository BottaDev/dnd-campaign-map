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
| `css/now.css` | `.cc-now-*`: the page's own pieces (the wheel, the numbers, the demands, the camps, the volume), tokens only. Panels, tiles, wells, tabs, figures and emblems are the shared pieces of `css/base.css` (`docs/DESIGN_SYSTEM.md`) |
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

On the page each place is a *camp* with whoever is in it. Several groups in one place are told apart there by a dashed line and
never said to be together: *por separado* by the log, *en escenas distintas* by their latest scenes; what a member opens says it
in words too (*con Mortis*). Whoever the latest session does not place has a camp of their own (*Sin lugar registrado en la
sesión 18*), each with the last place known (*Último lugar (Sesión 17): …*); the heading says how many they are.

`confirmed` = every placed member comes from `partyAt`. Confirmed, the source of the state is only for screen readers (the
head already names the session); not confirmed, a line says it (*Según sus últimas escenas*), the heading says *Últimos lugares*
and so does each camp (*Último lugar*).

## Whose quest — `questRole(model, quest, pcId)`, `questOwner(model, quest)`

The first that applies: `personal` (its recorded protagonist, else the only member it names) · `group` (it names the whole
party) · `direct` (named with some others) · `secondary` (not named, in one of its events without the whole party) ·
`incidental` (not named, only in events where everyone was) · `null`. What a member opens shows the first and the third; the tab
*Misiones del grupo*, the active quests that are no member's. The last two are not shown anywhere on the dashboard.

`questOwner` says it once for the whole quest, whatever its status: `{ kind: "personal" | "group" | "named", ids }`, or `null`
when it names no member. Both are the feature's `api`: other sections read them through `ChronicleModel.peer("now")`.

There a `direct` quest reads in one of two ways (`shared[].theirs`): *Compartido con …* when no protagonist is recorded,
*En un objetivo de …* when it is recorded as somebody else's own goal and only names this member too. The latter goes last
and is never in the number: `questIds` = their goals and the shared ones, the same quests as *De quién* finds in Quests.

## The page, in order

The campaign's operations centre, to be understood in about five seconds: what day it is, what presses, what is open, where
everybody is, what happened last; the rest a tap away. Emblems, portraits and places say it; sentences wait to be opened. Three
rules: **what has a deadline or is under way lies behind no fold and no tab**; **each thing is said once** (a member's own with
them, the lists the rest); **what is short on screen is whole one step away** — in place, on the entry's page, in the accessible
name and in the tooltip.

**The head** — the calendar's current date (linked to its day) on the **wheel of its month**: a tick for each day, by the
calendar's own definition (`month` = `{name, days, date, due}`, from `peer("calendar").monthAt`), those gone in gold, today lit,
and the day of the next recorded deadline in ember when it falls in that month (`due`: the last day it can fall on; never one
that has passed). The wheel is only drawn (`aria-hidden`): the words beside it say all of it, with what the logs wrote for that
day when it is another date (*registrado como «40 Horisal 867»*) and the session all of this holds through. No date, or a
calendar that does not tell its months: no wheel, and the words say so.

**The numbers** — *Compromisos*, *Misiones en curso*, *Arcos activos*, *Lugares del grupo*: an emblem, a number and a word or
two, each the way to exactly what it counts: the open commitments (block 1), the active quests, the
arcs under way, the party's places (`group.places`; block 4; *Últimos lugares* when the log does not confirm them). The two that stay on the
page bring their block into view, no further than needed, and give it the focus; it lights up once (900 ms, opacity only, the
next press cuts it short), so that where the number leads is seen even when nothing moved. With reduced motion, no light and no
smooth scroll. No
filter changes a number, and `ui.linkTo(section, want)` clears the search and the filters left at its destination. One whose
feature is absent, or that has none, is left out. `spots` (the positions marked on the whole map) is not shown as a number of the
party's: it only decides whether the party's heading links to the map.

1. **What has a deadline** (`deadlines`, the ember panel), overdue first, in the calendar's order. Each group says once who
   demands it (their figure), the deadline in few words with every doubt (`ui.dueFact`: *≈ Día 41 · hora no registrada*) and who
   answers for it, with their portrait; under it a tile for each thing owed: its emblem (`c.icon`), its **short name**
   (`c.short`, else the title), its own deadline or state only where it differs from the group's. The recorded title is always in
   the accessible name and the tooltip. A `page` has written on it the number its short name holds. They are records, not a to-do
   list: nothing can be ticked. **Sin plazo** — a line under them for the open commitments with no known deadline, with who
   answers for each or that nobody is recorded; so that both together add up to the counter. When none has a deadline the panel is
   a quiet one, and they stand in it. What the latest session settled, in one line. No commitments = no block: it never says that
   there are none.
2. **Última sesión** — a volume of the log: its number, title, date played and events; the recap; how it ended, in place.
3. **Combate en curso** — only when the log records one.
4. **Bund Der Vier** — a camp for each place, its band of a colour for each kind of emblem (`ui.placeEmblem`) and linked to the
   place; in it, whoever is there: portrait on a wash of their recorded `color`, name, class (`M.classOf`), what of theirs is late.
   All of it leads to their page but the numbers of what is theirs (`memberOf`), a button that opens the rest under the camps,
   a tile each: every commitment (`responsibleIds`: being named in one is not owing it); then their personal goals, the shared
   ones and those of somebody else that name them; own arcs (as protagonist); the place, with whom, and the latest scene. Last, in
   a fold that says how many, the log's active effects that name them **alone**, whole, with their source.
5. **Para recordar** — the active effects that name nobody, or several members, as recorded, with the portraits of whom each one
   names (`namedIn`; the party's seal when it names nobody or everybody) — one of more than 160 characters by its first clause,
   opening in place —; and the last long rest (`rest`, from the session's `ig.rest`), drawn by `ui.restFact` as on the session's
   page: the campaign's day when the calendar can read it (`peer("calendar").readDay`: *Día 39*), the log's wording for a screen
   reader and in the tooltip. When one of those effects already tells it (`rest.effect`) the two are one line: the effect, word
   for word, and the day after it. It does only when its English original names the *long rest* and the very day of `ig.rest`
   (*39 Horisal*): sessions 16 and 17, not 15, whose effect gives no date and says more. No effect is ever dropped.
6. **The tabs** (`ui.tabs`), only those with something in them, each with how many: **Secuelas de combates** (`fates`: whoever was
   captured or got away with a recorded situation since — `later` —, a figure with the mark of its outcome, linked to the event that
   tells it; a past result alone is history and stays in the battle log), **Historias abiertas** (active arcs that are no member's
   own), **Misiones del grupo** (latest update first) and **Objetivos registrados** (`objectives` of active quests; none is today).
   Arcs and quests end with the way to the whole section. No list is cut short.

On a phone, upright or on its side (`ui.sheets`), the numbers leave the head and close the first part: the date, 1, 3, 4, 2, the
numbers, 5, 6. What is asked first at the table comes first; two of the numbers only lead to what is over them.

The composition follows the page's width, not the screen's (`@container page`):

| Page | Composition |
|---|---|
| under 326 px | the demands, the camps and the numbers two by two; the tabs lose their emblems |
| from 326 px, a phone | the demands, the party and the numbers, each a row of four; a camp's band stands its emblem over the place; a member's numbers are the foot of their card, edge to edge. Where a name has a word of nine letters or more, or the party is five or more, the camps go two by two (`.is-tight` = the row of four) |
| from 640 px, a tablet | the numbers two by two beside the date; all the camps in a row, five or six members in rows of three |
| from 940 px, the desk | the last session beside the deadlines, *Para recordar* beside the tabs; up to six members in a row |
| from 1100 px | one or two commitments with no deadline stand beside the one group that has one, not under it (`.is-beside`) |

In a low window (480 px or less, a phone on its side) the date is one line and the demands one row, so that the day and all that is
owed fit in 280 px; the party comes next, the portraits beside the names, whole in one more screen.

### Commitments that go together

`deadlines` is `peer("calendar").groupCommitments` over the open commitments, late ones first — the only grouping there is; a
calendar without it gives one row each. What is said of the group is only what all of them share: `ownerIds` always (whoever is
recorded as responsible; nobody when nobody is), the deadline when `sameDue` says so; where they differ each says its own, so a
late one is never hidden. A group with a deadline on any of its commitments is with the dated ones; the commitments of a group
with none are listed one by one with the undated.

### What can be pressed

Everything is a target of 44 px or more for a finger, and none reaches into its neighbour's, except a link inside a sentence. A
tile is a link, all of it. A member is the link to their page, all of it but the button of their numbers.

### What opens, and what folds

| What | At first |
|---|---|
| What has a deadline, a battle under way | always in view |
| *Sin plazo* | in view from 720 px; on a phone, folded under what has a deadline, with its count and emblems |
| What a member holds | shut: their numbers are the button (*Más* when nothing is theirs); inside, the log's lines about them are shut too |
| How the latest session ended; an effect longer than 160 characters | shut: a button (`aria-expanded`) opens it in place |
| The tabs | the first one that has something |

What the reader opens or chooses is kept for the visit in `ui.local` (`open` by key, `tab`), across entries, sections and
languages.

## What it reads from the others (only through `ChronicleModel.peer`)

| Feature | Used | When it is missing |
|---|---|---|
| calendar | `currentDate`, `dateInfo` (else `labelFor`), `dateKey`, `openCommitments`, `groupCommitments`, `commitmentState` (`display`, `label`, `tone`, `due`, `dueText`, `leftText`), `settledIn`, `monthAt`, `readDay`; a commitment's `icon` and `short`; its strings `calendar.whoUnknown`, `responsible`, `recordedAs` | the latest dated event's day, without a wheel; the last long rest in the log's words; no commitments |
| arcs | `activeArcs`, `roleOf` | no arcs |
| battles | `ongoing`, `pendingFates` (`later`, `mention`), `FATE_ICON` | no block, no tab |

The words for a deadline or a fate belong to those features (`calendar.*`, `battles.personal.*`): never re-worded here.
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
their numbers here and in Characters, the index of their page and its first block: one source, so the same number stands beside the same
icon everywhere. `lastOf(model, id)` = the last the records say of somebody, `{eventId, session, present, placeId}`: a party member
was in their latest event, and has its place (*Última escena*); anyone else is only named by it, and never gets a place from it
(*Última mención*) — or by the log of a later session, which is then the last word (`eventId` null). Without this feature Characters has its list and search, no
filters.

## When a session is added

Moves by itself: date, group, scenes, closing line, effects, order of quests, arcs' latest update, time left. Logged
before its events, everyone is "not recorded" for the group and their last place says of which session it is. Kept by hand, and so able
to go stale: quest `status` and `characterIds`/`protagonistIds`, commitment and arc `status`, a battle's `later` (when the
person appears in a later session, the tile says so).

## Tests

`tests/now.test.js`: stand-in peers with and without the v1.5 and v1.6 additions; the real campaign (every effect once, every
quest on a card or below, Ashardalon's demands one group); groups whose deadlines or sources differ; the month and the day of the last long rest, by the calendar and only by it; which effect tells that rest, session by session; whom a line names; the group after
each recorded session and every state on small fixtures; the cast, its filters and its options, with and without the other features; roles of the real active quests and whose each one is; each `now.*`
code both ways; the Taller.

`tests/browser/now.mjs`, on the tests' frozen campaign and on fixtures: the order of the blocks at each width; the wheel against the
calendar's own month; the numbers against their destinations, and the light on the two that stay; the first screen; each dated commitment once, with its emblem; every
width from 320 to 1920 px and two low windows in both languages, open and shut and in each tab (the camps' rows and level portraits, no portrait over
the words, nothing cut nor wider than its page, 44 px targets measured as the area that really answers); few records and many
deadlines; one feature not loaded; a battle under way behind no tab; what opens in place; beside an entry; keyboard; `partyAt` and
who is where at 320 px; a session without events. The filters are tested on the page in `tests/browser/smoke.mjs`
(*characters · filters*).

The page's length is held in screens (AC-25): at most 1.7 on a computer and 2.3 on a phone as it opens, 2.6 on a phone with
everything recorded; and in words: at most 260 on a computer and 215 on a phone, on the frozen campaign, whose commitments have no
short names.
