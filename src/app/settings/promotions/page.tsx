import "./promotions.css";
import { PromotionList } from "@/components/promotion-list";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { PromoForm } from "@/components/commerce-forms";
import { MenuDialog } from "@/components/menu-dialog";
import { bangkokDateKey } from "@/lib/report-period";
import { requireOrganizationPermission } from "@/lib/auth";
import { db } from "@/lib/db";

const baht = (n: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(n / 100);
export default async function PromotionsPage() {
  await connection();
  const user = await requireOrganizationPermission("organization.manage");
  const archived = await db.auditLog.findMany({ where: { organizationId: user.organizationId, entityType: "PromoCode", action: "promotion.archived" }, select: { entityId: true }, distinct: ["entityId"] });
  const archivedIds = new Set(archived.map(entry => entry.entityId));
  const org = await db.organization.findUnique({ where: { id: user.organizationId }, select: { name: true, branches: { take: 1, select: { name: true } } } });
  const promos = await db.promoCode.findMany({ where: { organizationId: user.organizationId }, orderBy: [{ isActive: "desc" }, { createdAt: "desc" }], select: { isActive: true, id: true, code: true, name: true, kind: true, value: true, minimumSatang: true, maximumDiscountSatang: true, usageLimit: true, startsAt: true, endsAt: true, _count: { select: { redemptions: true } } } });
  const today = new Date(bangkokDateKey(new Date()) + "T00:00:00+07:00");
  const tomorrow = new Date(today.getTime() + 86400000);
  const [totalUsage, todayDiscount] = await Promise.all([
    db.promotionRedemption.aggregate({ where: { promoCode: { organizationId: user.organizationId } }, _count: { id: true }, _sum: { amountSatang: true } }),
    db.promotionRedemption.aggregate({ where: { promoCode: { organizationId: user.organizationId }, createdAt: { gte: today, lt: tomorrow } }, _sum: { amountSatang: true } }),
  ]);
  const metrics = [
    { label: "โปรโมชั่นที่เปิดใช้", value: String(promos.filter(p => p.isActive && (!p.endsAt || p.endsAt >= new Date()) && (p.usageLimit === null || p._count.redemptions < p.usageLimit)).length), icon: "tag" },
    { label: "จำนวนการใช้งานรวม", value: String(totalUsage._count.id), icon: "bag" },
    { label: "ส่วนลดวันนี้", value: baht(todayDiscount._sum.amountSatang ?? 0), icon: "percent" },
    { label: "ยอดส่วนลดสะสม", value: baht(totalUsage._sum.amountSatang ?? 0), icon: "database" },
  ];
  return <AppShell branchName={org?.branches[0]?.name} organizationName={org?.name} userName={user.displayName}><main className="branch-page promotions-page promotions-reference">
    <header className="dashboard-header"><div><p className="eyebrow">การจัดการส่วนลด</p><h1>โปรโมชั่น</h1><p className="page-description">สร้างรหัสส่วนลด ใช้ได้หนึ่งรหัสต่อบิล พร้อมบันทึกประวัติการใช้</p></div></header>
    <section className="promotion-metrics" aria-label="ภาพรวมโปรโมชั่น">
      {metrics.map((metric) => <article key={metric.icon}>
        <div><h2>{metric.label}</h2><span className={`promotion-kpi-icon ${metric.icon}`} aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {metric.icon === "tag" ? <><path d="M3 3h9l9 9-9 9-9-9Z" /><circle cx="8" cy="8" r="1" /></> : null}
            {metric.icon === "bag" ? <><rect x="5" y="5" width="14" height="16" rx="3" /><path d="M8 9a4 4 0 0 0 8 0M8 3h8" /></> : null}
            {metric.icon === "percent" ? <><circle cx="12" cy="12" r="9" /><path d="m8 16 8-8m-8 0h.01M16 16h.01" /></> : null}
            {metric.icon === "database" ? <><ellipse cx="12" cy="5" rx="7" ry="3" /><path d="M5 5v14c0 4 14 4 14 0V5M5 12c0 4 14 4 14 0" /></> : null}
          </svg>
        </span></div><strong>{metric.value}</strong>
      </article>)}
    </section>
    <section className="promotion-reference-layout">
      <div className="promotion-mobile-create"><MenuDialog title="สร้างโปรโมชั่น" primary trigger={<><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>สร้างโปรโมชั่น</>}><PromoForm /></MenuDialog></div>
      <aside className="branch-create-card"><h2>สร้างโปรโมชั่น</h2><PromoForm /></aside>
      <PromotionList now={new Date().getTime()} promos={promos.filter(p => !archivedIds.has(p.id)).map(p=>({ ...p, startsAt:p.startsAt?.toISOString() ?? null, endsAt:p.endsAt?.toISOString() ?? null, uses:p._count.redemptions }))} />
    </section>
  </main></AppShell>;
}
