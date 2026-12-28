// Shorter, never rewritten: what a list shows of a text it cannot hold whole (ChronicleModel.firstClause), a party
// member's class (classOf), and the few words that stand for a phrase (locales › fact, view).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, buildFrozen, buildReal } = require("./helpers");
const clause = t => { const r = Model.firstClause(t); return [r.text, r.cut]; };

test("1 · firstClause: up to the first full stop, semicolon or colon that ends a clause", () => {
  assert.deepEqual(clause("Mortis volvió del Páramo Sombrío. Está cansado."), ["Mortis volvió del Páramo Sombrío.", true]);
  assert.deepEqual(clause("No la va a acompañar más; el vínculo se quebró."), ["No la va a acompañar más", true], "a semicolon goes");
  assert.deepEqual(clause("Un pacto con Torog: ella lo lleva a la forja."), ["Un pacto con Torog", true], "and a colon");
  assert.deepEqual(clause("Una sola frase, con comas, sin cortar."), ["Una sola frase, con comas, sin cortar.", false], "whole: nothing was cut");
  assert.deepEqual(clause("Sin punto final"), ["Sin punto final", false]);
  assert.deepEqual(clause("Dos cosas:"), ["Dos cosas", false]);
  assert.deepEqual([clause(""), clause(null), clause("   ")], [["", false], ["", false], ["", false]]);
});

test("2 · firstClause: the log's doubts stay, and what is inside brackets, quotes or dashes is never cut", () => {
  assert.deepEqual(clause("Se liberó con un pacto con Torog (?): lo lleva a la forja."), ["Se liberó con un pacto con Torog (?)", true]);
  assert.deepEqual(clause("Entró (a oscuras; solo. Sin luz) al foso; cayó"), ["Entró (a oscuras; solo. Sin luz) al foso", true]);
  assert.deepEqual(clause("Lleva una piedra —residuum: conjurado por Torog— y una página; la primera sigue allá."), ["Lleva una piedra —residuum: conjurado por Torog— y una página", true]);
  assert.deepEqual(clause("Mortis — el mago: ese — duerme. Despierta."), ["Mortis — el mago: ese — duerme.", true]);
  assert.deepEqual(clause("Una pausa — y nada más; sigue."), ["Una pausa — y nada más", true], "a dash that nothing closes is only a pause");
  assert.deepEqual(clause("Dice «ven; ya» y sale. Fin."), ["Dice «ven; ya» y sale.", true]);
  assert.deepEqual(clause("Queda abierto (sin cerrar; sigue."), ["Queda abierto (sin cerrar", true], "a bracket nobody closed holds nothing");
});

test("3 · firstClause: numbers, hours, abbreviations, initials and ellipses are no end", () => {
  assert.deepEqual(clause("Perdió 3.5 litros a las 10:30. Duerme."), ["Perdió 3.5 litros a las 10:30.", true]);
  assert.deepEqual(clause("Habla con el Sr. Elías y la Dra. Vex. Se va."), ["Habla con el Sr. Elías y la Dra. Vex.", true]);
  assert.deepEqual(clause("J. R. Locus llega. Se va."), ["J. R. Locus llega.", true]);
  assert.deepEqual(clause("Duerme... y ronca. Fin."), ["Duerme... y ronca.", true]);
  assert.deepEqual(clause("Oro, armas, etc. y más. Fin."), ["Oro, armas, etc. y más.", true]);
  assert.deepEqual(clause("Oro, armas, etc. Luego, nada."), ["Oro, armas, etc.", true]);
});

test("4 · firstClause never rewrites: what it gives opens the recorded text, letter by letter, in every log and language", () => {
  ["es-AR", "en"].forEach(l => [buildFrozen(l), buildReal(l)].forEach(m => {
    const texts = [...m.sessions.flatMap(s => [s.startedHere, s.endedHere, ...(s.effects || [])]), ...m.quests.map(q => q.summary), ...m.events.map(e => e.summary)].filter(Boolean);
    assert.ok(texts.length > 100);
    texts.forEach(t => {
      const { text, cut } = Model.firstClause(t), whole = t.trim();
      assert.ok(text && whole.startsWith(text), t);
      assert.doesNotMatch(text, /[;:]$/, t);
      assert.equal(cut, /[^\s;:]/.test(whole.slice(text.length).replace(/^[;:]/, "")), t);
      assert.equal((text.match(/\(/g) || []).length, (text.match(/\)/g) || []).length, `a bracket cut open: ${text}`);
    });
  }));
});

test("5 · classOf: the class of each half of a role, in both languages; nothing without one", () => {
  assert.equal(Model.classOf({ role: "Mago · Escuela de Nigromancia / Clérigo · Dominio de la Muerte" }), "Mago / Clérigo");
  assert.equal(Model.classOf({ role: "Fighter · Battle Master" }), "Fighter");
  assert.equal(Model.classOf({ role: "Ranger" }), "Ranger");
  assert.deepEqual([{ role: "" }, {}, null].map(Model.classOf), ["", "", ""]);
  const of = l => Object.fromEntries(buildFrozen(l).pcs.map(p => [p.id, Model.classOf(p)]));
  assert.deepEqual(of("es-AR"), { ayante: "Guerrero", ereldra: "Bruja", mortis: "Mago / Clérigo", sorfon: "Paladín" });
  assert.deepEqual(of("en"), { ayante: "Fighter", ereldra: "Warlock", mortis: "Wizard / Cleric", sorfon: "Paladin" });
});

test("6 · a fact in few words always has its whole phrase, in both languages, and an icon", () => {
  const html = require("./helpers").readText("index.html"), kinds = [...html.match(/const FACT_ICON = \{([^}]*)\}/)[1].matchAll(/(\w+):"/g)].map(m => m[1]).sort();
  for (const code of ["es-AR", "en"]) {
    const t = I18N.createTranslator(code), dict = I18N.dicts[code].fact;
    assert.deepEqual(Object.keys(dict).filter(k => !k.endsWith("Full")).sort(), kinds, `${code}: each one has its icon`);
    kinds.forEach(k => {
      const p = { n: 17, count: 12, date: "3 ene 2026", day: "≈ Día 41" }, short = t(`fact.${k}`, p), full = t(`fact.${k}Full`, p);
      assert.ok(short && full && full.length > short.length && !/[{}]/.test(short + full), `${code} ${k}: «${short}» / «${full}»`);
    });
    ["compact", "detailed"].forEach(v => assert.ok(t(`view.${v}`) && t(`view.${v}Title`)));
  }
});
