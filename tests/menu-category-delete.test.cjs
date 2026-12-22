const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function fixture(count, denied = false) {
  const calls = [];
  const tx = {
    menuCategory: {
      findFirst: async query => { assert.equal(query.where.organizationId, 'org'); return { id: 'cat', name: 'Test', _count: { menuItems: count } }; },
      delete: async () => calls.push('delete'),
    },
    auditLog: { create: async query => { assert.equal(query.data.action, 'menu_category.deleted'); calls.push('audit'); } },
  };
  const mocks = {
    'next/cache': { revalidatePath: () => {} },
    '@/lib/auth': { requireOrganizationPermission: async permission => { assert.equal(permission, 'menu.manage'); if (denied) throw Error('denied'); return { id: 'user', organizationId: 'org' }; } },
    '@/lib/db': { db: { $transaction: async callback => callback(tx) } },
    '@/lib/menu-image': {}, '@/lib/menu-options': {},
  };
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync('src/app/settings/menu/actions.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(source, { exports, require: name => mocks[name] });
  const data = new FormData(); data.set('categoryId', 'cat');
  return { run: () => exports.deleteMenuCategory({}, data), calls };
}
test('empty category is permanently deleted and audited', async () => {
  const f = fixture(0); assert.ok((await f.run()).success); assert.deepEqual(f.calls, ['delete', 'audit']);
});
test('referenced category is retained', async () => {
  const f = fixture(1); assert.ok((await f.run()).error); assert.deepEqual(f.calls, []);
});
test('deletion requires menu permission', async () => {
  const f = fixture(0, true); await assert.rejects(f.run(), /denied/); assert.deepEqual(f.calls, []);
});
