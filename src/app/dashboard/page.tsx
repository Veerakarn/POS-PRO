import { DashboardSalesChart } from "@/components/dashboard-sales-chart";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { AppShell } from "@/components/app-shell";
import { getPermissionScope, requirePermission } from "@/lib/auth";
import { userHasPermission } from "@/lib/authorization";
import { db } from "@/lib/db";


function formatActivityTime(date: Date) {
  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(date);
}

function activityTitle(action: string, branchName: string | null, actorName: string | null) {
  if (action === "organization.initialized") return "สร้างร้านและสาขาแรกแล้ว";
  if (action === "branch.created") return `เพิ่มสาขา${branchName ? ` ${branchName}` : ""}`;
  const labels: Record<string, string> = {
    "auth.login_succeeded": "พนักงานเข้าสู่ระบบ",
    "user.pin_changed": actorName ? `${actorName} เปลี่ยนรหัสส่วนตัว` : "มีการเปลี่ยนรหัสส่วนตัว",
    "table.created": "เพิ่มโต๊ะใหม่",
    "table.deactivated": "ปิดใช้งานโต๊ะ",
    "table.restored": "กู้คืนโต๊ะ",
    "branch.deleted": "ลบสาขา",
    "owner-registration": "สมัครเจ้าของร้าน",
    "user.created": "เพิ่มพนักงาน",
    "user.updated": "แก้ไขข้อมูลพนักงาน",
    "user.pin_reset": "ตั้งรหัสส่วนตัวใหม่ให้พนักงาน",
    "role.created": "สร้างบทบาทพนักงาน",
    "role.updated": "แก้ไขบทบาทพนักงาน",
    "payment.received_at_counter": "รับชำระเงินที่เคาน์เตอร์",
    "payment.refunded": "คืนเงินให้ลูกค้า",
    "bill.discount_applied": "ใช้ส่วนลดกับบิล",
    "bill.promotion_applied": "ใช้โปรโมชั่น",
    "bill.member_linked": "ผูกสมาชิกกับบิล",
    "bill.member_points_redeemed": "แลกแต้มสมาชิก",
    "bill.split_created": "สร้างบิลแยก",
    "bill.voided": "ยกเลิกบิล",
    "order_item.cancelled": "ยกเลิกรายการอาหาร",
    "table.moved": "ย้ายโต๊ะ",
    "table.merged": "รวมโต๊ะ",
    "kitchen.order_status_updated": "อัปเดตสถานะอาหารจากครัว",
    "kitchen.tracking_changed": "เปิด–ปิดการติดตามสถานะอาหาร",
    "table.check_bill_requested_from_counter": "เรียกเช็กบิล",
    "table.qr_reprinted_from_counter": "พิมพ์คิวอาร์โค้ดโต๊ะซ้ำ",
    "ingredient.active_changed": "เปลี่ยนสถานะวัตถุดิบ",
    "recipe.updated": "แก้ไขสูตรอาหาร",
    "menu_category.created": "เพิ่มหมวดหมู่อาหาร",
    "menu_category.archived": "ปิดใช้งานหมวดหมู่",
    "menu_category.restored": "กู้คืนหมวดหมู่",
    "menu_item.created": "เพิ่มเมนู",
    "menu_item.updated": "แก้ไขเมนู",
    "menu_item.archived": "ซ่อนเมนู",
    "membership.settings_updated": "เปลี่ยนกติกาสะสมแต้ม",
    "user.deactivated": "ปิดใช้งานบัญชีผู้ใช้",
    "user.activated": "เปิดใช้งานบัญชีผู้ใช้",
    "role_assignment.created": "มอบหมายบทบาทให้พนักงาน",
    "role_assignment.scope_changed": "เปลี่ยนขอบเขตสาขาของบทบาทพนักงาน",
    "role_assignment.removed": "ถอดบทบาทของพนักงาน",
    "cash_shift.opened": "เปิดกะเงินสด",
    "cash_shift.closed": "ปิดกะเงินสด",
    "table.opened_from_counter": "เปิดโต๊ะจากหน้าขาย",
    "order.submitted_from_counter": "ส่งรายการอาหารจากหน้าขาย",
    "order.submitted_from_qr": "ลูกค้าส่งรายการอาหารผ่านคิวอาร์โค้ด",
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
    "qr-order": "ลูกค้าส่งรายการอาหารผ่านคิวอาร์โค้ด",
    "qr-service": "ลูกค้าส่งคำขอผ่านคิวอาร์โค้ด",
  };
  return labels[action] ?? "มีกิจกรรมในระบบ";
}

export default async function DashboardPage() {
  await connection();
  const user = await requirePermission("report.view");
  const scope = getPermissionScope(user, "report.view");
  const allowedBranchIds = scope.branchIds;

  const [organization, paidBills, menuCount, activity, pendingServiceRequests] = await Promise.all([
    db.organization.findUnique({
      where: { id: user.organizationId },
      select: {
        name: true,
        branches: {
          where: scope.allBranches ? undefined : { id: { in: allowedBranchIds } },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            name: true,
            _count: {
              select: {
                tables: true,
                stations: true,
                printers: true,
              },
            },
          },
        },
      },
    }),
    db.bill.findMany({
      where: {
        branchId: scope.allBranches ? undefined : { in: allowedBranchIds },
        branch: { organizationId: user.organizationId },
        status: { in: ["PAID", "REFUNDED"] },
      },
      select: { createdAt: true, totalSatang: true, refunds: { where: { status: "SUCCEEDED" }, select: { amountSatang: true } } },
    }),
    db.menuItem.count({ where: { organizationId: user.organizationId, isActive: true, category: { isActive: true } } }),
    db.auditLog.findMany({
      where: {
        organizationId: user.organizationId,
        branchId: scope.allBranches ? undefined : { in: allowedBranchIds },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        action: true,
        createdAt: true,
        branch: { select: { name: true } },
        actor: { select: { displayName: true } },
      },
    }),
    db.serviceRequest.count({
      where: {
        branchId: scope.allBranches ? undefined : { in: allowedBranchIds },
        branch: { organizationId: user.organizationId },
        status: { in: ["OPEN", "ACKNOWLEDGED"] },
      },
    }),
  ]);

  if (!organization) redirect("/setup");

  const primaryBranch = organization.branches[0];
  const tableCount = organization.branches.reduce((total, branch) => total + branch._count.tables, 0);

  const hasTables = tableCount > 0;
  const hasMenu = menuCount > 0;
  const hasProduction = organization.branches.some((branch) => branch._count.stations > 0 && branch._count.printers > 0);
  const setupCompleted = [true, hasTables, hasMenu, hasProduction].filter(Boolean).length;
  const metrics = [
    { label: "สาขาที่ดูแล", value: String(organization.branches.length), change: scope.allBranches ? "ทุกสาขาในองค์กร" : "ตามสิทธิ์ที่ได้รับ", href: "#managed-branches" },

    { label: "โต๊ะที่ตั้งค่าแล้ว", value: String(tableCount), change: "พร้อมเปิดใช้งานหน้าขาย", href: userHasPermission(user.roleAssignments, "table.manage") ? "/settings/tables" : userHasPermission(user.roleAssignments, "pos.use") ? "/pos" : null },
    { label: "คำขอจากโต๊ะ", value: String(pendingServiceRequests), change: "เรียกพนักงานและเช็กบิล", href: userHasPermission(user.roleAssignments, "service.manage") ? "/requests" : null },
  ];

  return (
    <AppShell branchName={primaryBranch?.name} organizationName={organization.name} userName={user.displayName}>
      <main className="dashboard-page dashboard-reference">
        <header className="dashboard-header dashboard-hero">
          <div>
            <p className="eyebrow">ภาพรวมร้าน</p>
            <h1>สวัสดี, {user.displayName}</h1>
            <p className="dashboard-intro">ติดตามยอดขาย โต๊ะ และความเคลื่อนไหวของร้านได้ในที่เดียว</p>
          </div>
          {userHasPermission(user.roleAssignments, "branch.manage") ? (
            <Link className="secondary-button dashboard-branch-button" href="/settings/branches"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 10h.01 M12 14h.01 M12 6h.01 M16 10h.01 M16 14h.01 M16 6h.01 M8 10h.01 M8 14h.01 M8 6h.01 M9 22v-3a1 1 0 011-1h4a1 1 0 011 1v3" /><rect x="4" y="2" width="16" height="20" rx="2" /></svg>จัดการสาขา</Link>
          ) : null}
        </header>
        <div className="dashboard-sales-layout"><DashboardSalesChart bills={paidBills.map((bill) => ({ date: bill.createdAt.toISOString(), value: (bill.totalSatang - bill.refunds.reduce((sum, refund) => sum + refund.amountSatang, 0)) / 100 }))} /><section className="metric-grid">
          {metrics.map((metric) => {
            const content = <><p>{metric.label}</p><strong>{metric.value}</strong><span>{metric.change}</span></>;
            return metric.href ? (
              <Link className="metric-card metric-card-link" href={metric.href} key={metric.label}>{content}</Link>
            ) : (
              <article className="metric-card" key={metric.label}>{content}</article>
            );
          })}
        </section>
        </div>
        <details className="dashboard-panel managed-branches-details"><summary>สาขาที่ดูแล</summary><section id="managed-branches" aria-labelledby="managed-branches-title">
          <h2 id="managed-branches-title">สาขาที่ดูแล</h2>
          {organization.branches.length ? organization.branches.map((branch) => (
            <article key={branch.id} className="dashboard-panel">
              <h3>{branch.name}</h3>
              <div className="inventory-actions">
                {userHasPermission(user.roleAssignments, "pos.use", branch.id) ? <Link className="secondary-button" href={`/pos/${branch.id}`}>Counter POS</Link> : null}
                {userHasPermission(user.roleAssignments, "kitchen.view", branch.id) ? <Link className="secondary-button" href={`/kitchen/${branch.id}`}>ครัวและบาร์</Link> : null}
                {userHasPermission(user.roleAssignments, "inventory.manage", branch.id) ? <Link className="secondary-button" href={`/inventory?branch=${encodeURIComponent(branch.id)}`}>วัตถุดิบ / ต้นทุน</Link> : null}
                {userHasPermission(user.roleAssignments, "branch.manage") ? <Link className="secondary-button" href="/settings/branches">จัดการสาขา</Link> : null}
              </div>
            </article>
          )) : <p>ยังไม่มีสาขาที่ได้รับสิทธิ์</p>}
        </section>
        </details>
        <section className="dashboard-grid">
          <article className="dashboard-panel setup-progress-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">เริ่มใช้งานสาขา</p><h2>เริ่มต้นใช้งานสาขา</h2></div>
              <span className="metric-highlight">{setupCompleted} / 4 เสร็จแล้ว</span>
            </div>
            <progress max={4} value={setupCompleted} aria-label="ความคืบหน้าการตั้งค่าสาขา" />
            <ol className="setup-checklist">
              <li className="complete"><span>1</span><div><strong>สร้างร้านและสาขา</strong><small>บันทึกลงฐานข้อมูลกลางแล้ว</small></div></li>
              <li className={hasTables ? "complete" : undefined}><span>2</span><div><strong>เพิ่มโต๊ะและคิวอาร์โค้ด</strong><small>สร้างรหัสโต๊ะและลิงก์สั่งอาหารของสาขา</small></div></li>
              <li className={hasMenu ? "complete" : undefined}><span>3</span><div><strong>สร้างหมวดหมู่และเมนู</strong><small>กำหนดราคา เส้นทางครัว และต้นทุน</small></div></li>
              <li className={hasProduction ? "complete" : undefined}><span>4</span><div><strong>กำหนดจุดผลิตและเครื่องพิมพ์</strong><small>เชื่อมเครื่องพิมพ์ผ่านสายหรือเครือข่าย</small></div></li>
            </ol>
          </article>
          <article className="dashboard-panel activity-panel">
            <div className="panel-heading"><div><p className="eyebrow">บันทึกกิจกรรม</p><h2>ประวัติการใช้งานล่าสุด</h2></div></div>
            <div className="activity-list">
              {activity.length ? activity.map((item) => (
                <div className="activity-item" key={item.id}>
                  <span className="activity-dot success" />
                  <div><strong>{activityTitle(item.action, item.branch?.name ?? null, item.actor?.displayName ?? null)}</strong><small>{formatActivityTime(item.createdAt)}</small></div>
                </div>
              )) : <p className="empty-state">ยังไม่มีกิจกรรมในระบบ</p>}
            </div>
          </article>
        </section>
      </main>
    </AppShell>
  );
}
