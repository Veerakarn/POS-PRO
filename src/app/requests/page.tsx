import { connection } from "next/server";

import { AppShell } from "@/components/app-shell";
import { RequestAutoRefresh } from "@/components/request-auto-refresh";
import { RequestBoard } from "@/components/request-board";
import { getPermissionScope, requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { bangkokDateKey } from "@/lib/report-period";

export default async function RequestsPage() {
  await connection();
  const user = await requirePermission("service.manage");
  const scope = getPermissionScope(user, "service.manage");
  const today = new Date(`${bangkokDateKey(new Date())}T00:00:00+07:00`);
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const [organization, requests] = await Promise.all([
    db.organization.findUnique({
      where: { id: user.organizationId },
      select: {
        name: true,
        branches: {
          where: !scope.allBranches ? { id: { in: scope.branchIds } } : undefined,
          take: 1,
          orderBy: { createdAt: "asc" },
          select: { name: true },
        },
      },
    }),
    db.serviceRequest.findMany({
      where: {
        branch: { organizationId: user.organizationId },
        ...(!scope.allBranches ? { branchId: { in: scope.branchIds } } : {}),
        OR: [
          { status: { in: ["OPEN", "ACKNOWLEDGED"] } },
          { status: "RESOLVED", updatedAt: { gte: today, lt: tomorrow } },
        ],
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        type: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        table: { select: { name: true, code: true } },
        branch: { select: { name: true } },
      },
    }),
  ]);

  if (!organization) return null;
  const pendingCount = requests.filter((request) => request.status !== "RESOLVED").length;
  const sortedRequests = [...requests].sort((a, b) =>
    Number(a.status === "RESOLVED") - Number(b.status === "RESOLVED")
    || (a.status === "RESOLVED" ? b.updatedAt.getTime() - a.updatedAt.getTime() : a.createdAt.getTime() - b.createdAt.getTime()));

  return (
    <AppShell branchName={organization.branches[0]?.name} organizationName={organization.name} userName={user.displayName}>
      <main className="branch-page requests-page requests-reference">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">บริการหน้าร้าน</p>
            <h1>คำขอจากโต๊ะ</h1>
            <p className="page-description">รับเรื่องเรียกพนักงานและเช็กบิลจากลูกค้าที่สแกนคิวอาร์โค้ด</p>
            <RequestAutoRefresh />
          </div>
          <span className="request-total">{pendingCount} รายการรอดำเนินการ</span>
        </header>
        {requests.length ? <RequestBoard requests={sortedRequests.map(request => ({ ...request, createdAt: request.createdAt.toISOString(), updatedAt: request.updatedAt.toISOString() }))} /> : <section className="empty-request-state"><span>✓</span><h2>ไม่มีคำขอค้างอยู่</h2><p>คำขอจาก QR ของลูกค้าจะแสดงในหน้านี้ทันที</p></section>}
      </main>
    </AppShell>
  );
}
