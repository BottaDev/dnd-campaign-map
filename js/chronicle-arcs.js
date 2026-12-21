// ── Chronicle arcs — narrative arcs across sessions, people, quests and places
// Pure data module (no DOM; window.ChronicleArcs in the page, module.exports in Node). Created as an empty, registered stub by
// the foundation (F0); its owner fills it in following docs/plans/NARRATIVE_ARCS_PLAN.md and the contracts in
// docs/plans/SHARED_ARCHITECTURE.md (§3: ChronicleModel.use — build() writes only this feature's namespace).
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleArcs = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  const extension = { id: "arcs", order: 20, files: ["arcs"], kinds: { arc: m => m.arcById } };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension };
});
