// ── Chronicle calendar — view
// Browser only: registers this feature's section / modes / details / blocks / actions / search rows with
// ChronicleViews (docs/plans/SHARED_ARCHITECTURE.md §7), rendering React elements through the ui facade (ui.h).
// Created as an empty, registered stub by the foundation (F0); its owner fills it in (docs/plans/CAMPAIGN_CALENDAR_PLAN.md).
(function (root) {
  const Views = root.ChronicleViews;
  if (!Views) return;
  Views.register({ id: "calendar", order: 10 });
})(typeof self !== "undefined" ? self : this);
