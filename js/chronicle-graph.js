// ── Chronicle graph — the relationship graph between people, creatures, deities and factions
// Pure data module (no DOM; window.ChronicleGraph in the page, module.exports in Node). Created as an empty, registered stub by
// the foundation (F0); its owner fills it in following docs/plans/RELATIONSHIP_GRAPH_PLAN.md and the contracts in
// docs/plans/SHARED_ARCHITECTURE.md (§3: ChronicleModel.use — build() writes only this feature's namespace).
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleGraph = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  const extension = { id: "graph", order: 40 };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension };
});
