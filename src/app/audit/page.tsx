import { AuditBranchSelect } from "@/components/audit-branch-select";
import { AuditEventIcon } from "@/components/audit-event-icon";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { AppShell } from "@/components/app-shell";
import { AuditFilters } from "@/components/audit-filters";
import { auditCategories } from "@/lib/audit-categories";
import { bangkokDateKey } from "@/lib/report-period";
import { getPermissionScope, requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";

const actionLabels: Record<string, string> = {
  "organization.initialized": "สร้างร้านและสาขาแรก",
  "branch.created": "เพิ่มสาขา",
  "branch.deleted": "ลบสาขา",
  "auth.login_succeeded": "เข้าสู่ระบบสำเร็จ",
  "owner-registration": "สมัครเจ้าของร้าน",
  "user.created": "เพิ่มพนักงาน",
  "user.updated": "แก้ไขข้อมูลพนักงาน",
  "user.pin_changed": "เปลี่ยนรหัสส่วนตัว",
  "user.pin_reset": "ตั้งรหัสส่วนตัวใหม่ให้พนักงาน",
  "role.created": "สร้างบทบาทพนักงาน",
  "role.updated": "แก้ไขบทบาทพนักงาน",
  "role_assignment.created": "มอบหมายบทบาทให้พนักงาน",
  "role_assignment.scope_changed": "เปลี่ยนขอบเขตสาขาของบทบาทพนักงาน",
  "role_assignment.removed": "ถอดถอนบทบาทพนักงาน",
  "payment.received_at_counter": "รับชำระเงิน",
  "payment.refunded": "คืนเงิน",
  "bill.discount_applied": "ใช้ส่วนลด",
  "bill.promotion_applied": "ใช้โปรโมชั่น",
  "bill.member_linked": "ผูกสมาชิกกับบิล",
  "bill.member_points_redeemed": "แลกแต้มสมาชิก",
  "bill.split_created": "สร้างบิลแยก",
  "bill.voided": "ยกเลิกบิล",
  "order_item.cancelled": "ยกเลิกรายการอาหาร",
  "kitchen.order_status_updated": "อัปเดตสถานะอาหารจากครัว",
  "kitchen.tracking_changed": "เปิด–ปิดการติดตามสถานะอาหาร",
  "table.opened_from_counter": "เปิดโต๊ะ",
  "table.moved": "ย้ายโต๊ะ",
  "table.merged": "รวมโต๊ะ",
  "table.check_bill_requested_from_counter": "เรียกเช็กบิล",
  "table.qr_reprinted_from_counter": "พิมพ์คิวอาร์โค้ดโต๊ะซ้ำ",
  "cash_shift.opened": "เปิดกะเงินสด",
  "cash_shift.closed": "ปิดกะเงินสด",
  "order.submitted_from_counter": "ส่งออเดอร์จากเคาน์เตอร์",
  "order.submitted_from_qr": "ลูกค้าส่งออเดอร์ผ่านคิวอาร์โค้ด",
  "ingredient.active_changed": "เปลี่ยนสถานะวัตถุดิบ",
  "recipe.updated": "แก้ไขสูตรอาหาร",
  "menu_category.created": "เพิ่มหมวดหมู่เมนู",
  "menu_category.archived": "ปิดการใช้งานหมวดหมู่เมนู",
  "menu_category.restored": "เปิดการใช้งานหมวดหมู่เมนู",
  "table.deactivated": "ปิดการใช้งานโต๊ะ",
  "table.restored": "เปิดการใช้งานโต๊ะ",
  "membership.settings_updated": "เปลี่ยนกติกาสะสมแต้ม",
  "user.deactivated": "ปิดใช้งานบัญชีผู้ใช้",
  "user.activated": "เปิดใช้งานบัญชีผู้ใช้",
  "menu_item.created": "เพิ่มเมนู",
  "menu_item.updated": "แก้ไขเมนู",
  "menu_item.archived": "ปิดการใช้งานเมนู",
  "production_station.created": "เพิ่มจุดเตรียมอาหาร",
  "menu_item.routed_to_station": "กำหนดจุดเตรียมเมนู",
  "payment_method.created": "เพิ่มช่องทางชำระเงิน",
  "print_agent.created": "เพิ่มตัวเชื่อมต่อเครื่องพิมพ์",
  "print_agent.token_rotated": "เปลี่ยนรหัสเชื่อมต่อเครื่องพิมพ์",
  "print_job.test_queued": "ส่งงานทดสอบไปเครื่องพิมพ์",
  "print_job.retried": "ส่งงานพิมพ์ซ้ำ",
  "print_job.reprinted": "พิมพ์เอกสารซ้ำ",
  "print_route.created": "เพิ่มเส้นทางงานพิมพ์",
  "print_route.deleted": "ลบเส้นทางงานพิมพ์",
  "table.created": "เพิ่มโต๊ะ",
  "qr-order": "ลูกค้าส่งออเดอร์ผ่านคิวอาร์โค้ด",
  "qr-service": "ลูกค้าส่งคำขอผ่านคิวอาร์โค้ด",
};

const entityLabels: Record<string, string> = {
  Organization: "ร้าน",
  Branch: "สาขา",
  User: "พนักงาน",
  Role: "บทบาทพนักงาน",
  RoleAssignment: "สิทธิ์พนักงาน",
  Bill: "บิล",
  Payment: "การชำระเงิน",
  Refund: "การคืนเงิน",
  TableSession: "รอบการใช้โต๊ะ",
  RestaurantTable: "โต๊ะ",
  Order: "ออเดอร์",
  OrderItem: "รายการอาหาร",
  CashShift: "กะเงินสด",
  Ingredient: "วัตถุดิบ",
  Recipe: "สูตรอาหาร",
  MenuItem: "เมนู",
  MenuCategory: "หมวดหมู่อาหาร",
  MembershipSettings: "กติกาสมาชิกและแต้ม",
  ProductionStation: "จุดเตรียมอาหาร",
  PaymentMethodSetting: "ช่องทางชำระเงิน",
  PrintAgent: "ตัวเชื่อมต่อเครื่องพิมพ์",
  PrintJob: "งานพิมพ์",
  PrintRoutingRule: "เส้นทางงานพิมพ์",
};

const fieldLabels: Record<string, string> = {
  name: "ชื่อ",
  displayName: "ชื่อพนักงาน",
  email: "อีเมล",
  phone: "เบอร์โทรศัพท์",
  description: "รายละเอียด",
  reason: "เหตุผล",
  status: "สถานะ",
  isActive: "สถานะการใช้งาน",
  mustChangePin: "ต้องเปลี่ยนรหัสส่วนตัว",
  roleName: "บทบาท",
  branchName: "สาขา",
  tableName: "โต๊ะ",
  billNumber: "เลขที่บิล",
  code: "รหัส",
  method: "ช่องทางชำระเงิน",
  amountSatang: "จำนวนเงิน",
  openingCashSatang: "เงินสดตั้งต้น",
  expectedCashSatang: "เงินสดที่ควรมี",
  closingCashSatang: "เงินสดที่นับได้",
  differenceSatang: "เงินสดส่วนต่าง",
  cashIn: "เงินสดรับเข้า",
  cashOut: "เงินสดจ่ายออก",
  quantity: "จำนวน",
  earnEveryBaht: "ยอดซื้อที่กำหนด (บาท)",
  pointsPerInterval: "แต้มที่ได้รับ",
  redemptionCapPercent: "เพดานแลกแต้ม (% ของบิล)",
  balanceAfter: "ยอดคงเหลือหลังทำรายการ",
  unit: "หน่วย",
  kind: "ประเภท",
  value: "มูลค่าส่วนลด",
  permissions: "สิทธิ์การใช้งาน",
  copies: "จำนวนสำเนา",
  documentType: "ประเภทเอกสาร",
  paperWidth: "หน้ากระดาษ",
  connection: "การเชื่อมต่อ",
  endpoint: "ที่อยู่เครื่องพิมพ์",
  printQueued: "จำนวนงานพิมพ์ที่ส่งแล้ว",
  stockRestored: "คืนวัตถุดิบเข้าสต็อกแล้ว",
  closedSession: "ปิดรอบโต๊ะแล้ว",
  lines: "รายการวัตถุดิบ",
  selections: "รายการที่เลือก",
};

const valueLabels: Record<string, string> = {
  OPEN: "เปิดอยู่",
  CLOSED: "ปิดแล้ว",
  CANCELLED: "ยกเลิกแล้ว",
  ACTIVE: "เปิดใช้งาน",
  INACTIVE: "ปิดใช้งาน",
  CASH: "เงินสด",
  CARD: "บัตรเครดิต/เดบิต",
  QR_PAYMENT: "โอนเงิน",
  BANK_TRANSFER: "โอนเงิน",
  OTHER: "ช่องทางอื่น",
  FIXED: "ลดเป็นจำนวนเงิน",
  PERCENT: "ลดเป็นเปอร์เซ็นต์",
  COUNTER: "เคาน์เตอร์",
  QR: "คิวอาร์โค้ดโต๊ะ",
  PREPARING: "กำลังเตรียม",
  READY: "พร้อมเสิร์ฟ",
  PARTIALLY_PAID: "ชำระแล้วบางส่วน",
  PAID: "ชำระแล้ว",
  REFUNDED: "คืนเงินแล้ว",
  SUCCEEDED: "สำเร็จ",
  FAILED: "ไม่สำเร็จ",
  QUEUED: "รอดำเนินการ",
  PENDING: "รอดำเนินการ",
  ACKNOWLEDGED: "รับเรื่องแล้ว",
  CHECK_REQUESTED: "รอเช็กบิล",
  PAYMENT_IN_PROGRESS: "กำลังชำระเงิน",
  SUBMITTED: "ส่งรายการแล้ว",
  COOKING: "กำลังปรุง",
  SERVED: "เสิร์ฟแล้ว",
  COMPLETED: "เสร็จสิ้น",
  VOIDED: "ยกเลิกแล้ว",
  NEW: "รายการใหม่",
  CLAIMED: "รับงานพิมพ์แล้ว",
  RESOLVED: "เสร็จสิ้น",
  PRINTING: "กำลังพิมพ์",
  PRINTED: "พิมพ์แล้ว",
  KG: "กิโลกรัม",
  GRAM: "กรัม",
  LITER: "ลิตร",
  PIECE: "ชิ้น",
};

function fieldLabel(key: string) {
  return fieldLabels[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ");
}

function readableValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "ไม่มีข้อมูล";
  if (/id$/i.test(key)) return "เชื่อมโยงรายการแล้ว";
  if (typeof value === "boolean") {
    if (key === "isActive") return value ? "เปิดใช้งาน" : "ปิดใช้งาน";
    if (key === "stockRestored") return value ? "ใช่" : "ไม่ใช่";
    return value ? "ใช่" : "ไม่ใช่";
  }
  if (typeof value === "number" && /Satang$/.test(key)) {
    return new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(value / 100);
  }
  if (typeof value === "string") {
    if (/Satang$/.test(key) && /^-?\d+(\.\d+)?$/.test(value)) {
      return new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(Number(value) / 100);
    }
    if (/^[a-z0-9_-]{20,}$/i.test(value)) return "บันทึกแล้ว";
    return valueLabels[value] ?? value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => typeof item === "object" && item !== null
      ? Object.entries(item).map(([childKey, childValue]) => `${fieldLabel(childKey)}: ${readableValue(childKey, childValue)}`).join(" · ")
      : readableValue("", item)).join("、");
  }
  if (typeof value === "object") {
    return Object.entries(value).map(([childKey, childValue]) => `${fieldLabel(childKey)}: ${readableValue(childKey, childValue)}`).join(" · ");
  }
  return String(value);
}

function ReadableAuditData({ value }: { value: unknown }) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return <p className="audit-readable-value">{readableValue("", value)}</p>;
  }
  const entries = Object.entries(value).filter(([key]) => !/id$/i.test(key) && key !== "code");
  if (!entries.length) return <p className="audit-readable-value">บันทึกรายการแล้ว</p>;
  return <dl className="audit-readable-data">{entries.map(([key, item]) => <div key={key}><dt>{fieldLabel(key)}</dt><dd>{readableValue(key, item)}</dd></div>)}</dl>;
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ branch?: string; q?: string; page?: string; period?: string; actor?: string; entities?: string }> }) {
  await connection();
  const [user, query] = await Promise.all([requirePermission("report.view"), searchParams]);
  const scope = getPermissionScope(user, "report.view");
  const branches = await db.branch.findMany({ where: { organizationId: user.organizationId, ...(scope.allBranches ? {} : { id: { in: scope.branchIds } }) }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, organization: { select: { name: true } } } });
  if (!branches.length) redirect("/account/no-access");
  const branchId = query.branch === "all" ? "all" : branches.some((branch) => branch.id === query.branch) ? query.branch! : "all";
  const q = (query.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Math.min(10_000, Number.parseInt(query.page ?? "1", 10) || 1));
  const period = ["today", "week", "month"].includes(query.period ?? "") ? query.period! : "all";
  const actor = query.actor?.slice(0, 128) || "all";
  const validEntities = new Set(auditCategories.flatMap((category) => category.pages.map((page) => page.value)));
  const entities = query.entities ? [...new Set(query.entities.split(",").filter((value) => validEntities.has(value)))] : [];
  const today = new Date(bangkokDateKey(new Date()) + "T00:00:00+07:00");
  const days = period === "month" ? 30 : period === "week" ? 7 : 1;
  const dateFilter = period === "all" ? {} : { createdAt: { gte: new Date(today.getTime() - (days - 1) * 86400000), lt: new Date(today.getTime() + 86400000) } };
  const actorFilter = actor === "all" ? {} : { actorId: actor === "system" ? null : actor };
  const entityFilter = query.entities ? { entityType: { in: entities } } : {};
  const where = {
    organizationId: user.organizationId,
    branchId: branchId === "all" ? scope.allBranches ? undefined : { in: scope.branchIds } : branchId,
    ...dateFilter,
    ...actorFilter,
    ...entityFilter,
    ...(q ? {
      OR: [
        { action: { in: Object.entries(actionLabels).filter(([, label]) => label.includes(q)).map(([action]) => action) } },
        { entityType: { in: Object.entries(entityLabels).filter(([, label]) => label.includes(q)).map(([entity]) => entity) } },
        { action: { contains: q, mode: "insensitive" as const } },
        { entityType: { contains: q, mode: "insensitive" as const } },
        { reason: { contains: q, mode: "insensitive" as const } },
      ],
    } : {}),
  };
  const [logs, count, actorRows] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50, skip: (page - 1) * 50, select: { id: true, action: true, entityType: true, entityId: true, reason: true, before: true, after: true, createdAt: true, branch: { select: { name: true } }, actor: { select: { displayName: true, email: true } } } }),
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where: { organizationId: user.organizationId, ...(branchId === "all" ? { branchId: scope.allBranches ? undefined : { in: scope.branchIds } } : { branchId }), actorId: { not: null } },
      distinct: ["actorId"],
      select: { actor: { select: { id: true, displayName: true } } },
    }),
  ]);
  const actors = actorRows.flatMap((row) => row.actor ? [row.actor] : []);
  const params = (nextPage: number) => new URLSearchParams({ branch: branchId, q, period, actor, ...(query.entities ? { entities: entities.join(",") || "none" } : {}), page: String(nextPage) }).toString();
  return <AppShell branchName={branchId === "all" ? "ทุกสาขา" : branches.find((branch) => branch.id === branchId)?.name} organizationName={branches[0].organization.name} userName={user.displayName}>
    <main className="branch-page audit-page audit-reference"><header className="dashboard-header"><div><p className="eyebrow">บันทึกกิจกรรม</p><p className="page-description">ตรวจว่าใครทำอะไร ที่สาขาใด พร้อมเหตุผลและข้อมูลก่อน–หลังแก้ไขของรายการสำคัญ</p></div><Link className="secondary-button" href="/reports">กลับหน้ารายงาน</Link></header>
      <section className="audit-reference-panel"><div className="audit-search-row"><form id="audit-search-form" className="report-filter audit-filter" method="get"><AuditBranchSelect key={branchId} value={branchId} branches={branches.map(({ id, name }) => ({ id, name }))} /><label><span className="sr-only">ค้นหา</span><input defaultValue={q} maxLength={80} name="q" placeholder="ค้นหา..." /></label><input type="hidden" name="period" value={period} /><input type="hidden" name="actor" value={actor} />{query.entities ? <input type="hidden" name="entities" value={entities.join(",") || "none"} /> : null}</form><AuditFilters branch={branchId} query={q} period={period} actor={actor} entities={query.entities ? entities.length ? entities : ["none"] : []} actors={actors} /><button className="primary-button" form="audit-search-form" type="submit">ค้นหา</button></div>
      <section className="audit-list">{logs.length ? logs.map((log, index) => {
        const date = bangkokDateKey(log.createdAt);
        const newDay = index === 0 || bangkokDateKey(logs[index - 1].createdAt) !== date;
        return <div key={log.id}>{newDay ? <h2 className="audit-day-heading">{new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" }).format(log.createdAt)}</h2> : null}<details className="audit-event"><summary><div className="audit-time"><strong>{new Intl.DateTimeFormat("th-TH", { timeStyle: "medium", timeZone: "Asia/Bangkok" }).format(log.createdAt)}</strong><span>{log.branch?.name ?? "ทุกสาขา"}</span></div><div className="audit-main"><h3><span className="audit-event-type-icon"><AuditEventIcon action={log.action} after={log.after} /></span>{actionLabels[log.action] ?? "ทำรายการในระบบ"}</h3><p><span className="audit-actor-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21a8 8 0 00-16 0" /><circle cx="12" cy="8" r="5" /></svg></span>{log.actor ? `${log.actor.displayName} · ${log.actor.email}` : "ระบบ / ลูกค้าผ่านคิวอาร์โค้ด"}<small>{entityLabels[log.entityType] ?? "รายการ"}</small></p></div><span className="audit-expand" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg></span></summary><div className="audit-change-grid"><strong>การเปลี่ยนแปลงข้อมูล</strong><section className="audit-change"><b>ก่อนแก้ไข</b>{log.before ? <ReadableAuditData value={log.before} /> : <p>ไม่มีข้อมูลก่อนแก้ไข</p>}</section><section className="audit-change"><b>หลังแก้ไข</b>{log.after ? <ReadableAuditData value={log.after} /> : <p>ไม่มีข้อมูลหลังแก้ไข</p>}</section>{log.reason ? <p className="audit-reason">เหตุผล: {log.reason}</p> : null}</div></details></div>;
      }) : <p className="empty-state">ไม่พบประวัติตามเงื่อนไข</p>}</section></section>
      <nav className="audit-pagination" aria-label="หน้าประวัติ">{page > 1 ? <Link className="secondary-button" href={`/audit?${params(page - 1)}`}>ก่อนหน้า</Link> : <span /> }<span>หน้า {page} · ทั้งหมด {count} รายการ</span>{page * 50 < count ? <Link className="secondary-button" href={`/audit?${params(page + 1)}`}>ถัดไป</Link> : <span />}</nav>
    </main>
  </AppShell>;
}
