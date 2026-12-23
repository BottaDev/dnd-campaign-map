# Dashboard «Ahora» / Now — technical notes

Engineer-level detail of the campaign dashboard. Plan: `docs/plans/DASHBOARD_REFINEMENT.md`; contracts:
`docs/plans/SHARED_ARCHITECTURE.md` §12 and v1.5. Where they differ, the code wins.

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
| `partial` | several places, one holds more than half the party | *Separados en parte: …* |
| `several` | several places, none does | *Separados, en N lugares: …* |
| `unknown` | nobody placed, or one place and somebody missing | *No consta dónde están todos* + who is missing |

`confirmed` = every placed member comes from `partyAt`. The line under the state says which it is (*Según sus últimas
escenas* / *Como los deja el registro*), and so does each card (*Último lugar* / *Al cierre*).

## Whose quest — `questRole(model, quest, pcId)`

The first that applies: `personal` (its recorded protagonist, else the only member it names) · `group` (it names the whole
party) · `direct` (named with some others) · `secondary` (not named, in one of its events without the whole party) ·
`incidental` (not named, only in events where everyone was) · `null`. Cards show the first and the third; the block
*Misiones del grupo* shows the active quests that are on no card. The last two are not shown anywhere on the dashboard.

## The page, in order

One rule keeps it short: **a card carries what is a member's own; the blocks below list the rest, once.**

1. **Situación actual** — the calendar's current date (day number first; what the log recorded, when it differs), the
   party's state, the closing line of the latest log cut to three lines, with a link to the whole.
2. **Plazos** — open commitments, overdue first, then in the calendar's order: whose, when, how long (its words); a badge
   only when the state is not simply *pending*. What the latest session settled, in one line. No commitments = no block:
   it never says that there are no deadlines.
3. **El grupo** — a card each: place, latest scene, *Situación* (the log's active effects naming that member **alone**, by
   name or alias; the first one, "1 de N", three lines, linked to the log), own goal, goals shared by name, own arcs
   (as protagonist), first open deadline (`responsibleIds`; the people it names only when nobody is responsible).
4. **Objetivos registrados** — `objectives` of active quests, only when recorded (none is today).
5. **Misiones del grupo**, latest update first · 6. **Historias abiertas**: active arcs that are no member's own.
7. **Secuelas de combates** — battles under way, and captured or escaped people with a recorded situation since
   (`later`), linked to the event that tells it. A past result alone is history and stays in the battle log.
8. **Para recordar** — the active effects that name nobody, or several members.
9. **Accesos rápidos** — recap, session, calendar.

Lists show four rows (three on phones); the heading links to the whole list. Deadlines are never cut.

## What it reads from the others (only through `ChronicleModel.peer`)

| Feature | Used | When it is missing |
|---|---|---|
| calendar | `currentDate`, `dateInfo` (else `labelFor`), `dateKey`, `openCommitments`, `commitmentState` (`display`, `label`, `tone`, `dueText`, `leftText`), `settledIn`; its string `calendar.dueUnknown` | the latest dated event's day; no deadlines |
| arcs | `activeArcs`, `roleOf` | no arcs |
| battles | `ongoing`, `pendingFates` (`later`, `mention`) | no block |

The words for a deadline or a fate belong to those features (`calendar.*`, `battles.personal.*`): never re-worded here.
They are whole sentences, so the rows join them with plain spaces and wrap (`ui.metaLine` would keep each in one piece).

## When a session is added

Moves by itself: date, group, scenes, closing line, effects, order of quests, arcs' latest update, time left. Logged
before its events, everyone is "not recorded" for the group and the cards say as of which session. Kept by hand, and so able
to go stale: quest `status` and `characterIds`/`protagonistIds`, commitment and arc `status`, a battle's `later` (when the
person appears in a later session, the row says so).

## Tests

`tests/now.test.js`: stand-in peers with and without the v1.5 fields; the real campaign (every effect once, every quest on a
card or below); the group after each recorded session and every state on small fixtures; roles of the real active quests;
each `now.*` code both ways; the Taller. `tests/browser/now.mjs`: order of the blocks, texts, size of the page (≤ 1850 px at
1280 and ≤ 2350 px at 375 with today's data), beside an entry, keyboard, `partyAt`, a session without events, both languages,
phone targets. Its `standIns` supply the v1.5 fields of the calendar and the battle log until the real ones exist.
