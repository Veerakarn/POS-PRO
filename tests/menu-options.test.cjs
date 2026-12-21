const { test } = require("node:test");
const assert = require("node:assert/strict");

test("menu groups validate unique names and choices", async () => {
  const { optionGroupsSchema } = await import("../src/lib/menu-options.ts");
  const group = { name: "ความเผ็ด", required: true, choices: ["ไม่เผ็ด", "เผ็ดน้อย"] };
  assert.equal(optionGroupsSchema.safeParse([group]).success, true);
  assert.equal(optionGroupsSchema.safeParse([group, group]).success, false);
  assert.equal(optionGroupsSchema.safeParse([{ ...group, choices: ["เผ็ด", "เผ็ด"] }]).success, false);
});

test("order notes include validated choices and free text", async () => {
  const { formatOrderNote } = await import("../src/lib/menu-options.ts");
  const groups = [{ name: "ความเผ็ด", required: true, choices: ["ไม่เผ็ด", "เผ็ดน้อย"] }];
  assert.equal(formatOrderNote(groups, { "ความเผ็ด": "เผ็ดน้อย" }, " ไม่ใส่ผัก "), "ความเผ็ด: เผ็ดน้อย · หมายเหตุ: ไม่ใส่ผัก");
  assert.throws(() => formatOrderNote(groups, {}, ""));
  assert.throws(() => formatOrderNote(groups, { "ความเผ็ด": "อื่นๆ" }, ""));
  assert.throws(() => formatOrderNote(groups, { "ความเผ็ด": "ไม่เผ็ด" }, "x".repeat(201)));
  assert.equal(formatOrderNote([], {}, ""), null);
});
