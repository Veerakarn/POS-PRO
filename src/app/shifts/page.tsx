import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { AppShell } from "@/components/app-shell";
import { ShiftManagement } from "@/components/shift-management";
import { getPermissionScope, requireAuthenticatedUser } from "@/lib/auth";
import { userHasPermission } from "@/lib/authorization";
import { db } from "@/lib/db";

export default async function ShiftsPage({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  await connection();
  const [user, query] = await Promise.all([requireAuthenticatedUser(), searchParams]);
  const canOperate = userHasPermission(user.roleAssignments, "cashshift.operate");
  const canManage = userHasPermission(user.roleAssignments, "cashshift.manage");
  if (!canOperate && !canManage) redirect("/account/no-access");
  const operateScope = getPermissionScope(user, "cashshift.operate");
  const manageScope = getPermissionScope(user, "cashshift.manage");
  const branchScope = canManage && manageScope.allBranches || canOperate && operateScope.allBranches
    ? { allBranches: true, branchIds: [] as string[] }
    : { allBranches: false, branchIds: [...new Set([...(canOperate ? operateScope.branchIds : []), ...(canManage ? manageScope.branchIds : [])])] };
  const branches = await db.branch.findMany({ where: { organizationId: user.organizationId, ...(branchScope.allBranches ? {} : { id: { in: branchScope.branchIds } }) }, orderBy: { createdAt: "asc" }, select: { id: true, name: true } });
  const selected = branches.find((branch) => branch.id === query.branch) ?? branches[0];
  if (!selected) redirect("/account/no-access");
  const canManageSelected = userHasPermission(user.roleAssignments, "cashshift.manage", selected.id);
  const canOperateSelected = userHasPermission(user.roleAssignments, "cashshift.operate", selected.id);
  const branch = await db.branch.findFirst({ where: { id: selected.id, organizationId: user.organizationId }, select: { organization: { select: { name: true } }, paymentMethods: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, code: true, name: true, isCash: true, isActive: true } }, cashShifts: { where: canManageSelected ? {} : { userId: user.id }, orderBy: { openedAt: "desc" }, take: 30, select: { id: true, userId: true, status: true, openingCashSatang: true, expectedCashSatang: true, closingCashSatang: true, differenceSatang: true, note: true, openedAt: true, closedAt: true, user: { select: { displayName: true } } } } } });
  if (!branch) redirect("/account/no-access");
  const shifts = branch.cashShifts.map((shift) => ({ ...shift, openedAt: shift.openedAt.toISOString(), closedAt: shift.closedAt?.toISOString() ?? null, userName: shift.user.displayName }));
<<<<<<< HEAD
  return <AppShell branchName={selected.name} organizationName={branch.organization.name} userName={user.displayName}><main className="branch-page shifts-page"><header className="dashboard-header"><div><p className="eyebrow">Cash control · Payment setup</p><h1>กะเงินสดและช่องทางชำระ</h1><p className="page-description">เปิด–ปิดกะของคุณ{canManageSelected ? " ตรวจประวัติกะและกำหนดช่องทางรับชำระของสาขา" : " และตรวจประวัติกะของคุณ"}</p></div><Link className="primary-button compact" href={`/pos/${selected.id}`}>เปิด Counter POS</Link></header>{branches.length > 1 ? <nav className="branch-switcher" aria-label="เลือกสาขา">{branches.map((item) => <Link className={item.id === selected.id ? "filter-button active" : "filter-button"} href={`/shifts?branch=${encodeURIComponent(item.id)}`} key={item.id}>{item.name}</Link>)}</nav> : null}<ShiftManagement branchId={selected.id} canOperate={canOperateSelected} canManageMethods={canManageSelected} currentShift={shifts.find((shift) => shift.userId === user.id && shift.status === "OPEN") ?? null} methods={canManageSelected ? branch.paymentMethods : []} shifts={shifts} /></main></AppShell>;
=======
  return <AppShell branchName={selected.name} organizationName={branch.organization.name} userName={user.displayName}><main className="branch-page shifts-page shifts-reference"><header className="dashboard-header"><div><p className="eyebrow">การจัดการกะและช่องทางชำระเงิน</p><h1>กะและการชำระ</h1><p className="page-description">เปิด–ปิดกะของคุณ{canManageSelected ? " ตรวจประวัติกะและกำหนดช่องทางรับชำระของสาขา" : " และตรวจประวัติกะของคุณ"}</p></div><Link className="primary-button compact" href={`/pos/${selected.id}`}>เปิดเคาน์เตอร์</Link></header>{branches.length > 1 ? <nav className="branch-switcher" aria-label="เลือกสาขา">{branches.map((item) => <Link className={item.id === selected.id ? "filter-button active" : "filter-button"} href={`/shifts?branch=${encodeURIComponent(item.id)}`} key={item.id}>{item.name}</Link>)}</nav> : null}<ShiftManagement branchId={selected.id} canOperate={canOperateSelected} canManageMethods={canManageSelected} currentShift={shifts.find((shift) => shift.userId === user.id && shift.status === "OPEN") ?? null} methods={canManageSelected ? branch.paymentMethods : []} shifts={shifts} /></main></AppShell>;
>>>>>>> 0108adecf2abaaca5fb127e32c891914769d3c26
}
