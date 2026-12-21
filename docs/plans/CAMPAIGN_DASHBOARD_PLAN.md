# Campaign Dashboard «Ahora» / "Now" — implementation plan

> Owner: **Technical Lead** (phase 7, after the four features are integrated and verified).
> Spec: `docs/plans/specs/campaign-dashboard.md`. Contracts: `SHARED_ARCHITECTURE.md`. Status: **proposed — awaiting approval**.

## 1. Analysis — what the data can already answer

Probed on `main` @ `35c4ef3` (16 sessions recorded: 1, 2, 8, 10–16; 80 events; 20 quests, 13 active).

| Question (spec) | Source today | Derivable? | Caveat found |
|---|---|---|---|
| Where are we in the story? | latest session (`latestSession`) + its last event's `igDate`/`campaignDay` | **Yes** | The in-world date format is under review (calendar plan §Horisal); the dashboard shows whatever `event.when` the calendar resolves, with its precision. |
| Where is the party? | `routes.json` last waypoint per PC | **No — stale**: every PC's last waypoint is session 8 (Vasselheim); routes record journeys, not presence. | Use the **latest event each PC appears in** (`characterIds` + `locationId`) → "last seen at", with event + session as the source. |
| Is the party split? | `sessions[16].endedHere` says so in prose (Ayante alone in the woods, Sorfon gone, Mortis and Ereldra in the temple) | Partly: the per-PC latest event shows *different* places, but "confirmed at the end of the session" is only in prose. | Needs an explicit optional field (§2) to be shown as **confirmed**; otherwise it is "last seen", never "is at". |
| What is happening now? | latest session `endedHere` (the log's closing line) + `effects[]` (Active Effects) | **Yes** — both are explicit, DM-written, per session. | Shows the latest session's text only; never merged with older sessions. |
| Pending objectives | quests `status: active` (13), latest session `activePlots[]` with `questId` (the per-session snapshot of each thread) | **Yes** | "Last update" of a quest = max of `quest.sessions[]`. |
| What needs attention / priority / next step | — | **No** | No priority or next step is recorded anywhere. Shown as "not established" unless the explicit fields of §2 exist. |
| What to remember | latest `effects[]` + events' `unresolved[]` (none recorded yet) + commitments/arcs/battles | **Yes**, from what exists | |
| Recap | `recapOf(model, n)` — one session | Exists | **Not duplicated**: the dashboard links to it, never re-lists the session's events. |

## 2. Data — derived vs explicit

**Derived (no new data):** current session, current narrative date, last-seen place per PC, active quests + last update, the
latest session's open plots per quest, active effects, quick links, "updated through session N" (= the latest session
with a log). Adding a new session updates all of it automatically, because nothing is copied.

**Explicit, optional (DM-written, only from the session log), proposed for approval:**

| Field | Where | Why it cannot be derived |
|---|---|---|
| `partyAt: { <pcId>: { locationId, note? } }` | `sessions.json`, per session (end-of-session snapshot) | "Confirmed location" vs "last seen". Lives on the session so a new session supersedes it naturally and nothing goes stale. Optional: without it the dashboard shows "last seen". |
| `nextStep` (text) and `priority` (`urgent` · `high` · none) | `quests.json`, per quest | The spec forbids inventing priorities/next steps. Without them the dashboard says "priority not established". |

Both need the Taller to keep (and later edit) the new fields: `FIELDS`/`TEXTS` in `js/chronicle-editor.js` gain them in the
same change; `apply-draft` round-trip tests cover it. If you prefer to keep phase 7 free of new data, the dashboard ships
with the derived part only and these fields become a follow-up.

## 3. Model — `js/chronicle-now.js` (`ChronicleNow`, pure)

`ChronicleModel.use({ id:"now", order:50, build })` — reads only the model (base + whatever features are present):

- `nowOf(model)` → `{ throughSession, date: {label, precision}, situation: {text, sessionNo}, effects[], party[], quests[],
  commitments[], arcs[], battles[], links[] }`.
- `party[]`: per PC `{ id, confirmed: {placeId, note, sessionNo} | null, lastSeen: {placeId, eventId, sessionNo}, recentEventIds (≤3, of the
  latest session they appear in, typed revelation/decision/quest first), questIds (active quests with that PC), arcIds (active) }`.
- `quests[]`: active quests sorted by explicit priority, then last update (desc); each `{id, lastSession, plot (latest snapshot text), nextStep|null, priority|null}`.
- Feature blocks read **only the interfaces the feature plans expose** (calendar: open commitments + remaining narrative time; arcs:
  active arcs + last update + latest revelation/turning point; battles: ongoing battles + documented pending captives/escapes).
  A missing feature = an empty block that is not rendered, never an error.
- No AI, no text generation: every sentence shown is a field written by the DM or a label.

## 4. UI

- New section `now` = **first item of the menu and the new home**: `#/` and unknown routes resolve to `#/now`; `#/chronicle` and every
  existing link keep working unchanged. Bottom nav (phones): Ahora · Crónica · Sesiones · Más (Misiones moves into Más).
  → **Needs your approval** (it changes the home and the phone tabs).
- Blocks, in this order, compact, one screen on a phone before scrolling: (1) *Dónde y cuándo* — date, session N (link), situation line;
  (2) *El grupo* — four rows (portrait seal, confirmed/last seen place, 1–2 recent events, arcs chips); (3) *Pendiente* — active quests
  (priority badge only when recorded, next step when recorded, last update), commitments due/overdue; (4) *Historias abiertas* —
  active arcs; (5) *Combates con secuelas* — only ongoing/pending; (6) *Para recordar* — active effects; (7) quick links (only
  features present): último recap, última sesión, misiones activas, protagonistas, calendario, arcos, combates.
- Every unknown is labelled as such ("sin registrar", "última vez visto en…"), never presented as fact.
- Reuses `personChip`, `placeChip`, `entityRow`, status icons, `.cc-page` layout; no new tokens.
- Tours: the main tour stays 8 steps (its first step now starts on «Ahora» — sections step); `tour.test.js` and the smoke test updated;
  onboarding `VERSION` bumped to 4 so returning visitors are offered it again. The welcome card moves with the home.

## 5. Steps

1. `chronicle-now.js` + `tests/now.test.js` (derived state on the real data, a synthetic split party, missing features, a new session superseding).
2. Section registration, view, locales, CSS; home switch + bottom nav; deep-link compatibility tests (`#/`, `#/chronicle…`, saved favourites).
3. Optional explicit fields (§2) — only if approved — with validator rules (`partyAt` unknown pc/place, `priority` enum) and Taller support.
4. Tours/help/welcome update; `docs/features.md`, `docs/data-model.md`, READMEs.
5. Browser: phone 375 px + desktop, keyboard, offline copy, performance (dashboard builds from the cached model, < 5 ms on the current data).

## 6. Acceptance (spec → check)

| Criterion | Verified by |
|---|---|
| Latest known state | unit: `nowOf` on real data = session 16, day 40, its `endedHere`/`effects` |
| Consistent with other sections | unit: every id shown resolves; no text copied into new data |
| New session updates it | unit: add a synthetic session 17 → everything moves, nothing stale |
| Deadlines in narrative time | uses calendar's remaining-time function; unit with a fixed model, no `Date.now()` |
| Old but relevant events can appear | unit: an open commitment/arc from session 2 shows |
| Navigable | browser: each block's links open the existing pages |
| Unknown ≠ fact | unit + browser: no `partyAt` → "last seen" wording |
| Recap not duplicated | only a link to `recap/<n>` |
| Missing features → no errors | unit: model without arcs/battles/calendar modules |
| Desktop + mobile | browser at 375 px and 1280 px |
