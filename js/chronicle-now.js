// ── Chronicle now — the campaign dashboard «Now»: where the story stands
// Pure data module (no DOM; window.ChronicleNow in the page, module.exports in Node). Created as an empty, registered stub by
// the foundation (F0); its owner fills it in following docs/plans/CAMPAIGN_DASHBOARD_PLAN.md and the contracts in
// docs/plans/SHARED_ARCHITECTURE.md (§3: ChronicleModel.use — build() writes only this feature's namespace).
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleNow = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  const extension = { id: "now", order: 50 };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension };
});
