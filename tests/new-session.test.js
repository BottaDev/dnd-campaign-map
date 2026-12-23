// Logging a session must not break a code test: the test files that read the published campaign run again on a copy of it
// with one more session (tests/next-session.js), written to a temporary folder. A test that fails only here names
// today's content: it belongs on the frozen campaign (tests/helpers.js).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("node:child_process");
const { Model, ROOT, loadRealData, loadContent } = require("./helpers");
const E = require("../js/chronicle-editor.js");
const { withNextSession } = require("./next-session.js");
require("../tools/feature-modules.js").loadFeatures();

const PUBLISHED = /\b(loadRealData|buildReal|loadContent|readJson\("data\/|readText\([`"]data\/)/;
const files = fs.readdirSync(__dirname).filter(f => f.endsWith(".test.js") && f !== path.basename(__filename) && PUBLISHED.test(fs.readFileSync(path.join(__dirname, f), "utf8")));

test("the published campaign with one more session: the validator accepts it and every test that reads it still passes", { skip: process.env.CHRONICLE_DATA ? "already on another campaign" : false }, () => {
  const next = withNextSession(loadRealData(), loadContent("es-AR")), dir = fs.mkdtempSync(path.join(os.tmpdir(), "chronicle-next-"));
  try {
    fs.mkdirSync(path.join(dir, "i18n"));
    Object.entries(next.raw).forEach(([name, v]) => fs.writeFileSync(path.join(dir, `${name}.json`), E.serialize(name, v)));
    fs.writeFileSync(path.join(dir, "i18n", "es-AR.json"), E.serialize("content", next.content));
    assert.equal(Model.latestSession(Model.build(next.raw)).no, next.no, "the new session is the latest");
    const env = { ...process.env, CHRONICLE_DATA: dir };
    delete env.NODE_TEST_CONTEXT;                                        // a run of its own, not a part of this one
    const run = args => spawnSync(process.execPath, args, { cwd: ROOT, env, encoding: "utf8" });
    const v = run([path.join("tools", "validate-data.js"), "--data", dir]);
    assert.equal(v.status, 0, `the validator:\n${v.stdout}${v.stderr}`);
    assert.ok(files.length >= 5, "the files that read the published campaign were found");
    const t = run(["--test", "--test-reporter=tap", ...files.map(f => path.join("tests", f))]);
    const failed = t.stdout.split("\n").filter(l => /^\s*not ok/.test(l)).map(l => l.trim());
    assert.equal(t.status, 0, `with session ${next.no} added:\n${failed.join("\n")}\n${t.stderr}`);
    assert.match(t.stdout, /# pass [1-9]/, "they did run");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
