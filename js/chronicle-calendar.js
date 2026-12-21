// ── Chronicle calendar — the campaign's narrative calendar and its commitments
// Pure data module (no DOM; window.ChronicleCalendar in the page, module.exports in Node). Created as an empty, registered stub by
// the foundation (F0); its owner fills it in following docs/plans/CAMPAIGN_CALENDAR_PLAN.md and the contracts in
// docs/plans/SHARED_ARCHITECTURE.md (§3: ChronicleModel.use — build() writes only this feature's namespace).
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleCalendar = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  const extension = { id: "calendar", order: 10, files: ["commitments"], kinds: { commitment: m => m.commitmentById } };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension };
});
