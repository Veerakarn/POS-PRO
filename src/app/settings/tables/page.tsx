import "./tables.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { TableCreateDialog } from "@/components/table-create-dialog";
import { TableDeleteButton } from "@/components/table-delete-button";
import { AppShell } from "@/components/app-shell";
import { getPermissionScope, requirePermission } from "@/lib/auth";
import { userHasPermission } from "@/lib/authorization";
import { db } from "@/lib/db";

export default async function TablesPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  await connection();
  const user = await requirePermission("table.manage");
  const scope = getPermissionScope(user, "table.manage");
  const { branch: requestedBranchId } = await searchParams;
  const organization = await db.organization.findUnique({
    where: { id: user.organizationId },
    select: {
      name: true,
      slug: true,
      branches: {
        where: scope.allBranches ? undefined : { id: { in: scope.branchIds } },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          code: true,
          tables: {
            orderBy: [{ isActive: "desc" }, { code: "asc" }],
            select: {
              id: true,
              name: true,
              code: true,
              capacity: true,
              isActive: true,
            },
          },
        },
      },
    },
  });

  if (!organization) redirect("/setup");
  const selectedBranch = organization.branches.find((branch) => branch.id === requestedBranchId) ?? organization.branches[0];
  if (!selectedBranch) redirect("/account/no-access");

  return (
    <AppShell branchName={selectedBranch.name} organizationName={organization.name} userName={user.displayName}>
      <main className="branch-page tables-page tables-reference">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">โต๊ะและ QR</p>
            <h1>โต๊ะของ {selectedBranch.name}</h1>
            <p className="page-description">QR จะสร้างใหม่ทุกครั้งที่พนักงานเปิดโต๊ะ และ QR จากรอบก่อนจะใช้สั่งอาหารไม่ได้</p>
          </div>
          <div className="tables-header-actions">
          <TableCreateDialog branch={{ id: selectedBranch.id, name: selectedBranch.name, code: selectedBranch.code }} />
          {userHasPermission(user.roleAssignments, "branch.manage") ? (
            <Link className="secondary-button" href="/settings/branches" aria-label="จัดการสาขา" title="จัดการสาขา"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4H5v4m7-4h7v4"/></svg><b className="tables-branch-label">จัดการสาขา</b></Link>
          ) : null}
          </div>
        </header>

        {organization.branches.length > 1 ? (
          <nav className="branch-switcher" aria-label="เลือกสาขา">
            {organization.branches.map((branch) => (
              <Link className={branch.id === selectedBranch.id ? "filter-button active" : "filter-button"} href={`/settings/tables?branch=${encodeURIComponent(branch.id)}`} key={branch.id}>
                {branch.name}
              </Link>
            ))}
          </nav>
        ) : null}

        <section className="branch-layout table-management-layout">
          <article className="branch-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">โต๊ะในสาขา</p><h2>{selectedBranch.tables.filter((table) => table.isActive).length} โต๊ะที่ใช้งาน</h2></div>
            </div>
            {selectedBranch.tables.length ? <div className="table-list">{selectedBranch.tables.map((table) => <article className={table.isActive ? "printer-route-card table-management-item" : "printer-route-card table-management-item is-inactive"} key={table.id}><div><strong>{table.name}</strong><span>{table.code} · {table.capacity} ที่นั่ง{table.isActive ? "" : " · ปิดใช้งาน"}</span></div><div className="table-management-actions">{table.isActive ? <TableCreateDialog branch={{ id: selectedBranch.id, name: selectedBranch.name, code: selectedBranch.code }} table={table} /> : null}<TableDeleteButton isActive={table.isActive} tableId={table.id} tableName={table.name} /></div></article>)}</div> : <p className="empty-state">ยังไม่มีโต๊ะในสาขานี้ กดปุ่ม “สร้างโต๊ะใหม่” เพื่อเพิ่มโต๊ะ</p>}
            <p className="configuration-notice"><span>เปิดโต๊ะที่เคาท์เตอร์เพื่อสร้าง QR ใหม่และส่งพิมพ์หน้าอัตโนมัติ</span></p>
          </article>
</section>
      </main>
    </AppShell>
  );
}
