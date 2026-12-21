// Runs the campaign features' own browser suites — tests/browser/<feature>.mjs for each feature in
// tools/feature-modules.js — one after another, each in its own process (npm run test:browser runs this after
// smoke.mjs and taller.mjs). A feature without a suite yet is listed and skipped; any failing suite fails the run.
//   FEATURES_ONLY=graph npm run test:browser      (a subset, as a regular expression over the feature ids)
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { FEATURES } = createRequire(import.meta.url)("../../tools/feature-modules.js");
const only = process.env.FEATURES_ONLY ? new RegExp(process.env.FEATURES_ONLY) : null;

let failed = 0;
for (const id of FEATURES.filter(f => !only || only.test(f))) {
  const file = path.join(HERE, `${id}.mjs`);
  if (!fs.existsSync(file)) { console.log(`skip ${id} (no tests/browser/${id}.mjs yet)`); continue; }
  console.log(`\n── ${id} ──`);
  const run = spawnSync(process.execPath, [file], { stdio: "inherit", env: process.env });
  if (run.status !== 0) { failed++; console.log(`FAIL ${id} (exit ${run.status})`); }
}
process.exit(failed ? 1 : 0);
