// ── Chronicle views — the registry the campaign features' views plug into ────
// Pure bookkeeping, no DOM: each feature's view module (js/chronicle-<feature>-view.js) calls register() once at load;
// index.html asks the registry what to render in its fixed slots. The contract is docs/plans/SHARED_ARCHITECTURE.md §7:
//
//   ChronicleViews.register({
//     id, order,                                   // calendar 10, arcs 20, battles 30, graph 40, now 50
//     section: { id, has(model), render(ui) },     // a section of its own (arcs, battles, now); has() false → no tab
//     modes:   { <section>: { <mode>: { label(ui), render(ui, arg) } } },   // e.g. chronicle/calendar, characters/graph
//     details: { <kind>: { render(ui, id) } },     // → [meta, element] | null (null = not found)
//     blocks:  { <kind>(ui, entity) },             // end of an entity page; null when there is nothing to show
//     actions: { <kind>(ui, entity) },             // links in the page's action row; null when none
//     searchRow(ui, kind, entity, q),              // → { title, sub, icon, icoCls } for its own kinds, else null
//   })
//
// Everything a view renders goes through the `ui` facade index.html gives it; a view never reaches into the page.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleViews = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const VIEWS = [];
  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);

  function register(view) {
    if (!isObj(view) || typeof view.id !== "string" || !view.id) throw new Error("ChronicleViews.register: a view needs an id");
    const at = VIEWS.findIndex(v => v.id === view.id);
    if (at >= 0) VIEWS[at] = view; else VIEWS.push(view);
    VIEWS.sort((a, b) => (a.order || 0) - (b.order || 0) || a.id.localeCompare(b.id));
    return view;
  }
  const list = () => VIEWS.slice();

  // The view that owns a section of its own (arcs, battles, now), or null.
  const sectionOf = id => {
    const v = VIEWS.find(x => isObj(x.section) && x.section.id === id && typeof x.section.render === "function");
    return v ? { owner: v.id, ...v.section } : null;
  };
  // The registered modes of a base section, in view order: [{ id, owner, label, render }].
  const modesOf = section => VIEWS.flatMap(v => {
    const m = isObj(v.modes) && isObj(v.modes[section]) ? v.modes[section] : null;
    return m ? Object.entries(m).filter(([, x]) => isObj(x) && typeof x.render === "function").map(([id, x]) => ({ id, owner: v.id, ...x })) : [];
  });
  // The detail renderer of a kind no base page handles (arc, battle, commitment), or null.
  const detailOf = kind => {
    const v = VIEWS.find(x => isObj(x.details) && isObj(x.details[kind]) && typeof x.details[kind].render === "function");
    return v ? { owner: v.id, ...v.details[kind] } : null;
  };
  // Every view's block / action for a kind, in order: [{ owner, fn }].
  const slot = (name, kind) => VIEWS.filter(v => isObj(v[name]) && typeof v[name][kind] === "function").map(v => ({ owner: v.id, fn: v[name][kind] }));
  const blocksFor = kind => slot("blocks", kind);
  const actionsFor = kind => slot("actions", kind);
  // The first view that renders a search row for this kind.
  const searchRowsFor = () => VIEWS.filter(v => typeof v.searchRow === "function").map(v => ({ owner: v.id, fn: v.searchRow }));

  return { register, list, sectionOf, modesOf, detailOf, blocksFor, actionsFor, searchRowsFor };
});
