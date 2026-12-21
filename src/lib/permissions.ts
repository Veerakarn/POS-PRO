export const permissionCatalog = [
  { key: "organization.manage", label: "ตั้งค่าองค์กร", description: "แก้ข้อมูลหลักของร้าน", scope: "organization" },
  { key: "branch.manage", label: "จัดการสาขา", description: "เพิ่มและตั้งค่าสาขา", scope: "organization" },
  { key: "menu.manage", label: "จัดการเมนูกลาง", description: "หมวดหมู่ เมนู ราคา และสูตรกลาง", scope: "organization" },
  { key: "user.manage", label: "จัดการพนักงาน", description: "บัญชี บทบาท PIN และสิทธิ์", scope: "organization" },
  { key: "table.manage", label: "จัดการโต๊ะและ QR", description: "ตั้งค่า ย้าย และรวมโต๊ะภายในสาขา", scope: "branch" },
  { key: "pos.use", label: "รับออเดอร์ที่ Counter POS", description: "เปิดโต๊ะและบันทึก/เพิ่มรายการอาหาร", scope: "branch" },
  { key: "kitchen.view", label: "เข้าหน้าคิวครัว", description: "ดูคิวและอัปเดตสถานะรายการที่จุดผลิตครัว", scope: "branch" },
  { key: "kitchen.manage", label: "ตั้งค่าการทำงานครัว", description: "เปิดหรือปิดการติดตามสถานะอาหารของสาขา", scope: "branch" },
  { key: "bar.view", label: "เข้าหน้าคิวบาร์", description: "ดูคิวและอัปเดตสถานะรายการที่จุดผลิตบาร์", scope: "branch" },
  { key: "service.manage", label: "ดูแลคำขอจากโต๊ะ", description: "รับเรื่องเรียกพนักงานและคำขอเช็กบิล", scope: "branch" },
  { key: "payment.receive", label: "รับชำระและปิดบิล", description: "บันทึกการรับชำระและปิดบิลที่ชำระครบ", scope: "branch" },
  { key: "bill.split", label: "แยกบิล", description: "แยกบิลตามรายการอาหาร", scope: "branch" },
  { key: "bill.discount", label: "ให้ส่วนลด", description: "ใช้ส่วนลด โปรโมชั่น หรือแลกแต้ม", scope: "branch" },
  { key: "order.cancel", label: "ยกเลิกรายการอาหาร", description: "ยกเลิกรายการพร้อมบันทึกเหตุผลและคืนสต็อก", scope: "branch" },
  { key: "bill.void", label: "ยกเลิกบิล", description: "ยกเลิกบิลที่ยังเปิดอยู่พร้อมบันทึกเหตุผล", scope: "branch" },
  { key: "payment.refund", label: "คืนเงิน", description: "บันทึกรายการคืนเงินพร้อมเหตุผล", scope: "branch" },
  { key: "sales.view", label: "ดูรายการขาย", description: "ค้นและดูบิลย้อนหลังโดยไม่สามารถคืนเงิน", scope: "branch" },
  { key: "cashshift.operate", label: "เปิด/ปิดกะของตัวเอง", description: "เปิดกะและปิดเฉพาะกะของบัญชีตนเอง", scope: "branch" },
  { key: "cashshift.manage", label: "ดูแลกะสาขา", description: "ดูประวัติกะของสาขาและกำหนดช่องทางชำระ", scope: "branch" },
  { key: "payment.configure", label: "จัดการการตั้งค่าการชำระ", description: "จัดการข้อมูลภาษีและการตั้งค่าชำระของสาขา", scope: "branch" },
  { key: "inventory.manage", label: "วัตถุดิบและสต็อก", description: "รับเข้า ตรวจนับ ของเสีย และต้นทุน", scope: "branch" },
  { key: "printer.manage", label: "เครื่องพิมพ์", description: "ตั้งค่าเครื่องพิมพ์และงานพิมพ์", scope: "branch" },
  { key: "report.view", label: "ดูรายงาน", description: "ยอดขายและภาพรวมของสาขาที่ได้รับสิทธิ์", scope: "branch" },
] as const;

export type PermissionKey = (typeof permissionCatalog)[number]["key"];

const catalogPermissionKeys = new Set<string>(permissionCatalog.map((permission) => permission.key));
export const legacyPermissionKeys = new Set(["payment.manage"]);
export const knownPermissionKeys = new Set([...catalogPermissionKeys, ...legacyPermissionKeys]);
export const organizationPermissionKeys = new Set<string>(
  permissionCatalog.filter((permission) => permission.scope === "organization").map((permission) => permission.key),
);

export const legacyPaymentPermissionAliases = new Set([
  "payment.receive",
  "bill.split",
  "bill.discount",
  "order.cancel",
  "bill.void",
  "payment.refund",
  "sales.view",
  "cashshift.operate",
  "cashshift.manage",
  "payment.configure",
]);

const managerBranchPermissions = [
  "table.manage", "pos.use", "kitchen.view", "kitchen.manage", "bar.view", "service.manage",
  "payment.receive", "bill.split", "bill.discount", "order.cancel", "bill.void", "payment.refund",
  "sales.view", "cashshift.operate", "cashshift.manage", "payment.configure", "inventory.manage",
  "printer.manage", "report.view",
] as const;

export const roleTemplates = [
  { name: "ผู้จัดการสาขา", description: "ดูแลการทำงานประจำวันและจัดการข้อยกเว้นของสาขา", permissions: managerBranchPermissions },
  { name: "แคชเชียร์", description: "รับออเดอร์ รับชำระ แยกบิล และจัดการกะของตนเอง", permissions: ["pos.use", "service.manage", "payment.receive", "bill.split", "cashshift.operate"] },
  { name: "พนักงานบริการ", description: "รับออเดอร์และดูแลคำขอจากโต๊ะ", permissions: ["pos.use", "service.manage"] },
  { name: "ครัว", description: "ดูคิวครัวและอัปเดตสถานะอาหาร", permissions: ["kitchen.view"] },
  { name: "บาร์", description: "ดูคิวบาร์และอัปเดตสถานะเครื่องดื่ม", permissions: ["bar.view"] },
  { name: "สต็อก", description: "ดูแลวัตถุดิบและสต็อกของสาขา", permissions: ["inventory.manage"] },
  { name: "บัญชี", description: "ดูรายงานและรายการขายโดยไม่มีสิทธิ์คืนเงิน", permissions: ["report.view", "sales.view"] },
] as const;

export const operationalRoleTemplates = roleTemplates.slice(2);

export function missingRoleTemplates(existingRoleNames: readonly string[]) {
  const existing = new Set(existingRoleNames);
  return roleTemplates.filter((template) => !existing.has(template.name));
}

function stringPermissions(value: unknown) {
  return Array.isArray(value) ? value.filter((permission): permission is string => typeof permission === "string") : [];
}

export function resolveRolePermissions(roleName: string, value: unknown, isSystem = false): string[] {
  const stored = stringPermissions(value);
  if (isSystem && roleName === "Owner" && !stored.length) return [...catalogPermissionKeys].sort();

  if (roleName === "ผู้จัดการสาขา" && stored.includes("payment.manage")) {
    return [...new Set([...stored.filter((permission) => permission !== "payment.manage" && knownPermissionKeys.has(permission)), ...managerBranchPermissions])].sort();
  }

  if (roleName === "แคชเชียร์" && stored.includes("payment.manage")) {
    return [...new Set([
      ...stored.filter((permission) => permission !== "payment.manage" && knownPermissionKeys.has(permission)),
      "payment.receive", "bill.split", "cashshift.operate",
    ])].sort();
  }

  if (roleName === "ครัว / บาร์") {
    return [...new Set(stored.filter((permission) => permission !== "payment.manage" && knownPermissionKeys.has(permission)))].sort();
  }

  return [...new Set(stored.filter((permission) => knownPermissionKeys.has(permission)))].sort();
}

export function normalizePermissions(values: string[]) {
  return [...new Set(values.filter((permission) => catalogPermissionKeys.has(permission)))].sort();
}
