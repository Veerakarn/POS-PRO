import { db } from "@/lib/db";
import { filterStationsByArea, stationMatchesArea, type ProductionArea } from "@/lib/production-access";

export type ProductionTicket = {
  id: string;
  orderId: string;
  status: string;
  name: string;
  quantity: number;
  note: string | null;
  tableName: string;
  tableCode: string;
  orderNumber: number;
  createdAtLabel: string;
  createdAt?: string;
};

export type ProductionStationBoard = {
  id: string;
  name: string;
  kind: string;
  tickets: ProductionTicket[];
};

function formatTicketTime(date: Date) {
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60_000));
  if (minutes < 1) return "เมื่อสักครู่";
  if (minutes < 60) return `${minutes} นาที`;
  return `${Math.floor(minutes / 60)} ชม.`;
}

function stationKindLabel(kind: string) {
  if (kind === "KITCHEN") return "ครัว";
  if (kind === "BAR") return "บาร์";
  if (kind === "SERVICE") return "บริการ";
  return "อื่น ๆ";
}

export async function loadProductionBoard(branchId: string, organizationId: string, area: ProductionArea) {
  const branch = await db.branch.findFirst({
    where: { id: branchId, organizationId },
    select: {
      id: true,
      name: true,
      orderStatusTrackingEnabled: true,
      organization: { select: { name: true } },
      stations: {
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, kind: true },
      },
    },
  });
  if (!branch) return null;

  const areaStations = filterStationsByArea(branch.stations, area);
  const ticketByStation = new Map(areaStations.map((station) => [station.id, [] as ProductionTicket[]]));
  const unroutedTickets: ProductionTicket[] = [];
  const orderItems = await db.orderItem.findMany({
    where: {
      status: { notIn: ["CANCELLED", "SERVED"] },
      order: {
        branchId: branch.id,
        status: { not: "CANCELLED" },
        tableSession: { status: { in: ["OPEN", "CHECK_REQUESTED", "PAYMENT_IN_PROGRESS"] } },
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
            select: { stationId: true, station: { select: { kind: true } } },
          },
        },
      },
    },
  });

  for (const item of orderItems) {
    const ticket: ProductionTicket = {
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
      if (area === "KITCHEN") unroutedTickets.push(ticket);
      continue;
    }
    for (const route of item.menuItem.stationRoutes) {
      if (stationMatchesArea(area, route.station.kind)) ticketByStation.get(route.stationId)?.push(ticket);
    }
  }

  return {
    branch,
    stations: areaStations.map((station) => ({
      id: station.id,
      name: station.name,
      kind: stationKindLabel(station.kind),
      tickets: ticketByStation.get(station.id) ?? [],
    })),
    unroutedTickets,
  };
}
