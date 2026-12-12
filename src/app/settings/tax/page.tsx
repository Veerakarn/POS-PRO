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
<<<<<<< HEAD
  const first = permitted[0] ?? branches[0];
  return <AppShell branchName={first?.name} organizationName={first?.organization.name} userName={user.displayName}><main className="branch-page">
    <header className="dashboard-header"><div><p className="eyebrow">Back Office · Tax</p><h1>ข้อมูลภาษีและใบกำกับภาษี</h1><p className="page-description">กำหนดข้อมูลผู้ขายแยกตามสาขา อัตราภาษีจะนำไปใช้กับบิลที่เปิดใหม่</p></div></header>
    {!permitted.length ? <section className="branch-panel"><p>บัญชีนี้ไม่มีสิทธิ์จัดการการชำระเงินในสาขา</p></section> : <div className="tax-branch-grid">{permitted.map((branch) => <section className="branch-panel" key={branch.id}><div className="panel-heading"><div><p className="eyebrow">สาขา</p><h2>{branch.name}</h2></div></div><TaxProfileForm branchId={branch.id} branchName={branch.name} defaults={branch.taxProfile ? { legalName: branch.taxProfile.legalName, taxpayerId: branch.taxProfile.taxpayerId, address: branch.taxProfile.address, branchNumber: branch.taxProfile.branchNumber, isVatRegistered: branch.taxProfile.isVatRegistered, vatRatePercent: branch.taxProfile.vatRateBps / 100, taxIncluded: branch.taxProfile.taxIncluded, documentPrefix: branch.taxProfile.documentPrefix } : undefined} /></section>)}</div>}
=======
  const query = await searchParams;
  const selected = permitted.find((branch) => branch.id === query.branch);
  const first = selected ?? permitted[0] ?? branches[0];
  return <AppShell branchName={first?.name} organizationName={first?.organization.name} userName={user.displayName}><main className={`branch-page tax-settings-page tax-reference${selected && query.edit === "1" ? " tax-editing" : ""}`}>
    <header className="dashboard-header"><div><p className="eyebrow">ข้อมูลภาษีแยกตามสาขา</p><h1>ข้อมูลภาษีและใบกำกับภาษี</h1><p className="page-description">กำหนดข้อมูลผู้ขายแยกตามสาขา อัตราภาษีจะนำไปใช้กับบิลที่เปิดใหม่</p></div>{selected ? <Link className="secondary-button" href={`/settings/tax?branch=${encodeURIComponent(selected.id)}${query.edit === "1" ? "" : "&edit=1"}`}>{query.edit === "1" ? "ยกเลิก" : "แก้ไขข้อมูล"}</Link> : <span className="page-description">เลือกสาขาก่อนแก้ไขข้อมูล</span>}</header>
<nav className="branch-switcher" aria-label="เลือกสาขาเพื่อแก้ไขภาษี">{permitted.map((branch) => <Link className={selected?.id === branch.id ? "filter-button active" : "filter-button"} key={branch.id} href={`/settings/tax?branch=${encodeURIComponent(branch.id)}`}>{branch.name}</Link>)}</nav>
    {!permitted.length ? <section className="branch-panel"><p>บัญชีนี้ไม่มีสิทธิ์จัดการการชำระเงินในสาขา</p></section> : <div className="tax-branch-grid">{permitted.map((branch) => <section className={`branch-panel${selected?.id === branch.id && query.edit === "1" ? " tax-card-editing" : ""}`} key={branch.id}><div className="panel-heading"><div><p className="eyebrow">สาขา</p><h2>{branch.name}</h2></div></div><TaxProfileForm key={`${branch.id}:${selected?.id === branch.id && query.edit === "1"}`} branchName={branch.name} editable={selected?.id === branch.id && query.edit === "1"} branchId={branch.id} defaults={branch.taxProfile ? { legalName: branch.taxProfile.legalName, taxpayerId: branch.taxProfile.taxpayerId, address: branch.taxProfile.address, branchNumber: branch.taxProfile.branchNumber, isVatRegistered: branch.taxProfile.isVatRegistered, vatRatePercent: branch.taxProfile.vatRateBps / 100, taxIncluded: branch.taxProfile.taxIncluded, documentPrefix: branch.taxProfile.documentPrefix } : undefined} /></section>)}</div>}
>>>>>>> 0108adecf2abaaca5fb127e32c891914769d3c26
    <section className="branch-panel tax-note"><h2>ข้อควรทราบเรื่องเอกสาร</h2><p>ระบบนี้สร้างใบกำกับภาษีแบบพิมพ์จากบิลที่ชำระครบ สำหรับสาขาที่ระบุว่าจด VAT แล้วเท่านั้น ข้อมูลผู้ซื้อจะต้องกรอกตอนออกเอกสาร ใบกำกับภาษีอิเล็กทรอนิกส์ไม่ได้อยู่ในขอบเขตหน้านี้</p></section>
  </main></AppShell>;
}
