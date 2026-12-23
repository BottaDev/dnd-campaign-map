# Session log template

[← Documentation](../README.en.md#documentation) · [Data model](data-model.md) · [Development](development.md#adding-content-by-hand)

After each game the DM writes a **session log** from a Word template (*Session Log Template.docx*, kept outside the repository). This page is that template written out in Markdown, plus where each of its parts goes in the campaign data. **Every new session is recorded with this format**: fill in the outline below (or the Word template), then move each part into `data/sessions.json` as the [mapping](#where-each-part-goes) says. A session log written this way and the session's page in the chronicle carry the same information.

**Contents:** [The outline](#the-outline) · [Where each part goes](#where-each-part-goes) · [Writing conventions](#writing-conventions) · [What the log does not cover](#what-the-log-does-not-cover) · [Example](#example)

## The outline

Copy this outline for a new session. Logs are written in **English** (the source of truth); the Spanish goes to `data/i18n/es-AR.json` afterwards.

```markdown
# Session #NN - DD.MM.YYYY
<!-- Session title: a short name for the session -->

## Starting Notes
- We started here: <where and how the session opened>
- We ended here: <where the party was left at the end>

## Session Log

### In Game Time (867 PD)
- Start: <day> <Month> 867 — <what was happening>
- End: <day> <Month> 867 — <what was happening>
- Last Long Rest: <day> <Month> 867 — <where>

### Active Effects at Session's End
- <A ongoing condition, spell, item, wound or promise still in effect>
- <B ...>

# Active Plots

## Plot A — <Title>
### Quest / Threat
<Where this thread stands at the end of the session: one paragraph.>

### NPCs & Locations
- <Name> (<race>); <role in this plot>
- <Place> (<region>); <what it is to this plot>

### Notes
- <Loose ends, clues, quotes, details>
  - <Sub-note>

## Plot B — <Title>
<same three parts>

# Completed Plots

## <Name of plot> (<in-game date it closed>)
### Quest / Threat
<How the thread ended.>

### NPCs & Locations
- <Name> (<race>); <role>

### Notes
- <Details>

# Global Notes
## Global Achievements
### Records
- <Party records, e.g. heaviest thing lifted>

## Allies
| Name | Location | Affiliations | Notes |
|------|----------|--------------|-------|

## Enemies
| Name | Location | Affiliations | Notes |
|------|----------|--------------|-------|
```

## Where each part goes

All of it goes into the session's entry in `data/sessions.json`, keyed by the session number ([schema](data-model.md#sessionsjson)).

| Template part | Field in `sessions.json` | Shown on the page as |
|---|---|---|
| `Session #NN` | the entry's key, `"NN"` | the session number |
| `- DD.MM.YYYY` (the real play date) | `playedOn` (`YYYY-MM-DD`) and `dateLabel` (`"Recorded 11 Nov 2026 · <title>"`) | the date the session was played |
| the session's name (not in the Word template: always give one) | `title` | the session's heading |
| Starting Notes › *We started here* | `startedHere` | where the session began |
| Starting Notes › *We ended here* | `endedHere` | where the party was left (also the recap's opening) |
| Starting Notes › *We ended here*, when it says where each member is | `partyAt` (optional) | `[{ "characterIds": […], "locationId": "…" }]`, one entry per group: what the dashboard says of the party |
| In Game Time › Start / End / Last Long Rest | `ig.start` / `ig.end` / `ig.rest` | the in-world dates |
| Active Effects at Session's End | `effects[]` — one string per bullet | effects in play |
| Active Plots › each `Plot X — Title` | `activePlots[]` — one object per plot, `name: "Plot A — Title"` | *Unresolved threads* |
| … › Quest / Threat | the plot's `qt` | the plot's paragraph |
| … › NPCs & Locations | the plot's `npcs[]` — `{name, race?, region?, role?}` per bullet | the plot's people and places, and *From the session logs* on their pages |
| … › Notes | the plot's `notes[]` — one string per bullet | the plot's notes |
| Completed Plots › each plot | `completedPlots[]` — same shape, plus `"closed": "Closed this session"` | threads closed this session |
| the quest a plot belongs to | the plot's `questId` (and the session in that quest's `sessions[]` in `quests.json`) | the quest page's snapshot of this session |
| Global Notes › Global Achievements › each heading and its text (*Records* — *85.4 lbs*) | `global.achievements[]` — `{title, text}` | *Global notes › Achievements* |
| Global Notes › Allies table, one row each | `global.allies[]` — `{name, location?, affiliations?, notes?}` | *Global notes › Allies* |
| Global Notes › Enemies table, one row each | `global.enemies[]` — same shape | *Global notes › Enemies* |

**NPCs & Locations bullets → `npcs[]` objects:**

| Bullet | Object |
|---|---|
| `Pike Trickfoot (gnome); led the trance` | `{ "name": "Pike Trickfoot", "race": "gnome", "role": "led the trance" }` |
| `Emon (capital of Tal'Dorei); city of wide stairs` | `{ "name": "Emon", "region": "capital of Tal'Dorei", "role": "city of wide stairs" }` |
| `Dargan; Sorfon's adoptive father` | `{ "name": "Dargan", "role": "Sorfon's adoptive father" }` |

`race` is for people (also *goddess*, *dragon*…), `region` for places; both are optional.

## Writing conventions

- **Names link only on an exact match.** A plot's `npcs[].name` attaches to a person or place when it equals (ignoring case) a `name` or an `aliases` entry in `npcs.json`, `characters.json` or `locations.json` — never by fuzzy matching. Use the recorded spelling, or add the new spelling as an alias. New people and places go into `npcs.json` / `locations.json` first.
- **Uncertain spellings** carry `(?)`, as heard at the table: `Fungrim (?)`, `Torog (?)`.
- **In-game dates** use Exandria's own calendar, `<day> <Month> 867 — <short description>`: Horisal has 29 days, then comes Misuthar, so the day after *11 Misuthar 867* is *12 Misuthar 867* (campaign day 41). The logs up to session 17 kept counting inside Horisal (*40 Horisal 867*); they stay as written, the page shows their real date, and a new log that still counts that way is read correctly. (The Word template's *Marpenoth / DR* is a Forgotten Realms placeholder.)
- **Plot names:** active plots `Plot A — Title`, `Plot B — Title`… with an em dash; completed plots just their title.
- **Sub-notes:** the data's notes are one level. Fold a sub-note into its note (`"Main note — sub-note"`) or make it a note of its own.
- **One bullet, one string.** Keep each effect and note a complete sentence; don't split one idea across bullets.
- **Global Notes are optional** ([`global`](data-model.md#global--global-notes-optional)): fill them in when the log has them, as they stand at that session. Allies and enemies link to their pages like the who's-who (an exact name; add new people to `npcs.json` first), the location to a place and the affiliation to a faction. An ally or enemy who matters to the story still belongs in `npcs.json` with their `role` and `relations`.
- **Only what happened at the table.** Nothing inferred or invented; leave a part out rather than guess.
- **Translation:** the same structure goes under `sessions["NN"]` in `data/i18n/es-AR.json` — `title`, `startedHere`, `endedHere`, `ig`, `effects`, the plots and `global`, with `activePlots`/`completedPlots`/`npcs`/`notes` and the `global` lists **positional** (same count and order as the English; a list whose length differs is ignored). In `npcs` translate `role`/`race`/`region`; give `name` only when the name itself changes in Spanish (e.g. *La Reina Cuervo*).

## What the log does not cover

The session log is one of several files a session touches. After the log, the rest of the session goes in as [Adding content by hand](development.md#adding-content-by-hand) describes (or through the Taller del Cronista):

- **Events** (`events.json`): one per beat of the session, with `campaignDay`, `igLabel`, `type`, place, people, quests and map coordinates. The log's plots and notes are where they come from, but the log has no field for them.
- **Quests** (`quests.json`): update the quest's `status`, `summary` and `sessions[]` for every plot with a `questId` — both views, [on purpose](data-model.md#questsjson).
- **Routes** (`routes.json`): only if the party travelled.
- The Word template's top title (*Game Log*) is decoration.

## Example

Session 16's log in this format, shortened, and its entry:

```markdown
# Session #16 - 11.11.2026
<!-- Revelations at the Temple -->

## Starting Notes
- We started here: The clearing on the mountain above Vasselheim, minutes after the fight …
- We ended here: Night. In the woods on the mountain, Ayante walks on alone …

### In Game Time (867 PD)
- Start: 40 Horisal 867 — the clearing on the mountain, just after the fight
- End: 40 Horisal 867 — night: the woods on the mountain, and the Temple of Sarenrae
- Last Long Rest: 39 Horisal 867 — the night before

### Active Effects at Session's End
- The party has levelled up; still no long rest since the night of 39 Horisal.

# Active Plots
## Plot A — The Everlight's Paladin
### Quest / Threat
Asked why he still needed the ancient temple, Sorfon said …
### NPCs & Locations
- Pike Trickfoot (gnome); led the trance; afterwards said she only sent him there
### Notes
- An hour passed outside the trance. …
```

```json
"16": {
  "dateLabel": "Recorded 11 Nov 2026 · Revelations at the Temple",
  "title": "Revelations at the Temple",
  "playedOn": "2026-11-11",
  "startedHere": "The clearing on the mountain above Vasselheim, minutes after the fight …",
  "endedHere": "Night. In the woods on the mountain, Ayante walks on alone …",
  "ig": {
    "start": "40 Horisal 867 — the clearing on the mountain, just after the fight",
    "end": "40 Horisal 867 — night: the woods on the mountain, and the Temple of Sarenrae",
    "rest": "39 Horisal 867 — the night before"
  },
  "effects": ["The party has levelled up; still no long rest since the night of 39 Horisal."],
  "activePlots": [
    {
      "name": "Plot A — The Everlight's Paladin",
      "questId": "temple-sarenrae",
      "qt": "Asked why he still needed the ancient temple, Sorfon said …",
      "npcs": [{ "name": "Pike Trickfoot", "race": "gnome", "role": "led the trance; afterwards said she only sent him there" }],
      "notes": ["An hour passed outside the trance. …"]
    }
  ]
}
```
