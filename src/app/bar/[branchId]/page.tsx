import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { KitchenDisplayClient } from "@/components/kitchen-display-client";
import { requirePermission } from "@/lib/auth";
import { userHasPermission } from "@/lib/authorization";
import { loadProductionBoard } from "@/lib/production-board";

export default async function BarBranchPage({ params }: { params: Promise<{ branchId: string }> }) {
  const { branchId } = await params;
  const user = await requirePermission("bar.view", branchId);
  const board = await loadProductionBoard(branchId, user.organizationId, "BAR");
  if (!board) notFound();
  const otherBoard = userHasPermission(user.roleAssignments, "kitchen.view", branchId) ? await loadProductionBoard(branchId, user.organizationId, "KITCHEN") : null;

  return <AppShell branchName={board.branch.name} organizationName={board.branch.organization.name} userName={user.displayName}>
    <KitchenDisplayClient
      branchId={branchId}
      trackingEnabled={board.branch.orderStatusTrackingEnabled}
      branchName={board.branch.name}
      stations={[...board.stations, ...(otherBoard?.stations ?? [])]}
      unroutedTickets={otherBoard?.unroutedTickets ?? []}
      area="BAR"
      canManageTracking={false}
      canManageStations={userHasPermission(user.roleAssignments, "menu.manage")}
    />
  </AppShell>;
}
