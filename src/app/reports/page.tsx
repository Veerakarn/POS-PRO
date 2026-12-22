import { ReportChart } from "@/components/report-chart";
import "./reports.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { AppShell } from "@/components/app-shell";
import { ReportSettings } from "@/components/report-settings";
import { getPermissionScope, requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { bangkokDateKey, reportPeriod } from "@/lib/report-period";

function money(satang: number) {
  return new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(satang / 100);
}

function PaymentMethodIcon({ method }: { method: string }) {
  const shape = method === "CASH" ? <><rect x="2" y="5" width="20" height="14" rx="2" /><circle cx="12" cy="12" r="3" /><path d="M5 12h1m12 0h1" /></> : method === "CARD" ? <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h3" /></> : ["TRANSFER", "BANK_TRANSFER"].includes(method) ? <><path d="m2 9 10-7 10 7H2Zm0 13h20M5 10v9m7-9v9m7-9v9M3 19h18" /></> : ["QR", "QR_PAYMENT", "PROMPTPAY"].includes(method) ? <><rect x="3" y="3" width="6" height="6" rx="1" /><rect x="15" y="3" width="6" height="6" rx="1" /><rect x="3" y="15" width="6" height="6" rx="1" /><path d="M15 15h3v3h3m-6 3h3m3-6v-3M12 3v3M3 12h3" /></> : <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 8V5l15-2v2m-2 7h5v5h-5z" /></>;
  return <span className="report-payment-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shape}</svg></span>;
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ branch?: string; from?: string; to?: string }> }) {
  await connection();
  const [user, query] = await Promise.all([requirePermission("report.view"), searchParams]);
  const scope = getPermissionScope(user, "report.view");
  const branches = await db.branch.findMany({
    where: { organizationId: user.organizationId, ...(scope.allBranches ? {} : { id: { in: scope.branchIds } }) },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, organization: { select: { name: true } } },
  });
  if (!branches.length) redirect("/account/no-access");
  const selectedBranchId = query.branch === "all" ? "all" : branches.some((branch) => branch.id === query.branch) ? query.branch! : branches[0].id;
  const period = reportPeriod(query.from, query.to);
  const branchIds = selectedBranchId === "all" ? branches.map((branch) => branch.id) : [selectedBranchId];

  const [bills, refunds, payments, wasteMovements] = await Promise.all([
    db.bill.findMany({
      where: { branchId: { in: branchIds }, status: { in: ["PAID", "REFUNDED"] }, createdAt: { gte: period.start, lt: period.endExclusive } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true, branchId: true, createdAt: true, totalSatang: true, discountSatang: true,
        lines: { select: { nameSnapshot: true, quantity: true, subtotalSatang: true, orderItem: { select: { quantity: true, ingredientUsages: { select: { quantity: true, unitCostSatang: true } } } } } },
      },
    }),
    db.refund.findMany({
      where: { branchId: { in: branchIds }, status: "SUCCEEDED", createdAt: { gte: period.start, lt: period.endExclusive } },
      orderBy: { createdAt: "asc" },
      select: { amountSatang: true, createdAt: true, payment: { select: { method: true } } },
    }),
    db.payment.findMany({
      where: { bill: { branchId: { in: branchIds } }, status: { in: ["SUCCEEDED", "REFUNDED"] }, createdAt: { gte: period.start, lt: period.endExclusive } },
      select: { amountSatang: true, method: true },
    }),
    db.stockMovement.findMany({ where: { branchId: { in: branchIds }, type: "WASTE", createdAt: { gte: period.start, lt: period.endExclusive } }, select: { quantity: true, unitCostSatang: true } }),
  ]);

  const refundSatang = refunds.reduce((sum, refund) => sum + refund.amountSatang, 0);
  const grossSatang = bills.reduce((sum, bill) => sum + bill.totalSatang, 0);
  const netSatang = grossSatang - refundSatang;
  const discountSatang = bills.reduce((sum, bill) => sum + bill.discountSatang, 0);
  const costSatang = Math.round(bills.reduce((sum, bill) => sum + bill.lines.reduce((lineSum, line) => {
    const ratio = line.orderItem.quantity ? line.quantity / line.orderItem.quantity : 0;
    return lineSum + line.orderItem.ingredientUsages.reduce((usageSum, usage) => usage.unitCostSatang === null ? usageSum : usageSum + Number(usage.quantity) * Number(usage.unitCostSatang) * ratio, 0);
  }, 0), 0));
  const wasteCostSatang = Math.round(wasteMovements.reduce((sum, movement) => movement.unitCostSatang === null ? sum : sum + Math.abs(Number(movement.quantity)) * Number(movement.unitCostSatang), 0));

  const daily = new Map<string, number>();
  const menuSales = new Map<string, { quantity: number; amount: number }>();
  const paymentSales = new Map<string, number>();
  for (const bill of bills) {
    const date = bangkokDateKey(bill.createdAt);
    daily.set(date, (daily.get(date) ?? 0) + bill.totalSatang);
    for (const line of bill.lines) {
      const current = menuSales.get(line.nameSnapshot) ?? { quantity: 0, amount: 0 };
      menuSales.set(line.nameSnapshot, { quantity: current.quantity + line.quantity, amount: current.amount + line.subtotalSatang });
    }
  }
  for (const payment of payments) paymentSales.set(payment.method, (paymentSales.get(payment.method) ?? 0) + payment.amountSatang);
  for (const refund of refunds) {
    const date = bangkokDateKey(refund.createdAt);
    daily.set(date, (daily.get(date) ?? 0) - refund.amountSatang);
    paymentSales.set(refund.payment.method, (paymentSales.get(refund.payment.method) ?? 0) - refund.amountSatang);
  }
  const dailyRows = [...daily.entries()].sort(([a], [b]) => a.localeCompare(b));
  const chartData = dailyRows.map(([date, amount]) => ({ label: new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", timeZone: "Asia/Bangkok" }).format(new Date(`${date}T12:00:00+07:00`)), value: amount / 100 }));
  const paymentLabels: Record<string, string> = { CASH: "เงินสด", CARD: "บัตรเครดิต / เดบิต", PROMPTPAY: "สแกนจ่าย / พร้อมเพย์", QR: "สแกนจ่าย", QR_PAYMENT: "สแกนคิวอาร์โค้ด / พร้อมเพย์", TRANSFER: "โอนเงินผ่านธนาคาร", BANK_TRANSFER: "โอนเงินผ่านธนาคาร", EWALLET: "กระเป๋าเงินอิเล็กทรอนิกส์" };
  const topMenus = [...menuSales.entries()].sort((a, b) => b[1].amount - a[1].amount).slice(0, 10);
  const exportQuery = new URLSearchParams({ branch: selectedBranchId, from: period.from, to: period.to });
  const selectedName = selectedBranchId === "all" ? "ทุกสาขา" : branches.find((branch) => branch.id === selectedBranchId)?.name ?? branches[0].name;

  return <AppShell branchName={selectedName} organizationName={branches[0].organization.name} userName={user.displayName}>
    <main className="branch-page reports-page reports-reference">
      <header className="dashboard-header"><div><p className="eyebrow">ยอดขาย · ต้นทุน · การดำเนินงาน</p><h1>รายงานร้าน</h1><p className="page-description">ยอดขายสุทธิ ส่วนลด คืนเงิน ต้นทุนตามสูตร ของเสีย และประสิทธิภาพเมนู</p></div><div className="report-header-actions"><ReportSettings branches={branches.map(({ id, name }) => ({ id, name }))} selectedBranchId={selectedBranchId} from={period.from} to={period.to} /><Link className="secondary-button" href="/audit" aria-label="ประวัติการทำรายการ" title="ประวัติการทำรายการ"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 6v6l4 2" /><circle cx="12" cy="12" r="10" /></svg><b className="report-action-label">ประวัติการทำรายการ</b></Link><a className="primary-button" aria-label="ดาวน์โหลด CSV" title="ดาวน์โหลด CSV" href={`/reports/export?${exportQuery.toString()}`}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4m4-5 5 5 5-5" /></svg><b className="report-action-label">ดาวน์โหลด CSV</b></a></div></header>
      <section className="report-metrics">
        <article className="report-net-card"><div><span>ยอดขายสุทธิ</span><strong>{money(netSatang)}</strong><small>{bills.length} บิล · หักคืนตามวันที่คืนจริง</small></div><ReportChart data={chartData} compact /></article>
        <article><span className="report-cost-heading"><i className="report-metric-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22V12" /><path d="M21 8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /></svg></i>ต้นทุนและของเสีย</span><div className="report-paired-values"><div><small>ต้นทุนตามสูตร</small><b>{money(costSatang)}</b></div><div><small>ต้นทุนของเสีย</small><b>{money(wasteCostSatang)}</b></div></div></article>
        <article><span className="report-cost-heading"><i className="report-metric-icon report-discount-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 9a3 3 0 1 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 1 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="m15 9-6 6M9 9h.01M15 15h.01" /></svg></i>ส่วนลดและคืนเงิน</span><div className="report-paired-values report-red-values"><div><small>ส่วนลด</small><b>{money(discountSatang)}</b></div><div><small>คืนเงิน</small><b>{money(refundSatang)}</b></div></div></article>
      </section>
      <section className="report-grid"><article className="report-panel"><header><div><p className="eyebrow">สรุปยอดขาย</p><h2>ยอดขายสุทธิรายวัน</h2></div></header>{dailyRows.length ? <ReportChart data={chartData} /> : <p className="empty-state">ยังไม่มียอดขายในช่วงนี้</p>}</article><article className="report-panel"><header><div><p className="eyebrow">ช่องทางรับเงิน</p><h2>ช่องทางการรับเงิน</h2></div></header><div className="report-ranking">{[...paymentSales.entries()].sort((a, b) => b[1] - a[1]).map(([method, amount]) => <div key={method}><span className="report-payment-label"><PaymentMethodIcon method={method} />{paymentLabels[method] ?? "ช่องทางอื่น"}</span><strong>{money(amount)}</strong></div>)}{!paymentSales.size ? <p className="empty-state">ยังไม่มีการชำระเงิน</p> : null}</div></article></section>
      <section className="report-panel top-menu-panel"><header><div><p className="eyebrow">อันดับยอดขาย</p><h2>เมนูขายดี</h2></div></header>{topMenus.length ? <div className="report-table-wrap"><table className="report-table"><thead><tr><th>อันดับ</th><th>เมนู</th><th>จำนวน</th><th>ยอดขายรวม</th></tr></thead><tbody>{topMenus.map(([name, sale], index) => <tr key={name}><td>{index + 1}</td><td><span className="report-menu-name">{name}</span></td><td>{sale.quantity}</td><td>{money(sale.amount)}</td></tr>)}</tbody></table></div> : <p className="empty-state">ยังไม่มีรายการขาย</p>}</section>
    </main>
  </AppShell>;
}
