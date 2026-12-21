const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const source = fs.readFileSync(path.join(__dirname, "../src/components/audit-event-icon.tsx"), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
const loaded = {};
vm.runInNewContext(compiled, { exports: loaded, require });
const render = (action, after) => renderToStaticMarkup(React.createElement(loaded.AuditEventIcon, { action, after }));

test("all 60 named audit events have renderable icon mappings", () => {
  const page = fs.readFileSync(path.join(__dirname, "../src/app/audit/page.tsx"), "utf8");
  const labels = page.slice(page.indexOf("const actionLabels"), page.indexOf("const entityLabels"));
  const actions = [...labels.matchAll(/"([^"]+)":/g)].map((match) => match[1]);
  assert.equal(actions.length, 60);
  for (const action of actions) {
    assert.ok(loaded.auditEventIcons[action], action);
    assert.match(render(action), /<(path|rect|circle|line|polyline)\b/);
  }
});

test("tracking enable and disable use the supplied distinct eye icons", () => {
  assert.match(render("kitchen.tracking_changed", { enabled: true }), /data-event-icon="Eye"/);
  assert.match(render("kitchen.tracking_changed", { enabled: false }), /data-event-icon="EyeOff"/);
});

test("unknown future events retain a safe receipt icon", () => {
  assert.match(render("future.event"), /data-event-icon="Receipt"/);
});
