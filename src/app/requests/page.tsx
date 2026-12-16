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
  const acknowledgements = requests.length ? await db.auditLog.findMany({
    where: { organizationId: user.organizationId, entityType: "ServiceRequest", entityId: { in: requests.map(request => request.id) }, action: "service_request.acknowledged" },
    orderBy: { createdAt: "asc" },
    select: { entityId: true, createdAt: true },
  }) : [];
  const acknowledgedTimes = new Map<string, string>();
  for (const entry of acknowledgements) {
    if (!acknowledgedTimes.has(entry.entityId)) acknowledgedTimes.set(entry.entityId, entry.createdAt.toISOString());
  }
  const statusPriority: Record<string, number> = { OPEN: 0, ACKNOWLEDGED: 1, RESOLVED: 2 };
  const sortedRequests = [...requests].sort((a, b) =>
    (statusPriority[a.status] ?? 3) - (statusPriority[b.status] ?? 3)
    || b.createdAt.getTime() - a.createdAt.getTime()
    || b.id.localeCompare(a.id));

  return (
    <AppShell branchName={organization.branches[0]?.name} organizationName={organization.name} userName={user.displayName}>
      <main className="branch-page requests-page requests-reference">
        <RequestAutoRefresh />
        {requests.length ? <RequestBoard requests={sortedRequests.map(request => ({ ...request, acknowledgedAt: acknowledgedTimes.get(request.id) ?? null, createdAt: request.createdAt.toISOString(), updatedAt: request.updatedAt.toISOString() }))} /> : <section className="empty-request-state"><span>✓</span><h2>ไม่มีคำขอค้างอยู่</h2><p>คำขอจาก QR ของลูกค้าจะแสดงในหน้านี้ทันที</p></section>}
      </main>
    </AppShell>
  );
}
