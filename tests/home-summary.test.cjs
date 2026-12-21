const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

function load(file, mocks = {}) {
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(source, { exports, require: (name) => name.endsWith(".css") ? {} : name in mocks ? mocks[name] : require(name) });
  return exports;
}

const sales = load("src/lib/net-sales.ts");

test("net sales deduct all successful refunds supplied by the query", () => {
  assert.equal(sales.netSalesSatang({ totalSatang: 10000, refunds: [{ amountSatang: 1500 }, { amountSatang: 500 }] }), 8000);
  assert.equal(sales.netSalesSatang({ totalSatang: 10000, refunds: [] }), 10000);
});

function homeFixture(allowed) {
  const calls = [];
  const record = (name, result) => async (query) => { calls.push({ name, query }); return result; };
  const page = load("src/app/page.tsx", {
    "next/image": { default: () => null },
    "next/link": { default: ({ children, href }) => React.createElement("a", { href }, children) },
    "next/server": { connection: async () => {} },
    "@/components/app-shell": { AppShell: ({ children }) => children },
    "@/components/pos-icon": { PosIcon: () => null },
    "@/lib/auth": {
      requireAuthenticatedUser: async () => ({ organizationId: "org-a", roleAssignments: [] }),
      getPermissionScope: () => ({ allBranches: false, branchIds: ["branch-a"] }),
    },
    "@/lib/authorization": { userHasPermission: () => allowed },
    "@/lib/report-period": { bangkokDateKey: () => "2026-11-05" },
    "@/lib/net-sales": sales,
    "@/lib/db": { db: {
      bill: { findMany: record("sales", [{ totalSatang: 10000, refunds: [{ amountSatang: 2000 }] }]) },
      serviceRequest: { count: record("requests", 3) },
      printAgent: { count: record("agents", 2) },
    } },
  }).default;
  return { page, calls };
}

test("home shows real totals and scopes each query to authorized organization and branches", async () => {
  const { page, calls } = homeFixture(true);
  const html = renderToStaticMarkup(await page());
  assert.match(html, /80\.00/);
  assert.match(html, />3 <small>รายการ/);
  assert.match(html, />2 <small>เครื่อง/);
  assert.equal(calls.length, 3);
  for (const { query } of calls) {
    assert.equal(query.where.branch.organizationId, "org-a");
    assert.equal(JSON.stringify(query.where.branchId), '{"in":["branch-a"]}');
  }
  const saleQuery = calls.find((call) => call.name === "sales").query;
  assert.equal(saleQuery.where.createdAt.gte.toISOString(), "2026-11-04T17:00:00.000Z");
  assert.equal(saleQuery.where.createdAt.lt.toISOString(), "2026-11-05T17:00:00.000Z");
  assert.equal(saleQuery.select.refunds.where.status, "SUCCEEDED");
  assert.equal(JSON.stringify(calls.find((call) => call.name === "requests").query.where.status.in), '["OPEN","ACKNOWLEDGED"]');
});

test("home does not query protected metrics without their permissions", async () => {
  const { page, calls } = homeFixture(false);
  const html = renderToStaticMarkup(await page());
  assert.equal(calls.length, 0);
  assert.match(html, /—/);
});
