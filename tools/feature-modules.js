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

// The only properties a feature may add to the base model's entities (§3 "Reverse indexes"): ordinary, enumerable
// properties. Everything else in the model must be the same with or without the features.
const EXTENSION_PROPS = ["when", "commitmentIds", "arcIds", "battleIds", "relationEdges", "relationEdgeIds"];
// The model as the base build makes it: function-valued keys dropped, the features' namespaces (any top-level key the
// base model does not have) left out by the caller, and EXTENSION_PROPS removed from every entity — for deep-equal tests.
function baseView(model, baseKeys) {
  const seen = new Map(), drop = new Set(EXTENSION_PROPS);
  const strip = v => {
    if (!v || typeof v !== "object") return v;
    if (seen.has(v)) return seen.get(v);
    if (v instanceof Map) { const out = new Map(); seen.set(v, out); v.forEach((x, k) => out.set(k, strip(x))); return out; }
    if (v instanceof Set) { const out = new Set(); seen.set(v, out); v.forEach(x => out.add(strip(x))); return out; }
    if (Array.isArray(v)) { const out = []; seen.set(v, out); v.forEach(x => out.push(strip(x))); return out; }
    const out = {}; seen.set(v, out);
    Object.keys(v).forEach(k => { if (!drop.has(k)) out[k] = strip(v[k]); });
    return out;
  };
  const keys = (baseKeys || Object.keys(model)).filter(k => typeof model[k] !== "function");
  return Object.fromEntries(keys.map(k => [k, strip(model[k])]));
}
module.exports = { FEATURES, FEATURE_MODULES, loadFeatures, EXTENSION_PROPS, baseView };
