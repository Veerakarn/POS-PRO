import { redirect } from "next/navigation";
import { connection } from "next/server";

import { BranchForm } from "@/components/branch-form";
import { BranchDeleteButton } from "@/components/branch-delete-button";
import { AppShell } from "@/components/app-shell";
import { MenuDialog } from "@/components/menu-dialog";
import { BranchStatusButton } from "@/components/branch-status-button";
import { requireOrganizationPermission } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function BranchesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await connection();
  const user = await requireOrganizationPermission("branch.manage");
  const organization = await db.organization.findUnique({
    where: { id: user.organizationId },
    select: {
      name: true,
      branches: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          code: true,
          timezone: true,
          currency: true,
          createdAt: true,
          isActive: true,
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
  });

  if (!organization) redirect("/setup");
  const query = (await searchParams).q?.trim().slice(0,100) ?? "";
  const visibleBranches = organization.branches.filter(branch => `${branch.name} ${branch.code}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const primaryBranch = organization.branches[0];

  return (
    <AppShell branchName={primaryBranch?.name} organizationName={organization.name} userName={user.displayName}>
      <main className="branch-page branches-management-page branches-reference">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">สาขาทั้งหมด</p>
            <h1>จัดการสาขา</h1>
            <p className="page-description">สร้างสาขาได้ไม่จำกัด แล้วค่อยกำหนดโต๊ะ เมนู จุดผลิต และเครื่องพิมพ์ของแต่ละสาขา</p>
          </div>
          <form className="branch-search" method="get"><input name="q" defaultValue={query} placeholder="ค้นหาชื่อสาขา..." aria-label="ค้นหาชื่อสาขา" /><button className="secondary-button" type="submit">ค้นหา</button></form><MenuDialog title="+ เพิ่มสาขาใหม่" primary><BranchForm /></MenuDialog>
        </header>
        <section className="branch-layout">
          <article className="branch-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">สาขาในระบบ</p><h2>{organization.branches.length} สาขา</h2></div>
            </div>
            <div className="branch-list">
              {visibleBranches.map((branch) => (
                <article className={`branch-item${branch.isActive ? "" : " branch-disabled"}`} key={branch.id}>
                  <div>
                    <strong>{branch.name}</strong>
                    <p>{branch.code} · {branch.timezone} · {branch.currency}</p>
                  </div>
                  <div className="branch-item-actions"><span className={`branch-activity-status ${branch.isActive ? "active" : "inactive"}`}>{branch.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}</span>
<details className="branch-actions-menu"><summary aria-label={`จัดการสาขา ${branch.name}`}>⋯</summary><div className="branch-management-actions"><MenuDialog title="แก้ไขสาขา"><BranchForm branch={branch} /></MenuDialog><BranchStatusButton id={branch.id} name={branch.name} active={branch.isActive} /></div>
                    <div className="branch-counts" aria-label={`สถานะ ${branch.name}`}>
                      <span>{branch._count.tables} โต๊ะ</span>
                      <span>{branch._count.stations} จุดผลิต</span>
                      <span>{branch._count.printers} เครื่องพิมพ์</span>
                    </div>
                    {organization.branches.length > 1
                      ? <BranchDeleteButton branchId={branch.id} branchName={branch.name} />
                      : <small className="branch-delete-message">ต้องมีอย่างน้อย 1 สาขา</small>}
                  </details></div>
                </article>
              ))}
            </div>
          </article>

        </section>
      </main>
    </AppShell>
  );
}
