// What the browser suites serve: the repository, with data/ taken from the frozen campaign (tests/fixtures/campaign-17),
// so a newly logged session changes none of their expectations. PUBLISHED is data/ itself (or CHRONICLE_DATA, another
// folder), for the checks that must hold of today's campaign (smoke.mjs › “published”).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const FROZEN = path.join(ROOT, "tests", "fixtures", "campaign-17");
export const PUBLISHED = path.resolve(process.env.CHRONICLE_DATA || path.join(ROOT, "data"));

// The file behind a site path ("data/events.json", "js/i18n.js"), or null when there is none.
export function siteFile(rel, data = FROZEN) {
  const inData = /^data[\\/]/.test(rel), base = inData ? data : ROOT, file = path.join(base, inData ? rel.slice(5) : rel);
  return file.startsWith(base + path.sep) && fs.existsSync(file) && !fs.statSync(file).isDirectory() ? file : null;
}
export const dataJson = (name, data = FROZEN) => JSON.parse(fs.readFileSync(path.join(data, name.replace(/^data\//, "")), "utf8"));

// SUITE_PART=<i>/<n>: this process runs one of n shares of its suite's checks, to run them side by side (together they are
// every check). Each check asks for its turn once, in order; the closing "no errors" checks run in every share.
const [part, parts] = (process.env.SUITE_PART || "1/1").split("/").map(Number);
let turn = 0;
export const myTurn = () => turn++ % parts === part - 1;
