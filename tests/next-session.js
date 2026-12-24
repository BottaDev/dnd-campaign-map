// One more session on top of a campaign, as the DM would log it following docs/development.md (session, events, a new NPC
// and place, quests, plots, the route, commitments, arcs, a battle, the Spanish text) — invented, marked "Fixture", and
// never written to data/. tests/new-session.test.js runs the suite on it: logging a session must not break a code test.
"use strict";
const clone = x => JSON.parse(JSON.stringify(x));

function withNextSession(rawIn, contentIn) {
  const raw = clone(rawIn), es = clone(contentIn);
  const no = Math.max(...Object.keys(raw.sessions).map(Number)) + 1;
  const day = Math.max(...raw.events.map(e => e.campaignDay || 0)) + 2;             // past every "within 24 hours"
  const pcs = raw.characters.map(c => c.id), id = n => `s${no}_0${n}`;
  const active = raw.quests.filter(q => q.status === "active"), done = active[0], next = active[1];
  const place = raw.locations.find(l => l.id === "whitestone") ? "whitestone" : raw.locations[0].id;

  raw.npcs.push({ id: "fixture-courier", name: "Fixture Courier", category: "person", race: "Gnome", role: "Courier", relations: [{ id: pcs[1], type: "acquaintance", label: "Met on the road" }] });
  es.people["fixture-courier"] = { race: "Gnomo", role: "Mensajero", relations: [{ label: "Se conocieron en el camino" }] };
  raw.locations.push({ id: "fixture-inn", name: "Fixture Inn", kind: "site", parentId: place });
  es.places["fixture-inn"] = { name: "Posada de prueba" };

  const event = (n, type, title, tEs, summary, sEs, characterIds, more) => {
    raw.events.push({ id: id(n), date: "2027-01-07", session: no, campaignDay: day, igLabel: `Day ${day} · Fixture`, type, title, summary, characterIds, ...more });
    es.events[id(n)] = { title: tEs, summary: sEs, igLabel: `Día ${day} · Prueba`, ...(more && more.consequences ? { consequences: ["Algo cambió."] } : {}) };
  };
  event(1, "travel", "Fixture: the party arrives together", "Prueba: el grupo llega junto", "A fixture journey ends at an inn.", "Un viaje de prueba termina en una posada.", pcs,
    { locationId: "fixture-inn", xp: 48.6, yp: 30.2, npcIds: ["fixture-courier"], questIds: [done.id, next.id] });
  event(2, "combat", "Fixture: a fight at the door", "Prueba: una pelea en la puerta", "It is over quickly.", "Termina rápido.", [pcs[0]], { locationId: "fixture-inn", npcIds: ["fixture-courier"], questIds: [done.id], consequences: ["Something changed."] });
  event(3, "revelation", "Fixture: a letter is opened", "Prueba: se abre una carta", "It says little.", "Dice poco.", [pcs[1]], { questIds: [next.id] });

  raw.sessions[no] = { dateLabel: "Recorded 7 Jan 2027 · Fixture", title: "Fixture session", playedOn: "2027-01-07", startedHere: "On the road.", endedHere: "At the inn.",
    partyAt: [{ characterIds: pcs, locationId: "fixture-inn" }], ig: { start: `${day} Horisal 867 — morning`, end: `${day} Horisal 867 — night`, rest: "unknown" },
    effects: ["A fixture blessing."], activePlots: [{ name: "Fixture plot", questId: next.id, qt: "Quest", npcs: [{ name: "Fixture Courier", role: "Brings a letter" }], notes: ["The letter is open."] }],
    completedPlots: [{ name: "Fixture ending", questId: done.id, qt: "Quest", npcs: [], notes: ["Settled."] }], recap: { highlights: [id(1), id(2), id(3)] } };
  es.sessions[no] = { title: "Sesión de prueba", startedHere: "En el camino.", endedHere: "En la posada.", ig: { start: `${day} Horisal 867 — mañana`, end: `${day} Horisal 867 — noche`, rest: "desconocido" },
    effects: ["Una bendición de prueba."], activePlots: [{ name: "Trama de prueba", qt: "Misión", npcs: [{ role: "Trae una carta" }], notes: ["La carta está abierta."] }],
    completedPlots: [{ name: "Final de prueba", qt: "Misión", npcs: [], notes: ["Resuelto."] }] };

  done.status = "completed"; [done, next].forEach(q => { q.sessions = [...(q.sessions || []), no]; });
  raw.quests.push({ id: "fixture-quest", title: "Fixture Quest", status: "active", giver: "Fixture Courier", giverId: "fixture-courier", summary: "Answer the letter.", sessions: [no], characterIds: [pcs[1]] });
  es.quests["fixture-quest"] = { title: "Misión de prueba", giver: "Fixture Courier", summary: "Responder la carta." };
  raw.routes[pcs[0]].push({ xp: 48.6, yp: 30.2, break: true, session: no, locationId: place });

  // What was still owed: one kept, the others recorded as the validator advises once their day is past.
  raw.commitments.filter(c => c.status === "pending").forEach((c, i) => Object.assign(c, i ? { status: "overdue" } : { status: "fulfilled", resolution: { eventId: id(3) } }));
  raw.commitments.push({ id: "fixture-answer", title: "Answer the letter", status: "pending", responsibleIds: [pcs[1]], setBy: { eventId: id(3), personId: "fixture-courier" }, deadline: { day: day + 3, precision: "exact" }, characterIds: [pcs[1]] });
  es.commitments["fixture-answer"] = { title: "Responder la carta" };
  const [first, second] = raw.arcs.filter(a => a.status === "active");
  // A moment more in the arc and, where its notes are translated, its place in the Spanish list (positional; an empty one falls back).
  const moment = (arc, beat) => { arc.beats.push(beat); const beats = es.arcs[arc.id] && es.arcs[arc.id].beats; if (beats) beats.push({}); };
  if (first) moment(first, { eventId: id(3), role: "revelation" });
  if (second) { moment(second, { eventId: id(2) }); second.status = "resolved"; second.resolution = "Settled at the inn."; es.arcs[second.id].resolution = "Resuelto en la posada."; }
  raw.battles.push({ id: "fixture-door", title: "Fixture: The Door", status: "finished", sides: [{ id: "party", participants: [{ id: pcs[0], outcome: "survived" }] }, { id: "stranger", participants: [{ id: "fixture-courier", outcome: "escaped", evidence: id(2) }] }],
    moments: [{ eventId: id(2), role: "outcome" }], outcomes: [{ side: "party", result: "victory", evidence: id(2) }] });
  es.battles["fixture-door"] = { title: "Prueba: La puerta" };
  // …and an old text corrected on the way.
  raw.events[0].summary += " (Reworded.)"; es.events[raw.events[0].id].summary += " (Corregido.)";
  return { raw, content: es, no, day };
}

module.exports = { withNextSession };
