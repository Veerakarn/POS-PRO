import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { KitchenDisplayClient } from "@/components/kitchen-display-client";
import { requirePermission } from "@/lib/auth";
import { userHasPermission } from "@/lib/authorization";
import { loadProductionBoard } from "@/lib/production-board";

export default async function KitchenBranchPage({ params }: { params: Promise<{ branchId: string }> }) {
  const { branchId } = await params;
  const user = await requirePermission("kitchen.view", branchId);
  const board = await loadProductionBoard(branchId, user.organizationId, "KITCHEN");
  if (!board) notFound();

<<<<<<< HEAD
  return <AppShell branchName={board.branch.name} organizationName={board.branch.organization.name} userName={user.displayName}>
    <KitchenDisplayClient
      branchId={branchId}
      trackingEnabled={board.branch.orderStatusTrackingEnabled}
      branchName={board.branch.name}
      stations={board.stations}
      unroutedTickets={board.unroutedTickets}
      area="KITCHEN"
      canManageTracking={userHasPermission(user.roleAssignments, "kitchen.manage", branchId)}
      canManageStations={userHasPermission(user.roleAssignments, "menu.manage")}
    />
  </AppShell>;
=======
  const orderItems = await db.orderItem.findMany({
    where: {
      status: { notIn: ["CANCELLED", "SERVED"] },
      order: {
        branchId: branch.id,
        status: { not: "CANCELLED" },
        tableSession: {
          status: { in: ["OPEN", "CHECK_REQUESTED", "PAYMENT_IN_PROGRESS"] },
        },
      },
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      orderId: true,
      status: true,
      nameSnapshot: true,
      quantity: true,
      note: true,
      createdAt: true,
      order: {
        select: {
          orderNumber: true,
          createdAt: true,
          tableSession: { select: { table: { select: { name: true, code: true } } } },
        },
      },
      menuItem: {
        select: {
          stationRoutes: {
            where: { station: { branchId: branch.id, isActive: true } },
            select: { stationId: true },
          },
        },
      },
    },
  });

  const ticketByStation = new Map(branch.stations.map((station) => [station.id, [] as KitchenTicket[]]));
  const unroutedTickets: KitchenTicket[] = [];
  for (const item of orderItems) {
    const ticket: KitchenTicket = {
      id: item.id,
      orderId: item.orderId,
      status: item.status,
      name: item.nameSnapshot,
      quantity: item.quantity,
      note: item.note,
      tableName: item.order.tableSession.table.name,
      tableCode: item.order.tableSession.table.code,
      orderNumber: item.order.orderNumber,
      createdAtLabel: formatTicketTime(item.order.createdAt),
      createdAt: item.order.createdAt.toISOString(),
    };
    if (!item.menuItem.stationRoutes.length) {
      unroutedTickets.push(ticket);
      continue;
    }
    for (const route of item.menuItem.stationRoutes) ticketByStation.get(route.stationId)?.push(ticket);
  }

  const stations: KitchenStationBoard[] = branch.stations.map((station) => ({
    id: station.id,
    name: station.name,
    kind: stationKindLabel(station.kind),
    tickets: ticketByStation.get(station.id) ?? [],
  }));

  return (
    <AppShell branchName={branch.name} organizationName={branch.organization.name} userName={user.displayName}>
      <KitchenDisplayClient branchId={branch.id} trackingEnabled={branch.orderStatusTrackingEnabled} branchName={branch.name} stations={stations} unroutedTickets={unroutedTickets} />
    </AppShell>
  );
>>>>>>> 3a02254f6e298c32c4f4d572cdd9cef4ed902485
}
