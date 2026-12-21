// ── Chronicle battles — the battle log: battles, their sides, moments and outcomes
// Pure data module (no DOM; window.ChronicleBattles in the page, module.exports in Node). Created as an empty, registered stub by
// the foundation (F0); its owner fills it in following docs/plans/BATTLE_LOG_PLAN.md and the contracts in
// docs/plans/SHARED_ARCHITECTURE.md (§3: ChronicleModel.use — build() writes only this feature's namespace).
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleBattles = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  const extension = { id: "battles", order: 30, files: ["battles"], kinds: { battle: m => m.battleById } };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension };
});
