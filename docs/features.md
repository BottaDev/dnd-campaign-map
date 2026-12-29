# Feature reference

Everything the public chronicle does, section by section: what each screen shows, the tools available everywhere, searches, keyboard shortcuts, filters, languages, links and the offline copy. For the DM's editor see the [Taller guide (Spanish)](editor-guide.md); for how it is built, [Architecture](architecture.md).

← [Back to the README](../README.md)

**Contents:** [Sections](#sections) · [Tools available everywhere](#tools-available-everywhere) · [The Chronicle's first screen](#the-chronicles-first-screen) · [Reading an entry](#reading-an-entry) · [The campaign calendar](#the-campaign-calendar) · [Narrative arcs](#narrative-arcs) · [Battle Log](#battle-log) · [The relationship graph](#the-relationship-graph) · [Now](#now) · [What the features add to entry pages](#what-the-features-add-to-entry-pages) · [Section searches](#section-searches) · [Keyboard](#keyboard) · [The party-member filter](#the-party-member-filter) · [Guided tours and help](#guided-tours-and-help) · [Languages](#languages) · [Shareable links](#shareable-links) · [Offline and installing](#offline-and-installing)

## Sections

The app has six base sections and three more that appear only when they have something to show: **Arcs** and **Battle Log** once their data files hold a record (both do today), **Now** once a session is recorded. On desktop and tablet **Now**, **Chronicle**, **Sessions**, **Quests**, **Characters** and **Map** are tabs in the top bar and the others are under **More ▾**; on a phone the bottom bar holds **Now**, **Chronicle**, **Quests**, **Characters** and **More**, always in that order, and the search is the magnifier at the top right, in every section and in every open entry: *More* opens a sheet with the other sections (Sessions first), Saved, the help, the icons and the language, and marks the section you are in. The bars never grow: new records only change what *More* offers. A feature section's address (`#/arcs`, `#/battles`, `#/now`) always works, and says so when there is nothing recorded yet.

Every list opens the same way: one band with its name, one useful fact and its views (*Compact · Detailed · Calendar*, *Gallery · List · Detailed · Graph*), then one row of controls — the search, the order or the tabs, the filters. On phones only the search row stays in sight while the list scrolls; the tabs and *Expand all* lie under it, the order of the sessions is one button beside their search, and the Chronicle's grouping and order are in its *Filters* panel.

On phones, and in windows as low as a phone on its side, **Filters** open as a sheet from the bottom edge, with *Clear filters* and a button that says how many entries are left. An open entry has a single bar at the top — *Back*, the favourite star and its own actions —; the site's bar comes back with the list.

| Section | What it shows |
|---|---|
| **Chronicle** | Every event as a narrative timeline grouped by campaign day (or by session), **latest first** by default (one tap switches to oldest first; inside a day the events keep their recorded order). Each day is a panel: its number, large, its date in the world, its sessions and how many events it holds; it folds. With three days or more, their numbers stand beside the list (over it on smaller screens, in a strip that scrolls by itself): pressing one goes there. **Compact** (the default) gives each event one line: its type's icon, its title and the portraits of the party members in it, and on a wide page the place too; **Detailed**, a card with the type in words, the start of the text, the place and, when events are grouped by session, the day. An event that an [arc](#narrative-arcs) records as a turning point or a revelation of its own, or a [battle](#battle-log) as a turn or its outcome, says so and whose it is (*Turning point in “…”*); no other event is singled out. The choice is kept in this browser. While a text search is on, a compact line also shows the sentence that holds the words. Free-text search (in both languages, ignoring accents and case) plus filters for party member, NPC/deity/faction, quest, session, event type, place, in-world period (campaign days) and real-world play date — all combinable. Typing a search also lists matching people, quests, places and sessions. The same **Compact · Detailed · Calendar** switch shows the events as the [campaign calendar](#the-campaign-calendar). |
| **Sessions** | The sessions played, **oldest first** by default (or latest first), in numeric order with a slim strip for the sessions that were never written up. They are volumes on a shelf: the **latest session** is the crimson one on top, whatever the order, with its *Recap* and *Open the session*; the others follow, each with its number, its title and three facts with their icons (the date it was played, the in-world days, how many events it holds). **Detailed** adds how each ended, the party members in it and how many more characters it names. A search looks at them all, the latest among them. The search finds a session by its **number** (`12`, `s12`, `Sesión 12`, `Session 12` — that session only, never stray digits), its **title**, what its log and its events recorded (opening and closing lines, events, plots and their notes, effects, global notes, in-world dates) and who and where it involved (people, places — a place counts with the places it lies in —, quests). Each session page has the real date it was played, the in-world days it covered, where it started and ended, its events, the quests in play, the people and places involved, active effects, unresolved and closed threads and, when the log has them, its **global notes**: the party's achievements, allies and enemies at that session (names linked to their pages when recorded). |
| **Quests** | The quests in tabs, each with its emblem and how many it holds: *In progress* (where it opens), of those *The party's* and *Its members'*, *Completed* and *All*; *Pending* and *Failed* only when a quest is. Of those in progress, the ones with a **recorded deadline** come first, the soonest on top, in a panel of their own (*With a deadline*); then the party's and its members', side by side where there is room. **Compact** gives each one a tile: who gave it as a figure (or the quest's emblem; a closed one's says how it ended), its title, the last session that touched it, whose it is and, when something is still owed, its deadline and how many commitments; **Detailed** adds the first words of the summary, each commitment by its name (a deadline that several share is said once) and who gave the quest. The party's seal and its members' portraits beside the search narrow the tab to one of them; on phones and low windows they are in a sheet, whose own button says that it is on, and the line above the list names who is chosen and clears it. The search finds quests by name, summary, objectives, giver, the session notes of their thread, the events that moved them and the people and places linked to them; it combines with the tab (*In progress* + `Cassandra` = the quests in progress that mention Cassandra), neither clears the other, the tabs keep counting what they hold, the count reads *4 of 17 quests*, matches in other tabs are one tap away (*See 2 in other statuses*), and *no results* names both criteria. A quest page opens with its state and its facts — the deadline and the commitments first, then who gave it, its sessions and days, and whose it is —, shows how a long summary begins (*Read on* opens the rest in place) and tells *the story so far*: session by session, the events that advanced it and the session-log snapshot of the thread. |
| **Characters** | Everyone the session logs record, in five categories shown **one at a time**: *Bund Der Vier* (the party, tinted with each one's colour: symbol, class, last place, counters), *NPCs*, *Deities*, *Creatures and spirits*, *Factions and orders*. Each category's tile has its emblem and how many it holds; one with nobody is not offered. They have three views of their own, apart from the other lists' *Compact* and *Detailed* (choosing one here changes nothing there, nor the reverse). **Gallery** (where it opens from 720 px up) is a grid of cards led by a large figure — a [portrait](portraits.md), a symbol or two letters in the frame of their category —, with the name, kind or race, how a battle ended for them and the members they are tied to; **List** (where it opens on phones and in low windows) says the same in a line each, to find somebody; **Detailed** gives the last thing the logs say of each one with its session, their ties in the log's words, how battles ended for them, the open commitments that name them and how many other relationships they have. What the records say later wins: whoever died and was brought back is told by the return. The search (name, alias, kind or role, either language) and the **Filters** (tie with the party, how a battle ended, where they are named; only values that match somebody, each with how many) look in **every category**: the results come grouped, each tile says how many it holds (*All* first), choosing one narrows them, and *Show N in other categories* takes you to the rest; clearing them takes you back to where you were. When the name does not hold the words, the card's quiet line says why (*Alias · …*). They read what is recorded: a log names people who were not there, so nobody but the party is said to have been present, and nobody to be alive or active. A character's page is described [below](#a-characters-page). **Graph** draws the same people as the [relationship graph](#the-relationship-graph). |
| **Places** | An atlas index: the places as a tree of what lies inside what (continent › city › district › site), the *Atlas of Exandria* apart from the *other planes*. Each row has the kind's icon, the name, the kind, how many events were recorded there or inside, and the map one tap away. Branches fold and unfold with their caret — the main places and their first level start open, *Expand all* / *Collapse all* sit above the tree, and opening a place unfolds the branches above it — and a filter finds a place by name, alias or kind (either language, no accents needed) while keeping where it lies in view. A place's page starts with its location (each step a link one level up), a small map preview, then what happened there and what lies inside. |
| **Arcs** (only with records) | The story's threads, each told through the events that moved it: by status, kind and character, with its own search. See [Narrative arcs](#narrative-arcs). |
| **Battle Log** (*Combates*; only with records) | Every recorded fight: sides, how it went, outcome, consequences. See [Battle Log](#battle-log). |
| **Now** (*Ahora*; once a session is recorded) | Where the story stands after the latest session: date, the party as last seen, what is pending, what to remember. See [Now](#now). **It is the home page**: the site opens here, and the name of the Chronicle in the top bar always leads back. |
| **Map** | The full interactive map — pan, zoom (wheel, buttons, pinch), event pins captioned by session, nearby pins gathered into numbered seals that split as you zoom in, each character's recorded journeys as dashed lines, party toggles. Tapping a pin shows the event (**Read entry** opens it, **Session log** opens that session); tapping a group lists its events. Details in [Map system](map-system.md). |

Two more screens are never tabs: **Saved** (favourites and history, `#/saved`) and the **Taller del Cronista** (`#/taller`).

The arcs, the kinds of relation, the commitments and the battles hold only what the DM approved, each with its evidence, in the [content proposal](plans/CONTENT_PROPOSAL.md); what is not recorded is left out or said to be unknown.

## Tools available everywhere

They never add a tab or a permanent bar.

| Tool | Where | What it does |
|---|---|---|
| **Search** (magnifier) | top bar, on every screen; beside the star of an open entry on phones; `Ctrl+K` / `⌘K` | One search over **everything**: characters, NPCs, deities, factions, events, quests, places and sessions — and commitments, arcs and battles once any is recorded (after the base kinds) —, grouped by kind with an icon, the name and one context line. Direct name matches come first (one relevance scale for every kind); a person also finds the events, quests and sessions linked to them. Works in Spanish and English whichever the interface is in, ignores case and accents (`revelacion` finds *Revelación*), understands `12` / `s12` / `sesión 12`. `↑ ↓ Enter Esc` on a keyboard; on a phone it opens as its own screen with the field at the top (results stay above the keyboard). Nothing typed yet → your recently viewed entries. Many events → *See all N in the Chronicle* applies the same text as a Chronicle filter. |
| **Previously on Bund Der Vier…** | one link at the end of the Chronicle's heading, beside the switch: *Previously on… Session N* where there is room, a button that says *Recap* where there is not; *Recap* on the latest session's volume, in Sessions, and on any session's page | A recap of the **latest session** (the highest session number with a log): where the party was left, the recorded events (or the editor's highlights), decisions, threads still open, quests in play, effects at the session's end, and links to the full log and to its events in the Chronicle. Built only from the data ([`recap`](data-model.md#recap--previously-on-optional)). |
| **Saved** (star) | top bar on desktop; **More → Saved** on phones | Favourites (tap ☆ in any entry's top bar) and the last five entries you opened. Kept in this browser only (`localStorage`): no account, no sync. |
| **Guided tours** | the first-visit welcome on Now and on the Chronicle; **Help**; the map's **How does it work?** | Interactive walk-throughs on the real page (see [below](#guided-tours-and-help)). |
| **Help** (`?`) | top bar; **More → Help** on phones | *How the Chronicle works*: the three tours (with a *Done* mark), what each section holds, six short answers to frequent questions. |
| **Icons & colours** | second tab of the help; **More → Icons & colours** | The glossary: what each icon of the lists counts or dates (commitments, a deadline, a session, the day at the table and in the world…), the buttons that say no word on a phone (*Gallery*, *Compact · List*, *Detailed*, *Calendar*, *Graph*, *Filters*, *View on map*…), every event type with its icon and colour family, the quest statuses, the map's pins, seals and route lines, and *Who's who*: the frame of each kind of character. |
| **Taller del Cronista** | the last line of the help (**?**); its address `#/taller` — never a tab | For whoever keeps the chronicle: sessions, events, quests, characters and places as forms, and the map editor — kept as a local draft and exported for the repository. Visitors never download it. See the [Taller guide](editor-guide.md). |

## The Chronicle's first screen

- One link to catch up, in the heading: the latest session's *Previously on…* (*Recap* on tablets and phones). The search and the help are in the top bar (on phones the help is under **More**).
- A day told in several sessions is divided by session, each under its own heading with its title and the night it was played, in the order chosen; inside a session the recorded order never changes. A long day opens only its first session — the latest, by default — and says how many events each of the others holds; a search or a filter opens them all.
- On a first visit, once the chronicle has loaded, a **welcome** card appears by itself on the home page (*Now*) or the Chronicle — floating in a corner (above the bottom bar on phones), not a modal: the page stays usable — saying what the Chronicle is and offering the guided tour (*Start the tour* / *Not now*). A link straight to an entry or another section is never interrupted: the welcome waits until the visitor reaches the home page or the Chronicle, and once answered (or the tour finished or left) it does not come back by itself.
- Small hints appear only where a control is not obvious: how the Chronicle's filters combine, where *Previously on…* comes from, and that the canon lore is outside information — naming the wiki it comes from — that may contain spoilers.
- The Chronicle and Sessions orders are remembered separately, but only once you change them — until then each opens on its default.

## Reading an entry

- Opening anything (an event, session, quest, person or place — or a commitment, arc or battle) shows its full page: beside the list on wide screens (the "open book"), full screen with a **Back** button on phones.
- Everything links to everything else, and **Back** (the app button, the browser button or Android's back gesture) returns to where you were, with filters and scroll position kept. On a touch screen Back first closes what is open over the page — *More*, the filters, the map's panel, the card of a marker or of the graph — and stays in the section.
- What is current comes first: a character's page opens on its summary; a quest's commitments before its text, and its story, from the latest session back, in the tab *By session* (*Summary · By session · Arcs · Battles*; a quest with a single one has no tabs). Long lists — a character's appearances, a place's events, a quest's story — are folded by session with their counts, the latest one open.
- A session's page opens with its facts (when it was played, the in-world days, the last long rest) over **tabs**, each with its count and only those with something in them: *What happened*, *Threads*, *Quests*, *Arcs*, *Battles*, *Effects*, *Global notes*, *Cast*. The first has where the session began and ended — a line each, the whole scene in its fold — and its events, which stand under the place they happened in, a line each; the *Compact · Detailed* switch beside them adds what happened in each one. The threads, open and closed, are folds opened one by one: how the thread stands, its quest, who is in it and the notes. The recap uses the same pieces. The entry you open stays in view in the list beside it.
- An event with a location offers **View on map** and, under *Where & when*, a small preview of the map, downloaded only when it comes near; the map is never opened automatically.
- Every entry opens under the same head: what it is (its emblem, its number or its figure), its name, its facts. The people in an entry are figures over their names; what they are (their role, or their kind) is said to a screen reader and on hovering, and the part they played — who gave the quest — is written.
- An important event can carry a longer account, *What changed* and *Still unresolved* ([narrative depth](data-model.md#narrative-depth-description-consequences-unresolved)).
- Characters and places that also exist in published canon — Critical Role's Exandria, or another Dungeons & Dragons setting the campaign brings in, like Strahd's — end with a folded **Canon lore** section: a short, spoiler-free summary and a link to the source article on the Critical Role Wiki or the Forgotten Realms Wiki ([`lore.json`](data-model.md#lorejson--canon-lore)); our own story always comes first. It starts folded on every page.

### A character's page

A banner in the member's colour (or the category's) with the portrait or symbol, the name, the class or kind, their group or factions, a member's place at the close of the latest session, and for anyone else how a battle left them (*Taken captive · S15*: how it ended, never how they are today). Under it, **tabs**, each with its emblem and number, and only those with something in them; a page with a single one has no tabs.

A [portrait](portraits.md) with a credit has it at the foot of the summary (*Portrait: …*).

| Tab | Holds |
|---|---|
| **Summary** | Where the latest log leaves a member (its first line, *Read it all* for the rest), or how a battle left anyone else and what was documented later, or else what the latest log that mentions them noted; the latest scene (for anyone outside the party, the *last mention*, without a place); their own commitments and goals; the first six they are tied to, each with what the tie is; other names; what can be opened from here; the folded canon lore. |
| **Commitments** | Those they answer for, then those that only name them, then the closed ones. |
| **Quests** | Their own first, then the others they take part in, each with its status. |
| **Relationships** | With three people or more, a **small map**: them in the middle, six others around by what the tie means, a dashed line and «?» for one in doubt, *+N more* for the rest; each opens that person. Beside it, or under it on a phone, every tie, grouped by what they mean — family, bonds and alliances, faith, pacts, guidance, enmities, groups, acquaintances —, each with the log's own words; a suspected or past tie says so. *Open in the graph*. |
| **Arcs**, **Battles** | The arcs they lead, then those they appear in; the battles they fought and how each ended for them. |
| **History** | Every appearance (outside the party, *mention*) by session, the places, and what the session logs noted about them. |

On a party member's page the number of *Commitments*, *Quests* and *Arcs* is what is their own, the same as on *Now* and on their card, and the tab says the rest too (*2 their own · 16 they take part in*); every other number is all there is. The tab is part of the link (`#/characters/character/sorfon/quests`); **Back** leaves the page, it does not go through the tabs.

## The campaign calendar

`#/chronicle/calendar` — the Chronicle's other view, behind its **Compact · Detailed · Calendar** switch (choosing either list goes back to the timeline). It shows the story's days (narrative time: the device's clock is never read); the Chronicle's toolbar, filters and active-filter chips stay above it and apply to it, the party's chips one tap away. Every count says what a filter leaves out (*34 of 66 events*, as *34/66* in the agenda); deadlines and commitments are never filtered, because one hidden by a forgotten filter would be missed.

- **Month** (the default from 720 px up): the month as a grid (one tab stop; keys [below](#keyboard)), each day marked with its events, deadlines and settled commitments; days the story has not reached are dashed. The arrows change month or year.
- **Agenda** (the default on phones), newest day first: every day with something on it — events, a session set on that day, a deadline —, and each run of days without a record as one quiet line that says what the session numbers around it already tell (*Days 30–31: no record*, sessions without a chronicle). Choosing a day opens it in place: its deadlines and settled commitments, then its events grouped by the session that told them (the latest one first) and, inside each, by scene — the place and who of the party was there. A day with more than six events opens as an index: its sessions folded, each with its places, and one line per event inside; what you open stays open for the visit. Then, events still under way from an earlier day, the sessions set on it, the commitments due and those settled. A day without events says why: hidden by the filters, not reached yet, before the first record, or no record.
- **Dates** are Exandria's: day 1 is 1 Horisal 867 and Horisal has 29 days, so day 40 is **11 Misuthar 867**. The session logs counted on past the end of Horisal; where they wrote another date it is kept and said once beside it (*recorded as “40 Horisal 867”*), and the day itself explains it under *Why?*. **Current date** goes to the campaign's current date (the end of the latest session).
- The selected day is in the address (`#/chronicle/calendar/d0040`; a month: `/m0867-01`). Choosing a day replaces the address, so Back leaves the calendar instead of walking back through days; opening an event adds a history entry, so Back returns to that day. Beside an open entry (≥ 1024 px) the calendar stays on the left page.

**Commitments** are promises, debts and deadlines set in the story (*within 24 hours*, *by day 42*). The open ones are listed, folded, above the calendar, those one person demands of the same people under one heading, each with its own icon (a heart, a gem, a page, a castle, a forge, an axe; the hourglass otherwise). Each has its own page: its emblem, large, with the status and the deadline — in ember while a known one runs —, under it who imposes it and who is responsible, face to face, and then every fact with where it comes from: the status (*Pending*, *Fulfilled*, *Overdue*, *Cancelled*, *Status unknown*) — a pending one whose deadline is before the campaign's current date shows as overdue with a note, the record unchanged —, the deadline with its precision and the source's own wording, the time left in story days (never in hours: no log records one), when it was set and how it was settled, its people, quests and events. They appear on their due day, on event, character and quest pages, in Now and in the search. Being named in a commitment is not owing it: only a recorded responsible person is said to. Seven are recorded: Ashardalon's four demands and Cassandra's return (D2), and two promises without a known deadline — Ereldra's deal with Torog and the axe's return to Kraghammer.

## Narrative arcs

`#/arcs` — a tab only once `data/arcs.json` holds an arc (today six: *Sorfon's Origin*, *Mortis's Past*, *Ereldra and Ashardalon* and *The Conflict with Torog*, as the DM approved, and *Ayante, Far from Ilión* and *Whitestone and the de Rolos*, for their review). An arc is a thread of the story — an origin, a pact, a mystery — told through the events that moved it, its *moments*.

- **The list**: its own search (name or content, with the reason line), a **Filters** panel — status (*Active*, *Suspended*, *Resolved*, *Abandoned*) and kind (*Individual*, *Group*, *World*), each with its count, and a character —, and the order (*Latest update* / *Chronological start*), all for this visit. **Compact** (the default) gives each arc one line: its title, its state, how many moments and open questions it has, its latest session, and whoever leads it as a figure; **Detailed**, a chapter with the first clause of its summary and the sessions it passes through. When some arcs are over and others are not, the open ones come first, each group under its heading.
- **An arc's page**: whoever leads it at its head; under it, its state, sessions, moments, open questions and the days it spans in the world (from the calendar, linked to its day); then three tabs — *Situation*, *How it unfolded*, *Ties* —; a link to its latest moment, *Where it stands* (when no situation is recorded, *Latest recorded moment* says that is what is shown — nothing is invented), *Unresolved* (its own items, then what its events left open; hypotheses badged), *Resolution*, *How it unfolded* (the moments grouped by session, each with its role and its icon: *Revelation*, *Conflict*, *Decision*, *Turning point*, *Step*, and *What changed* when its event records it; a moment whose link with the arc is unconfirmed says so; in a long arc every session but the latest is folded under what weighed in it), *Also names* (the first nine as figures, the rest folded), related quests, places, first and latest appearance, the arc it is part of, its secondary and related arcs. No progress figure, no percentage. A text not translated yet is shown in English and says so.
- An arc's status is its own: closing a quest never closes the arc.

## Battle Log

`#/battles` (*Combates*) — a tab only once `data/battles.json` holds a battle. It holds two, as the DM decided (D8/D9): *The Hunt for Elías* (sessions 13–15: the sniper at the temple, the duel by the stream and the battle in the clearing, one pursuit) and *The Dragon at Kraghammer* (fought before the recorded sessions; only its aftermath, `s8_01`, is on record). A battle gathers the events of one fight, across scenes and sessions, and records only what those events cannot say: the sides, each fighter's involvement and fate, the outcome from each side's perspective, consequences and rewards. Hit points, initiative and the like are out of scope.

- **The list**: its own search (battle, fighter, place — with the reason line), **Filters** (session, character, outcome, place, and scale once both exist; the count above the list names the active ones, with *Clear filters* beside it) and *Oldest first* / *Latest first*. **Compact** (the default) gives each battle one line, in the colour of its result: the result's emblem, its title, how it ended for each side, the date, the place, how many ended it each way and the party members in it as figures; **Detailed**, a wide tile with the first clause of its text and everyone under how they ended it. Both say whose outcome it is (*Victory for the party*, *Haftifaflmorhen: retreat*), or *Ongoing* / *Outcome not recorded*. A battle known only from what came before or after it has no date: the list says what is known (*Day 32 at the latest*), and it takes that place in the order.
- **A battle's page**: a **banner** with the result — its emblem, whose it is and the event that proves it —; when (linked to the calendar), sessions and places; then up to four tabs, the first one open. *Outcome*: how everyone ended the fight, a tray per way of ending it (*died*, *were captured*, *withdrew*, *survived*, *no outcome recorded*…) with each person as a figure and the event that tells it, nothing inferred; apart, *What is recorded later* — a recorded later situation or only the last mention, so that how the battle ended for somebody is never taken for how they are now —, and the text. *Sides*: one against the other, the party's own first and whoever fought beside them apart, who joined, withdrew or changed side and when; a side with no recorded result says so. *How it went*: the context and the moments, each with the emblem of what it was (a long fight folded by session, each fold naming its turning points; what came before and after in folds of their own). *Consequences*: those and the rewards, in the record's words, each opening its event. Its quests and arcs stay in sight under the tabs. A battle without moments says it is incomplete.
- **Scale**: a battle is major unless its record says `minor`; a minor one is called a *Skirmish* and its card is quieter. It never changes the order. None is recorded as minor today.

## The relationship graph

`#/characters/graph[/<id>]` — the Characters section's map of ties, behind its **Gallery · List · Detailed · Graph** switch. It draws who is tied to whom from what is recorded: each person's relationships and faction memberships. The Characters search stays above it: matches light up, and those not drawn offer *Centre on …*.

- **Centre**: the person in the address, else the last centre of this visit, else the most connected person (party first on a tie). Around them come their relations; expanding a person adds theirs, once; collapsing removes what hung from them. Every tie between people on screen is drawn.
- **Lines**: coloured by kind of relation, an arrow on directed kinds, from whoever does what the word says to whoever it is done to (*devotion* goes from the devotee to the god), dashed with “?” when only suspected, dotted when ruled out, thin when it is over or a membership; the ties of the centre, or of whoever is chosen, carry their kind in words; an unclassified relation is plain, without arrow. Every relation recorded today carries the kind the DM approved (D10); what the chronicle only makes likely stays marked as suspected.
- **Panels** (beside the plate; on phones the cards lie at the foot of the plate and the filters open as a sheet; a strip of the page always stays free to scroll past the plate): a person's card (*Open page*, *Centre here*, *Expand* / *Collapse*, their ties on screen), a relation's (its kind, what became of it and its direction in a sentence, each side's own label, what happened to it and the events that show it, with their dates), **Filters** (kind of entity, kind of relation, certainty, only the party's relations, factions — only those that leave something —; how many people they hide) and a legend. Drag, wheel or pinch to move and zoom; *Fit to view*.
- **How these relations changed**, folded under the plate: what happened to the ties on it, in the story's order, each with its event — a tie that began, grew stronger, was strained, broke, changed in nature, was confirmed or ruled out. There is no measure of affinity.
- A list under the graph holds the same people and the same relations in words. Going back to a centre finds its expansion, zoom and selection again; the language switch keeps them. Beside an open entry (≥ 1024 px) the graph stays on the left page.

## Now

`#/now` (*Ahora*) — where the story stands after the latest session; **the home page** and the first tab. Links to the Chronicle or to any entry open exactly what they name, as always. Everything is derived when the page is read, so a new session moves every block by itself; what is not recorded is said to be unknown, never inferred.

1. **Its head** — the date on the wheel of its month (today lit, the day of the next deadline in ember), linked to its day on the calendar; what the log wrote, when it says something else; and the session it is up to date with. Beside it, **four numbers**, each the way to exactly what it counts: open commitments and the party's places (blocks of this page), quests in progress and active arcs (their sections). No filter changes them, and pressing one clears the search and the filters left in that section. On phones they come after the last session; the two that stay on this page light the block they lead to.
2. **What has a deadline** — always in view, overdue first: who demands it, the deadline in the calendar's words with its doubts (*≈ Day 41 · hour not recorded*), the portrait of who answers for it, and a tile for each thing owed: its emblem and a short name (*A heart*, *Page 666*), on to its page, where the whole of it is. Under them, the ones with **no known deadline** (folded on phones, with their count) and what the latest session settled. They are records, not a to-do list.
3. **The last session** — a volume of the log: its number, title, date and events; its recap; how it ended, in place. On phones it comes after the party.
4. **A battle under way**, when one is recorded.
5. **The party** — a camp for each place, with whoever is there: portrait, name, class and how many commitments, quests and arcs are theirs. Two groups in one place stay apart, in the log's word (*separately*): being in the same place is never taken as being together. A member leads to their page; their numbers open the rest in place, a tile each: the commitments they answer for, their personal goals, the ones they share by name and those of somebody else that name them, the arcs they lead, their place and their latest scene; their situation in the log's own words comes last, folded. Taking part in a quest's event does not make it one's own.
6. **To remember** — the active effects that are no single member's, as the log gives them, with the portraits of whom they name; and the last long rest, on the same line when one of those effects already tells it.
7. **Tabs** for the longer lists, each with its count: *Aftermath of battles* (a captured or escaped person with a recorded situation since), *Open stories* (active arcs that are no member's own), *The party's quests* (latest update first) and *Recorded objectives*.

What is opened or chosen is kept for the visit. A block with nothing recorded is left out; no priority or next step is recorded, so none is shown.

## What the features add to entry pages

Each block appears only when it has something to show.

| Page | Added |
|---|---|
| Event | *View on the calendar* (action, to its day); its **Commitments**; *In the narrative arcs* (with its role in each); *Part of a battle* (with its role). |
| Session | *Time in the story* (*Days a–b · N days*, *View on the calendar*); *Arcs that moved on*; *Battles this session*. |
| Character | Each in its tab: their **Commitments**; *Arcs* (the ones they lead first); *Battles* (side, how it ended for them, what later events document); in the summary, *See their battle* / *See their N battles* (the only one, or the Battle Log filtered by them); *See in the relationship graph* (action, only with relationships); in *Relationships*, *Relations in detail* (folded; only relationships with recorded events or changes). |
| Quest | Its **Commitments**; *Part of the arcs*; *Battles of this quest*. |
| Place | *Arcs that pass through here*; *Battles here* (sub-places included). |
| Arc | *Battles of this arc*. |

## Section searches

Each section's own search (Sessions, Quests, Characters, Places, Arcs, Battle Log) behaves the same:

- results as you type, in either language, without accents or capitals;
- the words marked, and — when they were not in the title or name — a short line saying where they were found;
- Characters looks in every category, whichever is open, and gives it back when cleared;
- a count (*3 of 6 sessions*), announced to screen readers once typing pauses;
- ✕ or `Esc` clears it and keeps you in the field;
- what you typed stays while you open an entry and come back, visit another section or switch language — until the next visit, so an old search never leaves a section looking empty.

## Keyboard

| Keys | Where | Action |
|---|---|---|
| `Ctrl+K` / `⌘K` | anywhere | Open (or close) the search. |
| `/` | Chronicle | Jump to the Chronicle's filter box. |
| `↑` `↓` `Enter` | search | Move through results and open one. |
| `Esc` | search, help, an open page | Close it. |
| `Esc` | first-visit welcome | *Not now*. |
| `→` / `←` | during a tour | Next / previous step (unless you are typing). |
| `Tab` | during a tour, in dialogs | Stays inside the tour or dialog. |
| `Esc` | during a tour | Leave it (restores where it started). |
| `Enter` / `Space` | Places carets | Fold or unfold a branch (never opens the place). |
| `←` `→` `↑` `↓` | calendar month | Previous / next day, previous / next week. |
| `Home` / `End`, `PgUp` / `PgDn`, `Shift+PgUp` / `Shift+PgDn` | calendar month | The month's first / last day; previous / next month; previous / next year. |
| `Enter` / `Space` | calendar month | Select the day. |
| `←` `→` `↑` `↓` | relationship graph | The nearest person in that direction. |
| `Home` | relationship graph | Back to the centre. |
| `Enter` / `Space`, `+` / `−`, `Esc` | relationship graph | Select a person; expand / collapse them; close the card. |

An entry opened with the keyboard takes the focus to its heading, also when it opens beside the list; closing it with the keyboard gives the focus back to its row. With the mouse, on wide screens, the focus stays where you clicked. Dialogs keep the keyboard focus inside and give it back when they close; Back (including Android's gesture) closes an open search, help, sheet or card — or ends a running tour where it started — instead of leaving the page. Keys of the map editor are in [Map system › The map editor](map-system.md#the-map-editor).

## The party-member filter

One filter, shared by the Chronicle and the Map:

- **No one selected** (the default) = every event, including events with no party member at all.
- **Some selected** = events where **any** selected member took part (OR). An event of Ayante and Sorfon shows when either is selected, once when both are, and the order inside `characterIds` never matters.
- Events without party members are hidden while a selection is active; when the campaign has any, a discreet **No party member** chip (Chronicle) / row (Map) includes them on purpose. They are never assigned to a character to make them show.
- On the Map the same filter reads as visibility: every party row lit = no filter; switching a row off hides what is *only* theirs. Switching everyone off shows nothing.
- It combines with the other filters with AND (e.g. Sorfon *and* quest X), and it alone decides which routes are drawn. Pins are one per coordinate, so an event with four party members is still one pin.

## Guided tours and help

The tours point at the app's own controls: a popover explains a real control and, where it is safe, the visitor can use it (tap a marker, filter the quests) and the tour follows; *Next* moves on across screens.

- **The main tour has 8 steps**, one idea each: ① the sections (the bottom bar and *More* on phones, where the Sessions step says they are under *More*); ② the Chronicle — a real day of the story or its first card; ③ Sessions — a real session (the latest), or the section's heading while none is recorded; ④ Quests — the tabs, which can be used; ⑤ the map — a real marker near the centre; ⑥ the card it opens, and the map's own tour; ⑦ the search; ⑧ last, where the help and the tours live (the **?** button; *More → Help* on phones).
- Two specific tours go further: *Using the map* (markers, grouped markers, the party filter and the dashed journeys, moving around) and *Finding information* (typing, results, an entry and its connections).
- Steps adapt to what the campaign holds: with no located events the map is explained without a marker (7 steps then); with no sessions or quests the section's heading is shown with a "nothing recorded yet" text. No step is ever skipped in silence.
- The popover shows *Step N of M* with a thin bar, *Skip tour* (every step but the last), the title and one or two sentences, then *Previous* · *Next* (*Finish* on the last step, with *More tutorials*, which opens the help). The highlighted control gets a gold ring and stays tappable.
- A tour adds no history: **Back** ends it where it started. Leaving early — *Skip tour*, `Esc`, Back — restores the starting route, scroll, map view, panels, filters and searches; finishing leaves the visitor where it ended. A tap on the dimmed page never ends a tour by accident. Tours can be repeated from the help, always from their first step.

How tours are built is in [Architecture › Guided tours](architecture.md#guided-tours).

## Languages

- **ES / EN** in the top bar (on a phone, at the foot of *More*, beside *Close*) switches the language in place — same page, filters and map view — and is remembered for the next visit. Spanish of Argentina is the default.
- Both the **interface** and the **campaign content** are translated. A text not translated yet appears in English.
- Search works in both languages whatever the interface is in.
- Real play dates are formatted per language (`25 jun 2026` / `25 Jun 2026`); in-world dates (`11 Misuthar 867`) are proper names, the same in both languages.

## Shareable links

Every page has a shareable URL. The language is a personal preference, never part of the link, so the same URL works for everyone:

| Link | Opens |
|---|---|
| `#/chronicle/event/s8_04` | An event (in the Chronicle). |
| `#/sessions/session/12` | Session 12's log. |
| `#/quests/quest/cassandra` | A quest. |
| `#/characters/character/locus` | A character. |
| `#/characters/character/sorfon/quests` | One tab of a character's page (`commitments`, `quests`, `relations`, `arcs`, `battles`, `history`); one they have nothing for opens the summary. |
| `#/sessions/session/17/threads` | One tab of a session's page (`threads`, `quests`, `arcs`, `battles`, `effects`, `global`, `cast`). |
| `#/quests/quest/ashardalon/story` | One tab of a quest's page (`story`, `arcs`, `battles`). |
| `#/places/place/vasselheim/events` | One tab of a place's page (`events`, `arcs`, `battles`, `notes`). |
| `#/arcs/arc/torog/story` | One part of an arc's page (`story`, `links`). |
| `#/battles/battle/hunt-for-elias/sides` | One part of a battle's page (`sides`, `development`, `consequences`). |
| `#/places/place/vasselheim` | A place. |
| `#/map/at/s11_06` | The map, focused on an event's pin. |
| `#/chronicle/recap/12` | *Previously on…*, session 12. |
| `#/chronicle/calendar/d0040` | The calendar on campaign day 40 (`/m0867-02`: a month; `#/chronicle/calendar`: the current date). |
| `#/chronicle/commitment/<id>` | A commitment. |
| `#/characters/graph/sorfon` | The relationship graph centred on a person (`#/characters/graph`: the default centre). |
| `#/arcs/arc/<id>`, `#/battles/battle/<id>` | An arc, a battle (also inside any other section: `#/<section>/arc/<id>`). |
| `#/now` | Now. |
| `#/saved` | Your own favourites and history (they live in your browser, so this link shows each reader their own). |

## Offline and installing

After one visit with a connection, the chronicle is readable **offline**: Chronicle (and its calendar), Sessions, Quests, Characters (and the graph), Places, Arcs, Battle Log, Now, every entry page, both languages, search, favourites, the help and the guided tours. When it is showing a saved copy, a small note says *Offline — you are reading the last copy saved on this device*.

Browsers that support it offer to **install** it (Chrome/Edge: the install icon in the address bar; Android: *Add to home screen*; iOS Safari: *Share → Add to Home Screen*), and it then opens in its own dark window.

Limitations: the first visit must be online; offline you see the last version you loaded; the full-resolution map needs a connection (offline the map shows its preview); favourites are per browser and device (no sync). To reset everything, clear the site's data in the browser. How it works: [Architecture › Service worker and offline](architecture.md#service-worker-and-offline).
