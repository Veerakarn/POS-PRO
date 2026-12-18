import Link from "next/link";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { TaxProfileForm } from "@/components/commerce-forms";
import { requireAuthenticatedUser } from "@/lib/auth";
import { userHasPermission } from "@/lib/authorization";
import { db } from "@/lib/db";

export default async function TaxSettingsPage({ searchParams }: { searchParams: Promise<{ branch?: string; edit?: string }> }) {
  await connection();
  const user = await requireAuthenticatedUser();
  const branches = await db.branch.findMany({ where: { organizationId: user.organizationId }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, organization: { select: { name: true } }, taxProfile: true } });
  const permitted = branches.filter((branch) => userHasPermission(user.roleAssignments, "payment.configure", branch.id));
  const query = await searchParams;
  const selected = permitted.find((branch) => branch.id === query.branch);
  const first = selected ?? permitted[0] ?? branches[0];
  return <AppShell branchName={first?.name} organizationName={first?.organization.name} userName={user.displayName}><main className={`branch-page tax-settings-page${selected && query.edit === "1" ? " tax-editing" : ""}`}>
    <div className="tax-page-toolbar"><nav className="branch-switcher" aria-label="เลือกสาขาเพื่อดูข้อมูลภาษี">{permitted.map((branch) => <Link className={selected?.id === branch.id ? "filter-button active" : "filter-button"} key={branch.id} href={`/settings/tax?branch=${encodeURIComponent(branch.id)}`}>{branch.name}</Link>)}</nav><header className="dashboard-header">{selected ? <Link className="secondary-button" href={`/settings/tax?branch=${encodeURIComponent(selected.id)}${query.edit === "1" ? "" : "&edit=1"}`}>{query.edit !== "1" ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.375 2.625a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" /></svg> : null}{query.edit === "1" ? "ยกเลิกการแก้ไข" : "แก้ไขข้อมูล"}</Link> : null}{selected && query.edit === "1" ? <span id="tax-save-action" /> : null}</header></div>
    {!permitted.length ? <section className="branch-panel"><p>บัญชีนี้ไม่มีสิทธิ์จัดการการชำระเงินในสาขา</p></section> : <div className="tax-branch-grid">{permitted.map((branch) => <section className="branch-panel" key={branch.id}><div className="panel-heading"><div><p className="eyebrow">สาขา</p><h2>{branch.name}</h2></div></div><TaxProfileForm key={`${branch.id}:${selected?.id === branch.id && query.edit === "1"}`} branchId={branch.id} branchName={branch.name} editable={selected?.id === branch.id && query.edit === "1"} defaults={branch.taxProfile ? { legalName: branch.taxProfile.legalName, taxpayerId: branch.taxProfile.taxpayerId, address: branch.taxProfile.address, branchNumber: branch.taxProfile.branchNumber, isVatRegistered: branch.taxProfile.isVatRegistered, vatRatePercent: branch.taxProfile.vatRateBps / 100, taxIncluded: branch.taxProfile.taxIncluded, documentPrefix: branch.taxProfile.documentPrefix } : undefined} /></section>)}</div>}
    <section className="branch-panel tax-note"><h2>ข้อควรทราบเรื่องเอกสาร</h2><p>ระบบนี้สร้างใบกำกับภาษีแบบพิมพ์จากบิลที่ชำระครบ สำหรับสาขาที่ระบุว่าจด VAT แล้วเท่านั้น ข้อมูลผู้ซื้อจะต้องกรอกตอนออกเอกสาร ใบกำกับภาษีอิเล็กทรอนิกส์ไม่ได้อยู่ในขอบเขตหน้านี้</p></section>
  </main></AppShell>;
}
