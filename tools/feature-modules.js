// The campaign features' pure modules, in order (docs/plans/SHARED_ARCHITECTURE.md §3). Each registers itself with
// ChronicleModel.use when it is loaded; tools/validate-data.js and the tests load this same list (the page loads them
// with <script> tags in index.html, the Taller through the page). Kept by the Technical Lead.
"use strict";
const path = require("path");
const FEATURES = ["calendar", "arcs", "battles", "graph", "now"];
const FEATURE_MODULES = FEATURES.map(f => path.join(__dirname, "..", "js", `chronicle-${f}.js`));
// Loads every feature module (once per process) and returns the model they registered with.
function loadFeatures() {
  FEATURE_MODULES.forEach(file => require(file));
  return require("../js/chronicle-model.js");
}
module.exports = { FEATURES, FEATURE_MODULES, loadFeatures };
