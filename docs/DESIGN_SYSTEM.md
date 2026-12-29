# Design system — Grimorio

The visual language of Crónica de Exandria: one dark theme, the *Grimorio*, designed as a bound archive that is comfortable to consult. This guide lets you build a new screen that matches the others without asking. The source of truth is `css/tokens.css` (every value) and `css/base.css` (every shared component); the tests guard the rules marked ✓.

← [Back to the README](../README.md) · Related: [Architecture](architecture.md) · [Map system](map-system.md)

**Contents:** [Concept](#concept) · [Where the styles live](#where-the-styles-live) · [Colour](#colour) · [Typography](#typography) · [Space, sizes and layout](#space-sizes-and-layout) · [Surfaces and textures](#surfaces-and-textures) · [Components](#components) · [States](#states) · [Motion](#motion) · [Navigation](#navigation) · [Icons](#icons) · [Kinds of event](#kinds-of-event) · [Map marks](#map-marks) · [Accessibility](#accessibility) · [Do and don't](#do-and-dont) · [Adding something](#adding-something)

![The Chronicle as an open book: the list on the left page, an event on the right one](images/chronicle-desktop.webp)

## Concept

- **One dark theme**, no light mode and no toggle ✓. Warm-black pages with a thin gilt fillet lie on a darker desk.
- **The story has the display letter; the tools have the plain one.** Titles are in Cormorant Garamond. Everything you read or use is in Source Sans 3.
- **Gold has three uses**: what you can press, what is current, and one ornament (the fillet and the ✦ of a block's heading). A label, a date or a count is never gold.
- **A crimson reading ribbon marks state**, never decoration: what is open or saved ✓, always next to a label or an icon.
- **Leather only on the covers**: the top bar, the phones' bottom bar and the controls floating over the map ✓. Paper on pages and dialogs. Flat colour on everything you touch ✓.
- **Map markers are seals**: leather pins, crimson wax for groups.
- The page is painted dark before any script runs (`color-scheme: dark`, `theme-color`, an inline style in `<head>`); an old `chronicle-theme` preference is ignored and deleted ✓.

## Where the styles live

Plain stylesheets, no build step, linked from `index.html` in this order ✓:

| File | Holds |
|---|---|
| `css/tokens.css` | every colour, size, space and surface, as custom properties on `.cc-app,.cc-tour`; the event families (`.ev-*`), the status tones and the colours by meaning (`.tone-*`) |
| `css/base.css` | what every section shares: the shell and its bars, pages and headings, buttons, fields, chips, cards, rows, badges, folds, dialogs |
| `css/sections.css` | the section lists: Chronicle, Sessions, Quests, Characters, Places, Saved |
| `css/entry.css` | the page of an entry (the reading pane) |
| `css/map.css` | the map, its controls, panel, popups and marks |
| `css/overlays.css` | sheets, search, help, glossary, welcome, the tours' card |
| `css/calendar.css`, `arcs.css`, `battles.css`, `graph.css`, `now.css` | one per campaign feature; every selector starts with `.cc-` ✓ |
| `css/taller.css` | the Taller del Cronista and the map editor; loaded only when they open ✓ |

**Only `tokens.css` writes a colour, a font size or a letter-spacing** ✓ (`tests/design.test.js` 10). The one exception for sizes is the relationship graph, whose words are drawn inside an SVG with a scale of its own.

## Colour

### Surfaces

From darkest to lightest: desk < field < page < card < hover < raised.

| Token | Value | Use |
|---|---|---|
| `--desk`, `--app-bg` | `#0e0d0c` | what the book lies on |
| `--input-bg` | `#0f0e0c` | where you write |
| `--page` / `--page-r` | `#171412` / `#1a1715` | a list's page / the reading page, a shade lighter |
| `--card-bg` | `#211f1b` | cards and plates |
| `--card-bg-hover` | `#282521` | the same under the pointer |
| `--card-bg-quiet` | `#1b1916` | what is closed: a completed or failed quest |
| `--popup` | `#24211d` | menus, popups, dialogs |
| `--elev` | `#2d2a25` | raised: the open card, the current option |
| `--wash` | 5 % ivory | a faint light over any surface |

Textured versions for large, still surfaces: [Surfaces and textures](#surfaces-and-textures).

### Text and gold

Contrast ratios (WCAG 2), computed from the token values:

| Token | Value | Use | On `--page` | On `--card-bg` | On `--elev` |
|---|---|---|---:|---:|---:|
| `--title` | `#f2ede4` | titles, names, the current option | 15.7 | 14.1 | 12.3 |
| `--link` | `#f2ede4` | a link inside text: brightest ink over a gold underline (`.cc-a`) | 15.7 | 14.1 | 12.3 |
| `--body` | `#d9d1c4` | everything you read | 12.1 | 10.9 | 9.4 |
| `--muted` | `#b5ada0` | labels, dates, counts, hints | 8.3 | 7.4 | 6.4 |
| `--gilt` | `#cba65d` | words and icons that can be pressed; what is current | 8.0 | 7.2 | 6.2 |
| `--gilt-pale` | `#e4cd9a` | a letter or number inside a medallion | 11.8 | 10.6 | 9.2 |
| `--ribbon-text` | `#e5848c` | the ribbon's colour when it has to be text | 7.0 | 6.3 | 5.5 |
| `--on-accent` | `#16110a` | words on solid gold | 8.2 on `--gilt` | | |

### Lines and edges

| Token | Value | Use | On `--page` | On `--card-bg` |
|---|---|---|---:|---:|
| `--input-border` | `#7b705f` | a field: the edge says "write here" | 3.8 | 3.4 |
| `--gilt-dim` | `#80693c` | a secondary button, a link's underline, a card under the pointer | 3.5 | 3.1 |
| `--control-border` | `#5b5143` | a control that also has words or an icon | 2.4 | 2.1 |
| `--line` | `#38332c` | rules, a plate's edge: never the only sign of a control | 1.5 | 1.3 |
| `--ribbon` | `#b8404c` | the ribbon: a shape, never under text | 3.4 | 3.0 |

Also `--gilt-line` (50 %), `--gilt-hair` (18 %, the fillet) and `--gilt-wash` (14 %); `--mark-bg` under a word the search found; `--card-border`, `-hover` and `-sel`.

### States of the campaign

Only states recorded in the data. Each one always has its icon and its word ✓.

| Token | Value | On `--card-bg` | On its own badge | Quests, arcs, commitments (`.tone-*`) | Battles (`.tone-*`) | People after a battle (`.tone-*`) |
|---|---|---:|---:|---|---|---|
| `--info` | `#8aa7c7` | 6.6 | 5.4 | `active` | `interrupted` | `escaped` |
| `--warning` | `#e2935c` | 6.7 | 5.5 | `pending` | `retreat` | `captured` |
| `--success` | `#93b283` | 7.0 | 5.6 | `done` | `victory` | `survived` |
| `--danger` | `#e28b88` | 6.5 | 5.3 | `failed` | `defeat` | `died`, `defeat` (defeated) |
| `--muted` | `#b5ada0` | 7.4 | 5.9 | `other` | `undecided` (inconclusive), `ambiguous` | `other` |

"In progress" is blue and not gold, because gold already means "you can press this". A battle's result has its own tones and icons ✓: a victory is not a finished task, so its card never dims, and a retreat is not a pending one.

**The interface's own notices** use the same four inks through `--warning`, `--danger`, `--success` and `--info`, never through `--st-*` or a `.tone-*`: a page that failed to load, a field with an error, the Taller's draft saved or not, a marker moved and not yet confirmed. They too always have an icon and words. What only says how certain something is (an approximate position, a suspected tie) is a dashed edge, not a colour.

### Colours by meaning

Names over the values above ✓, for whatever is neither a state nor a kind of event: mostly the icon of a [fact](#facts). They bring no hue of their own.

| Token | Class | Is | Says |
|---|---|---|---|
| `--sem-danger` | `.tone-danger` | `--danger` | overdue, lost |
| `--sem-urgent` | `.tone-urgent` | `--warning` | a deadline that runs |
| `--sem-good` | `.tone-good` | `--success` | won, kept |
| `--sem-info` | `.tone-info` | `--info` | worth knowing |
| `--sem-magic` | `.tone-magic` | `--ev-arcane` | of the arcane |
| `--sem-story` | `.tone-story` | `--gilt-pale` | the main thread. Never `--gilt`: gold is what can be pressed |
| `--sem-unknown` | `.tone-unknown` | `--muted` | not recorded |

### How far apart the tones are

ΔE2000 between tones that can sit side by side; under 10 they are easy to confuse.

| Pair | ΔE | |
|---|---:|---|
| gold / in progress | 40.0 | |
| gold / pending | 13.9 | |
| gold / turning point | 17.5 | |
| pending / failed | 17.3 | |
| done / failed | 41.8 | |
| danger / conflict | 6.5 | a state against a kind of event: told apart by icon and word |
| success / journey | 4.4 | the same |
| information / social | 2.1 | the same |
| danger / ribbon text | 3.8 | the ribbon's text is only used for "the latest" and saved entries |

The close pairs are why **colour is never the only cue**.

## Typography

Two families ✓, loaded from Google Fonts in the weights in use: Cormorant Garamond 700; Source Sans 3 400, 500, 600 and 700. Until they arrive, `tokens.css` draws a system font at their width and line height (`size-adjust`, `ascent-override`), so little moves when they do.

| Token | Size (phones) | Family | Use |
|---|---|---|---|
| `--fs-page` | 38 (30) | display | the title of a section or an entry |
| `--fs-sect` | 24 (22) | display | a block's heading, a day |
| `--fs-card` | 21 | display | the title of a narrative card, a popup |
| `--fs-read` | 18 (17) | ui | the story: an entry's prose, a functional card's title |
| `--fs-body` | 16 | ui | cards, facts, rows, fields |
| `--fs-sec` | 15 | ui | secondary text |
| `--fs-meta` | 14 | ui | dates, counts, buttons |
| `--fs-fine` | 13 | ui | field labels, notes |
| `--fs-map` | 12 | ui | captions and counters on the map, nowhere else |

- Nothing under 13 px except the map's captions and counters ✓. What is read is 16 px or more ✓.
- `--font-display` (Cormorant Garamond 700) is for titles only: never in a paragraph, never under 21 px, except a single letter or number in a small medallion. Its figures are lining ones (*Día 40*, not old-style).
- `--font-ui` (Source Sans 3) is everything else. No small capitals ✓ and no italics as decoration. One letter-spacing, `--ls-caps` (.06em), for the brand's small line and ES / EN ✓.
- **Card titles.** A card of the story (an event) has its title in Cormorant 21 px (`.cc-card-t`). A card you consult (a quest, a session, a battle, an arc, a person) has it in Source Sans 600 (`.cc-ctitle`), because it shares its line with badges, seals and dates.
- **Measure.** Prose stops at `--m-read` (58ch, about 70 characters), a card's text at `--m-card` (61ch, at most 80). A note, a hint or a line of help takes `--m-card` too, however wide its page: give it to the text itself, so what lies beside it keeps its place. So does a row of data that can run past it, as on a battle's card, over a group of commitments or under a related entry's title; a short one in a list has no limit of its own. On Now, from 760 px, the column is the limit (some 90 characters): a line more would leave its two columns ending apart.

**The illuminated initial.** An event's summary opens with a gilt-framed capital, drawn by CSS (`.cc-lead.drop::before`, `content: attr(data-initial) / ""`) with empty alternative text; the paragraph's own first letter is only made invisible, so the text stays whole for screen readers, search and copying ✓. The box appears only when the text starts with a letter; browsers without alternative text for generated content get a plain gilt drop cap.

## Space, sizes and layout

| Tokens | Values | Use |
|---|---|---|
| `--sp-1` … `--sp-7` | 4 · 8 · 12 · 16 · 24 · 32 · 48 px | the scale for gaps and padding. Start from it; about four in ten of today's values lie between two steps (6, 10, 14, 18 and 20 px mostly), adjusted by eye inside a component |
| `--ctl` | 40 px; 44 px on touch and phones | the height of a button |
| `--tap` | 36 px; 44 px on touch and phones | the least any target takes |
| `--tap-pad` | from the line's height | the padding that takes a link alone in its line to 44 px. Give that link `position:relative; z-index:1`, so a heading beside it does not cover part of the target, and the same amount as a negative `margin-block`, so its line is no taller than the others |
| `--h-top` | 64 px; 54 on phones; 48 in a low window | the top bar (an open entry has none on phones, nor in a low window up to 1023 px) |
| `--h-bottom` | 60 px on phones, 44 in a low window, else 0 | the bottom bar |
| `--w-page` · `--w-mid` · `--w-wide` · `--w-read` | 900 · 1060 · 1160 · 800 px | a page's content: `.cc-page`, `.is-mid`, `.is-wide`; an entry |
| `--page-x` | 44 px; 16 on phones | a page's side margin |
| `--r-sm` · `--r-page` | 4 · 6 px | corners: whatever lies on a page · the pages, the edge of a sheet. Full rounds (`999px`, `50%`) are for people, medallions and counters |

| Window | Layout |
|---|---|
| < 720 px (phones) | The list, or the open entry, is one full-bleed page. The tabs become a bottom bar and the search stays at the top right. An entry has one bar, its own (`.cc-docbar`, with **Back**, the map, the search and the star; the previous and the next are at its foot, by name): `.cc-app.has-entry` hides the top one. |
| ≥ 720 px | The list is one page centred on the desk (`.cc-page`); an open entry below 1024 px is a page of its own (`.cc-doc`). |
| ≥ 1024 px, entry open | **The open book** (`.cc-body.has-detail:not(.is-map)`): the list on the left page (`.cc-main`), the entry on the right one (`.cc-detail`). From 1500 px the entry takes 720 to 800 px, room for its full measure. |
| Map | A plate in a dark mount drawn *around* the viewport, so the frame never covers a marker. `.is-map` keeps it full size beside an open entry. |
| `pointer: coarse` | Targets of 44 px at any width. |
| Height ≤ 480 px | A phone on its side, a page at 400 %: shorter bars and titles, the page from edge to edge without its fillet, the sticky bars scroll away, the filters open as a sheet, and the map's card is a column at the right edge (`.cc-cards.is-docked`). Now puts the date and its four numbers in one short row, so that what has a deadline is whole on the first screen; the categories of Characters take a line each and the party's plates lie down. Under 480 px of width too, there is no column to spare: the card takes the map and scrolls, and the bottom bar keeps its names under the icons. |
| < 360 px | Textures off; the atlas index hides its event counts. |

**Lay out by the page's width, not the window's.** Beside an open entry a page is much narrower than the screen. `.cc-page` is a container named `page` and `.cc-doc` one named `entry`: write `@container page (min-width: 700px)`. Feature stylesheets may use `@media`, `@supports` and `@container` ✓.

Nothing scrolls sideways at 320, 360, 390, 430, 768 or 1280 px (checked by `tests/browser/smoke.mjs`).

**Layers.** What lies over the page has its place in one ladder, in `tokens.css` ✓; no other file writes a number for it:

| Token | Value | What |
|---|---:|---|
| `--z-bar` | 20 | the top and bottom bars, with the *More ▾* menu |
| `--z-welcome` | 46 | the first visit's card |
| `--z-sheet` | 50 | a sheet, and its backdrop under it |
| `--z-dialog` | 60 | a dialog: help, the Taller's questions |
| `--z-search` | 70 | the universal search, which opens over any of them |
| `--z-skip` | 80 | *Saltar al contenido*, while it has the focus |

The guided tour is Driver.js's and lies over them all. Inside a page, the map or the graph, pieces are stacked with small numbers of their own, under 15 ✓.

**What is always there has a row of its own.** `.cc-app` is a grid of four: `top` (the bar), `page`, `note` (the offline note, while it shows) and `bar` (the bottom bar). The page ends where the note begins ✓, so the note never covers a button and nothing has to know its height. What floats over the page only (the welcome) is placed inside the `page` area.

**The screen's own edges** (a notch, the home strip). Whatever touches an edge of the window keeps clear of it with `max(<its margin>, env(safe-area-inset-<side>))` on that side ✓: bars, pages, sheets, the map's controls and card, the map editor's sheet. A section's page does it by its width (`.cc-page.is-desk`), so on a phone on its side it is some 750 px wide: a step of `@container page` that such a phone should reach goes under that.

**The keyboard.** A phone's keyboard lies over the page, which stays as tall as it was. `--kb`, on the root element, is how much of it is covered (from `visualViewport`; 0 with no keyboard): what scrolls behind an open keyboard leaves that room at its end, as the search's results do, or its last rows can never be reached ✓.

**A low window** (480 px high or less: a phone on its side, where Safari leaves 844 × 280). The search takes the whole screen, as on phones ✓. An entry's head lies down — the drawing small, the title and the facts in rows beside it — and its tabs take one line of 44 px, so that they are whole on the first screen ✓ and what the entry says starts there. Up to 1023 px its own bar takes the place of the site's, as on a phone upright: *Back*, the search and the star stay in sight as it is read ✓. Beside a list, from 1024 px, the site's bar stays.

## Surfaces and textures

Texture on large, still surfaces only; flat colour on everything you touch ✓.

| Token | What it lays | Where |
|---|---|---|
| `--page-bg`, `--panel-bg`, `--popup-bg` | `assets/textures/paper.webp` under a 72 % veil | pages, the reading page, popups and dialogs |
| `--sticky-bg`, `--sticky-bg-r` | the same page, opaque | a bar stuck over the list, over the entry |
| `--bar-bg`, `--float-bg` | `assets/textures/leather.webp` over `#1b1513` | the bars, the controls over the map |

Both are original tiles, small precached WebP files ✓ (rebuilt with `tools/make-textures.mjs`, see [Development](development.md#regenerating-assets)). When the browser asks to save data (`prefers-reduced-data`) and under 360 px, `--paper` and `--leather` become `none` and the same colours show flat ✓. **Feature stylesheets do not use the texture tokens** ✓: their pieces lie on a page that already has it.

The fillets are background layers (`--hair`), so they stay put while a page scrolls. In the open book a strip of 10 px keeps the top line whole above the sticky bars.

## Components

One shared version of each, in `css/base.css` (sheets in `css/overlays.css`). Use the class; do not draw it again.

### Headings and labels

| Piece | Markup | Notes |
|---|---|---|
| Section header | `.cc-sechead` > `h1.cc-sec-h` + `.cc-sec-sub` | One band: 44 px high from 720 px up, 48 at most on phones; the controls always beside the title, with their words from 720 px up. The Chronicle's, which has three views and the recap, gives its fact a line of its own while the page is narrower than 776 px. Controls (`.cc-seg`, `.cc-btn`) go at the end. Keep the subtitle under some 60 characters: on a phone a longer one takes a second line (it is never cut). Beside an open entry only the title and its fact stay. In a feature's view: `ui.sectionHead(title, sub)`. |
| Block heading | `h2.cc-h2`, with a count in `.n` | Cormorant with the ✦. An icon as its direct child takes the ✦'s place. The mark holds to the first line of a long title, in a left padding of its own: set margins on a heading, not padding. In an entry it stands 32 px under the block before and 8 over its own (24 on phones in a battle's page, the longest one). The parts of a battle's and an arc's page carry the icon of what they hold; a quiet heading over tiles is `.cc-prof-h`. |
| Part of a block | `h3.cc-h3` | Source Sans 600. In an entry's tab, `.cc-prof-h`: quiet, over tiles. |
| Field label | `.cc-flabel`; `dt` in `.cc-def`; `.cc-note-k`, `.cc-why-k`, `.cc-where-k`, `.cc-plot-k`, `.cc-pn-k`… | The one label style, whatever it names: add a new name to that rule in `base.css`. Never gold. |
| "Sesión N" | see the right | Never broken in two, and one look for each use ✓. **A label** (over a title, at the head of its events, on a fold): `.cc-sess`, 600 in `--body` with lining figures, at the size of the line it is in; 15 px at the head of its events. **A link** to the session: a link's look (`.cc-a`), with the size and weight of its line. **Inside a sentence or a row of data**: it inherits everything. A button or a tile that leads to a session keeps the look of that button. |
| Link in text | `a.cc-a` | Ivory over a gold underline. |
| Found word | `mark` | Added by `ui.hl()` and `ui.marked()`. |

### Actions

| Piece | Class | Notes |
|---|---|---|
| Main button | `.cc-btn` | Solid gold: at most one per view. |
| Secondary button | `.cc-btn.ghost`; chosen `.is-on` | |
| Button that discards or deletes | `.cc-btn.is-danger` | Outlined in `--danger`, never solid gold ✓, even as a dialog's main answer. |
| Icon button | `.cc-iconbtn` (44 px), `.sm`; saved `.is-on` | Needs `aria-label`, and the same words in `title` for the mouse. The ✕ of a panel, a sheet or a dialog has no edge until it is pointed at. |
| Words that act | `.cc-act` (with an icon), `.cc-linkbtn` | Gold because they can be pressed. A row of them: `.cc-actrow`. |
| Switch, order, view | `.cc-seg` > `button`; current `.is-on` | The current one is raised, brighter and has a gold line under it, and so has the language in **ES / EN** (`.cc-lang`) ✓; say it with `aria-pressed` too. A section's change of view (`.cc-modes`) goes at the end of its header, not among the tools; on phones, and three of them in a narrow page, as icons alone, each with its name and `title`. |
| How much a list says | `.cc-seg.cc-density`: `ui.density()` | [Compact or detailed](#compact-and-detailed). |
| Parts of an entry's page | `ui.tabs` (`.cc-leaves.cc-doctabs` > `.cc-leaf`) | Real tabs, each with its emblem, its word and its count; stuck under the entry's bar, in the address ([V2, tabs](UX_V2_DESIGN_SYSTEM.md#4-pestañas)). Never the emblem without its word: a finger has no tooltip. |
| Count in a button | `.cc-count` | How many filters are on. |

### Fields, search and filters

| Piece | Class | Notes |
|---|---|---|
| Text field, list | `.cc-input`; `.cc-selwrap` > `.cc-select` | |
| Search | `.cc-search` > `.cc-search-ico` + `.cc-input` + `.cc-search-x` | In a feature: `ui.findVm(key)`. |
| Section tools | `.cc-toolbar` > `.cc-searchrow` | Sticks to the top of the page; not in a low window. |
| Filters | `.cc-filters` > `.cc-fsec`, `.cc-fgrid` > `label.cc-field`, `.cc-factions` | The button that opens it has `aria-expanded` and `aria-controls`. The graph's (`.cc-graph-filters`) is the same panel in flat colour. |
| What is on | `.cc-actives` > `button.cc-active` | Each one takes itself away. |
| A choice of people | `.cc-pcchips` > `button.cc-pcchip`; chosen `.is-on` | Pills. |
| A choice of anything else | `button.cc-gchip` (the graph); chosen `.is-on` | Square. |

### Cards, plates and rows

| Piece | Class | Notes |
|---|---|---|
| Panel, tile, well | `.cc-panel`, `.cc-tile`, `.cc-well` | The three surfaces of a section's desk (`.cc-page.is-desk`): [UX_V2_DESIGN_SYSTEM.md](UX_V2_DESIGN_SYSTEM.md#1-tres-superficies). A `.cc-tile` always leads somewhere. On phones the seal in a panel's head is 32 px, the same in every section. |
| Event card | `.cc-card.ev-<family>` | ① kind: icon and type (and the day or session only when the group header does not already say it) ② title and two lines of summary ③ a quiet chevron. The colour only tints the icon and the left edge. |
| Compact line | `a.cc-line` | An entry in one line: [Compact and detailed](#compact-and-detailed). |
| Session, quest, person | `.cc-tile.cc-vol` (and `.cc-cover`, the latest), `.cc-tile.cc-qt.tone-<tone>`, `.cc-tile.cc-face` | The volume with its number on the spine; the quest with whoever gave it and whose it is; the figure over its name. |
| Line that leads to a page | `.cc-linkrow` > `.cc-linkrow-t` | Inside a plate or a list, with rules between. |
| Rows | `.cc-rows` > `.cc-evrow`, `.cc-relrow` | No surface until touched or open. |
| Timeline | `.cc-beats` | Arcs and battles; built by `ui.beats`. |
| Definitions | `dl.cc-defs` > `.cc-def` | A label and its value, on an entry's page. |
| List of points | `ul.cc-bullets` | |
| Nothing here | `.cc-empty` | What is missing, in words, and the way out when there is one. |

- **Quest tiles** say whose the quest is with a figure at the end (the party's seal, or the portrait of whoever it is about) and in words for a screen reader, unless the panel they lie in already does. The status is said by the tab, with its emblem and its word, so it never rests on colour alone ✓ and no tile repeats it.
- **People chips** (`.cc-chip`) stack the name over a quieter line: what the person did there when the page says so (*gave the quest*), else their role, else what they are. A role too long for the chip ends in an ellipsis; a long name wraps. Pills are reserved for people; a place's chip is square (`.is-place`).
- **Medallions**: `.cc-seal`, `.sm` 24, 34, `.md` 44, `.lg` 72 px; `.mono` shows two letters (`mono`: the initials of a name and a surname, else how the name begins, so that Elías is not Eskeliga); `.is-party` is Bund Der Vier's seal. Several people at once: `ui.seals(ids, size)` (`.cc-seals`), one over the edge of the other, with their names for a screen reader and the mouse; `{quiet: true}` when the words beside it already give them.
- **The atlas index** (Places) is rows, not cards: the fold mark, the kind's icon, the name, the kind in quiet text and, like an index's page references, dotted leaders to the number of events. Hairline guides run from each open mark down to its places; the way to the open place is drawn in `--gilt-dim`. On phones the kind goes under the name and the leaders go.

### Facts

A fact is an icon and few words: *≈ Día 41 · hora no registrada*, *S17*, *3*. It is shown short and **said whole**: the full phrase is what a screen reader reads (`.cc-sr`) and the mouse finds (`title`).

| Call | Gives |
|---|---|
| `ui.fact(icon, value, {label, tone, cls, href, key})` | `.cc-fact`: the icon, `.cc-fact-v` (the short value) and the whole phrase, `label`. `icon` is a [concept](#icons); `tone`, a colour by meaning, on the icon (on the words too for `danger` and `urgent`); `href` makes it a link. |
| `ui.facts([…], id)` | `.cc-facts`: they wrap between them, never inside one, and room parts them, not dots. Empty ones are dropped. |
| `ui.factOf(name, params, o)` | The facts every list says the same way, with their icon: `locales` › `fact.<name>` (short) and `fact.<name>Full` ✓. `session`, `updated`, `seen`, `sessions` · `played` · `day`, `noDeadline` · `events`, `quests`, `commitments`, `arcs`, `combats`, `places`, `people`, `members`. |
| `ui.dueFact(st, o)` | A deadline, from the calendar's `commitmentState` or a group of them: `dueShort` and `dueHint`, whole in `dueText` and `leftText`. Overdue or running, it says so with its icon, its words and its colour. |

- Every shortened phrase keeps its whole version. The log's doubts (*≈*, *(?)*, *no consta*) are never shortened away.
- A text too long for a list is cut at a clause, never rewritten: `ChronicleModel.firstClause(text)` → `{text, cut}`; when it is `cut`, the rest is one press away.

### Compact and detailed

One choice for every list but the Characters', who have three views of their own (*Galería · Lista · Detallada*). *Compacta* (the default) or *Detallada*, kept in this browser (`chronicle-prefs.view`, written only when chosen ✓, and always then: pressing the one already lit is a choice too ✓). In a view: `ui.view` says which, `ui.density()` draws the switch. In the Chronicle it shares the switch with the calendar: *Compacta · Detallada · Calendario*.

**The compact line**, `ui.line({href, ids, icon, icoCls, kind, title, end, facts, why, open, current, data})`, is an `a.cc-line`: a tile with the icon (`.cc-evico`), the title, and at the end (`.cc-line-e`) what tells it from the others: portraits, facts.

- 46 px high; a long title takes a second line, it is never cut.
- `kind` is the word the icon stands for. It is not drawn, so it is read with the title; `ids` (`ui.cardIds(kind, id)`) names the line by both and describes it by the rest, like the cards.
- While a search is on, `why` adds the line that holds the words (`.cc-line-w`): `ui.why(hit, words, own, labelOf, max)`.
- `facts` (`ui.facts([…])`) are one quiet line under the title; on a page 760 px wide or more they stand in the same line, before the end. `icoCls` changes the tile: a session's number, a quest's owner.
- The open one carries the ribbon. Lines are parted by a rule, not by plates.

**The card's foot**, `ui.eventCard(ev, {facts, end})`: the same facts under the text and what goes at their end; on a wide page, a column at the card's right.

**An entry's page** says its facts under the title (`.cc-byline` with `ui.facts`), then its blocks, each heading with its icon. What is long is a fold opened by itself: a session's threads (`.cc-disc.is-thread`: the state's icon, the name, how many notes), where it began and ended (`.cc-disc.is-end`).

### States and dates

| Piece | Class | Notes |
|---|---|---|
| Badge | `.cc-badge.tone-<tone>` | Icon and word, always both: `ui.badge(tone, words)`. |
| Deadline | `.cc-due`; passed `.is-late`; no known deadline `.is-undated` | An icon and the words. One without a known deadline is quiet: it does not press. |

### Folds

**One mark everywhere**: a chevron towards the end of the line when closed, down when open. The base draws it on every `<summary>`; for a button, add `<span class="cc-caret">` and `aria-expanded`.

| Class | Use |
|---|---|
| `details.cc-disc` | A disclosure between two rules. |
| `.cc-disc.is-block` | The summary is a block's heading (`.cc-h2`). |
| `.cc-disc.is-plain` | Inside something else, no rules. |
| `.cc-disc-t`, `.cc-disc-s`, `.cc-disc-b` | The title, a quiet note beside it, what it holds. An icon that is a direct child of the summary is quiet; one inside a badge or a deadline keeps its colour. |

### Over the page

| Piece | Class | Notes |
|---|---|---|
| Dialog | `.cc-overlay` > `.cc-modal` | Paper in a gilt mount over a dimmed page. Keeps the focus inside and gives it back. |
| Sheet | `.cc-sheet-back` + `.cc-sheet` (`role=dialog`) > `.cc-sheet-h` (its name and ✕), `.cc-sheet-b` (what it holds: only this scrolls), `.cc-sheet-f` (its buttons, always in view) | For a panel with no room in its place: *More* on phones, the filters of every section on phones and in low windows (the button that opens it says how many are on, and the results line names them). Inside: `.cc-sheet-grid` > `.cc-sheet-item` for places to go, `.cc-sheet-row` for a label and its control (it may sit in the foot, beside *Close*). In a feature's view: `ui.sheet(options, …)` when `ui.sheets` is true, the panel in its place otherwise. |
| Menu | `.cc-menu` | Under *More ▾*, on wide screens. |
| Tooltip | the browser's own, `title="…"` on the control | Only with a mouse, and never the only place something is said: the control has the same words as its `aria-label`, or shows them. |
| Notes | `.cc-hint`, `.cc-banner` (something failed), `.cc-offline` | The offline note is a strip between the page and the bottom bar, not a layer: see *Layers*. |

## States

| State | Treatment |
|---|---|
| Rest | `--card-bg` with a hairline; 4 px corners. |
| Hover | `--card-bg-hover`, a `--gilt-dim` edge, a gold chevron. |
| Pressed | What has a body is raised (`--elev`); words that act turn ivory; the main button darkens. Every button, chip, tab and row has it ✓: it is the answer a finger gets, because the browser's own tap flash is off. A link in text and a fold only brighten, as under the pointer. |
| Focus (keyboard) | A 2 px gold outline, 2 px away (inside the element where its box clips); ivory over the map. |
| Current option | Raised (`--elev`), brighter and heavier, a gold line under it. With `forced-colors`, the system's pair for what is selected (`Highlight`, `HighlightText`) ✓. |
| Open entry | Raised, gilt-edged, with the ribbon hanging from its top edge; in a list of rows, Places included, the ribbon runs down its left edge. |
| Disabled | Half opacity and the "not allowed" cursor, from one rule in `base.css` ✓; the attribute says it too. |
| Nothing here | `.cc-empty`: a dashed plate, quiet words and the way out. The Taller's lists use the same look (`.cc-tl-empty`). |
| Loading | `.cc-loading`: one quiet line in the middle of the page, no spinner. |
| Failed | `.cc-banner`, `.cc-tl-note.is-error`: a `--danger` edge over a faint wash of it, the words in ivory. A field: the edge, and an icon and the reason under it. |
| Offline | `.cc-offline`: a strip under the page, which can be put away. |
| Closed quest or arc | A darker plate and quieter text, still over 4.5:1. |

## Motion

Three durations: `--mo-quick` (130 ms, the answer to a touch), `--mo-state` (200 ms, a tab, a fold, an entry) and `--mo-panel` (260 ms, a panel coming in, the welcome included). Only `transform` and `opacity` move, nothing repeats for ever, and nothing waits for a movement to end.

- **What is opened can be read from its first frame** ✓: it comes in from half its strength (`cc-in`, `cc-up`, `chr-pop`, `_enter`), never from nothing. A section is there at once, with no fade.
- **Never a fade under another** ✓: two at half strength leave a quarter. A tab's panel (`.cc-leafp`) has its own, so `_enter` passes over it; a fold may open inside it, so it only moves (`cc-fold`), and from below: never over the control just pressed.
- **From nothing** (`cc-fade`) comes only what lies behind or over something already in sight: a sheet's backdrop, the sharp map over the soft one.
- **The line under the chosen tab slides** there from the tab left (`_slide`), and from wherever it was on its way when another tab is chosen first.
- **Pressing the section on screen again**, in either bar, takes its list back to its top.
- With `prefers-reduced-motion`, none of it: the stylesheets' by one rule in `base.css`, the code's by `_still()`.

## Navigation

- **The bars hold a fixed number of tabs**: a section that appears with its first record goes under *More* and never pushes a control off screen.
- **Desktop and tablet:** **Now**, **Chronicle**, **Sessions**, **Quests**, **Characters**, **Map** and **More ▾** in the top bar (`.cc-tab`). The current tab has a brighter name, a gold icon and a double gilt line. *More* opens a small menu with the other sections; while one of them is open it takes that section's name and icon. The search, **ES / EN** (a gold line under the current one), the favourites star and **?** sit on the right. Up to 1160 px each tab's name goes under its icon instead of beside it, never away: a touch screen has no hover to tell what an icon means.
- **Phones (< 720 px):** a bottom bar (`.cc-bn`) with five fixed places: **Now**, **Chronicle**, **Quests**, **Characters** and **More**. The search is not among them: it is at the top right (`.cc-searchbtn`; in an open entry `.cc-docsearch`, beside the star). *More* opens a sheet with the other sections, then Saved, Help and the glossary, then the language. The current section carries the ribbon. When it is one of *More*'s, *More* keeps its name and icon and carries the ribbon (`aria-current="true"`), and the sheet marks which one is open. The top bar holds the brand and the magnifier.
- **Back on a touch screen** closes an open sheet, panel or card before it leaves the section.
- Each tab's tooltip says in one line what the section holds.

## Icons

Five sets of 24 px stroke paths in one style, drawn for this site, in `js/chronicle-icons.js` (`ChronicleIcons`, data only). They are drawn inline, `aria-hidden`, next to a text label or a hidden one:

| Set | Covers |
|---|---|
| `ICON_SHAPES` | the sections, the controls, and things: a heart, a page, a castle, a forge, an axe, a gem; what a moment does to an arc (`conflict`, two points that meet; `turning`, fortune's wheel) and a question left `open` |
| `EVENT_ICON_SHAPES` | one per event type ✓ |
| `STATUS_ICON_SHAPES` | one per tone ✓: `active`, `pending`, `done`, `failed`, `other`, `late` · battles: `victory` (a crown), `defeat` (a broken shield), `retreat`, `interrupted`, `undecided`, `ambiguous` (a question mark) · people: `survived`, `died`, `captured` (a padlock), `escaped` (footprints) |
| `PLACE_ICON_SHAPES` | one per kind of place + `place` for none/unknown, through `placeIcon()` ✓ |
| `PERSON_ICON_SHAPES` | one per kind of person but the party's, whose members have their portraits, through `ui.personIcon(p)` ✓: `person`, `deity`, `creature`, `faction` (a banner) |

**One concept, one drawing; one drawing, one concept** ✓. `CONCEPTS` is the single answer to "which icon is X": ask for it by its name, `ui.icon("commitment")`, `iconOf("commitment")` in `index.html`, never by the set.

| Concept | Drawing | | Concept | Drawing |
|---|---|---|---|---|
| `now` | a sun | | `commitment` | an hourglass; it is also the state *pending* |
| `chronicle` | a timeline | | `deadline` | a calendar with a clock |
| `session` | a closed book with its ribbon | | `late` | a warning triangle |
| `arc` | an open book | | `calendar` | a calendar |
| `event` | a lozenge | | `played` | a twenty-sided die: a date at the table |
| `quest` | a flag | | `combat` | crossed swords |
| `character` | two figures | | `side` | a shield |
| `place` | a map marker | | `relation` | linked points |
| `map` | a folded map | | `recap`, `recent`, `favourite`, `lore` | arrows back, a clock, a star, a globe |
| `note` | a sheet with its corner turned up: the notes of a thread | | `objective` | a list of empty boxes: what a quest asks for, never ticked off |
| `open` | a question mark on a lozenge: still unresolved | | | |

And one per kind of event, state, result, fate, kind of place and kind of person, by its own name (`rest` is the event type `downtime`; `unknown`, the state `other`), and per thing a commitment can be about: `heart`, `gem`, `page`, `castle`, `forge`, `axe` (`page` is page 666, never the log's notes). Among the controls, `target` takes the view there — the map to a place, the graph to a person, the calendar to the current day — and stands for nothing else.

`design.test.js` 1f holds where each of these may stand, by the words beside it ✓: an icon beside other words is a second meaning, so it needs its own concept (or, if it means the same, its place on that list). A fact's icon, and any control that says no word on a phone, is explained in *Icons & colours* ✓.

Four drawings are in two sets, the same array in both, because they are one concept seen from two places ✓: the quest flag (section and *quest milestone*), the swords (Battle Log and *combat*), the map marker (Places and a place of no known kind), the lozenge (events and one of no kind in particular). In the month grid a day's deadline is marked with the hourglass: the clock does not read at 12 px. The Taller's warning (`warn`) is a triangle of its own, for its notices only.

An icon that cannot be pressed is `--muted`, or its family's or tone's colour. Gold icons are inside something you can press.

**Kinds of place** (other planes in the arcane violet `--ev-arcane`): continent → a globe and its lands · region → mountains · sea → waves · city → castle walls and gate · district → houses side by side · site → one building · plane → a spiral · no or unknown kind → a map marker.

## Kinds of event

Every event type has one icon, one label and a colour *family*. The colour says which kind of moment it is, the icon says exactly which type, and the label is always written beside it.

| Family (token) | Colour | On `--card-bg` | Types → icon |
|---|---|---:|---|
| `conflict` (`--ev-conflict`) | `#cc8273` terracotta | 5.5 | combat → crossed swords |
| `social` (`--ev-social`) | `#82a6cd` blue | 6.5 | encounter → a figure and "!" · conversation → speech bubbles |
| `arcane` (`--ev-arcane`) | `#a993d4` violet | 6.1 | revelation → a scroll · planar (other plane) → a doorway holding a star |
| `vision` (`--ev-vision`) | `#c3b3e0` soft violet | 8.5 | vision (divine vision) → radiant eye · dream → a moon behind a cloud |
| `discovery` (`--ev-discovery`) | `#6fb3a4` teal | 6.8 | discovery → compass |
| `journey` (`--ev-journey`) | `#98b072` sage | 6.9 | travel (journey) → a road · downtime (rest & rites) → a moon |
| `turning` (`--ev-turning`) | `#eadcc0` ivory | 12.1 | decision → a path that forks · quest (quest milestone) → the quest flag |
| `neutral` (`--ev-neutral`) | `#a68d6b` parchment grey | 5.2 | other / unknown type → plain lozenge |

The lowest text contrast of the whole palette is `--ev-neutral` on `--elev`: 4.5:1. The family lives in `EVENT_TYPES` (`js/chronicle-model.js`, exposed as `ev.typeFamily`). The same vocabulary is explained inside the app, in Help → **Icons & colours**, built from these very tables. Its first part (*In the lists*, `glossary.fact.*`) says what each icon of a [fact](#facts) counts or dates: a new kind of fact goes there too.

## Map marks

- **Pins** are leather drops (`--pin-bg`) with a gilt edge around the party member's portrait — or the party's shared seal (`assets/icon-bund-der-vier.png`) for events of several members — turning gold when their card is open. **Groups** are round crimson wax seals (`--wax`, `--wax-ink`: 4.7:1 or more across the seal) with their count; a pin's small counter is `--count-bg` (5.8:1).
- **Captions** (*Sesión 8*) are 12 px words on a dark label, counter-scaled like the markers.
- **Routes** keep each character's colour and dash pattern over an ivory casing; journeys travelled together are a dotted line of dark sealing wax. The map picture is slightly toned by `--map-filter`.
- In the map editor, the marker being placed is a crimson pin with a gilt ring; its previous position a dashed ring joined by a thread; a suggestion a dotted ring captioned *Suggestion*.

Details of the geometry in [Map system](map-system.md#markers-and-groups).

## Accessibility

- **Colour is never the only cue**: every event type, status and kind of place has an icon and a written label; the ribbon always sits next to a label or an icon.
- **Contrast**: every text token is at least 4.5:1 on every surface, the raised one included; the edge of a field at least 3:1 on a page or a card.
- **Focus**: visible on every control; dialogs keep the keyboard focus inside and give it back when they close; opening an entry from an overlay or with the keyboard focuses its heading (always, below 1024 px), and closing it with the keyboard returns the focus to its row. A control reached with `Tab` stops clear of the sticky bar (`scroll-margin-top`).
- **Getting around**: *Saltar al contenido* is the first `Tab` stop (a button — an `#anchor` would be a route); every section has one `h1` (on the map it is only read aloud); the tab's title names the open entry or section. On the map, a marker says whether its card is open (`aria-expanded`), and a card opened with the keyboard takes the focus and gives it back to its marker.
- **Names**: a control's accessible name contains the words it shows, so voice control can press it (checked in both languages by `tests/browser/smoke.mjs`).
- **Touch**: controls that stand alone are 44 px on touch screens and phones, 8 px or more from the next one; a link inside a sentence or a row of data keeps the line's height. When a list's row holds one link, the whole row answers for it (`li:has(>.cc-a)` in the session notes): the rows are 44 px and the words need no more room.
- **Screen readers**: icons are `aria-hidden` next to text; counts of section searches are announced once typing pauses; the illuminated initial keeps the paragraph whole; the Places tree uses disclosure buttons (`aria-expanded`, `aria-controls`) and links with `aria-current`, not ARIA tree roles without a tree's keyboard model.
- **Motion**: `prefers-reduced-motion` turns animations and transitions off, the fold marks' included. **High contrast** (`forced-colors`): the system drops fills and shadows, so whatever is chosen (`aria-pressed`, `.is-on`, the search's current result, the calendar's chosen day) takes the system's own colours for a selection, from one rule in `base.css`; the fold marks take the system's text colour. A new way of showing what is chosen needs its line there ✓.
- **Language**: `<html lang>` follows the chosen language; the Taller's text fields carry the `lang` of the language being written.

## Do and don't

| Do | Don't |
|---|---|
| Use a token for every colour, size and space. | Write a hex value, `rgba()` or a `px` font size outside `tokens.css` ✓. |
| Make something gold because it can be pressed or is current. | Use gold for a label, a date or a decorative icon. |
| Put an icon and a word on every state. | Say a state with the edge colour of a card alone. |
| Use `.cc-disc` and let the base draw the mark. | Draw another arrow, or a "+". |
| Give a quiet label (`.cc-flabel`) to a value. | Use small capitals or wide letter-spacing ✓. |
| Lay out with `@container page`. | Assume the page is as wide as the window. |
| Keep one solid gold button per view. | Put two main actions side by side. |
| Keep the ribbon for what is open or saved ✓. | Use crimson for danger or for emphasis. |

## Adding something

- **An event type**: an entry in `EVENT_TYPES` with its `family` (reuse one; a new colour only for a genuinely new kind of moment), an icon in `EVENT_ICON_SHAPES` and its name in `CONCEPTS` (`js/chronicle-icons.js`), its label in both `locales/*.js` under `eventType`. `npm test` fails if a type has no icon, a family has no token, or two types share a drawing.
- **A kind of place**: an entry in `PLACE_KINDS` (`js/chronicle-model.js`), an icon in `PLACE_ICON_SHAPES`, its name in `CONCEPTS` and its label under `placeKind`.
- **A battle result or a fate**: `RESULTS` or `FATE_TONES` (`js/chronicle-battles.js`), a `.tone-*` rule in `tokens.css`, an icon in `STATUS_ICON_SHAPES` and its name in `CONCEPTS`, its label in `locales/battles.*.js` ✓.
- **An icon**: a new drawing only for a new concept. Draw it in 24×24 with the strokes of the others, look at it at 16 px, and name it in `CONCEPTS` ✓.
- **A token**: in `css/tokens.css`, beside its family, with a comment saying when to use it, and its row here. Check a text colour against `--elev`, the lightest surface.
- **A stylesheet loaded at start**: linked in `index.html` and listed in `PRECACHE` in `sw.js`, with a new `VERSION` ✓.
