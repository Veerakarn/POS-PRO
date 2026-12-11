import { redirect } from "next/navigation";
import { connection } from "next/server";

import { AppShell } from "@/components/app-shell";
import {
  CounterPosLiveClient,
  type CounterTable,
  type CounterTableStatus,
} from "@/components/counter-pos-live-client";
import { requirePermission } from "@/lib/auth";
import { userHasPermission } from "@/lib/authorization";
import { db } from "@/lib/db";

function formatUpdatedAt(date: Date) {
  const differenceMinutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60_000));
  if (differenceMinutes < 1) return "เมื่อสักครู่";
  if (differenceMinutes < 60) return `${differenceMinutes} นาที`;
  const hours = Math.floor(differenceMinutes / 60);
  return `${hours} ชม.`;
}

export default async function CounterPosPage({
  params,
  searchParams,
}: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ table?: string }>;
}) {
  await connection();
  const [{ branchId }, query] = await Promise.all([params, searchParams]);
  const user = await requirePermission("pos.use", branchId);
  const canReceivePayments = userHasPermission(user.roleAssignments, "payment.receive", branchId);
  const canSplitBills = userHasPermission(user.roleAssignments, "bill.split", branchId);
  const canDiscountBills = userHasPermission(user.roleAssignments, "bill.discount", branchId);
  const canCancelOrders = userHasPermission(user.roleAssignments, "order.cancel", branchId);
  const canVoidBills = userHasPermission(user.roleAssignments, "bill.void", branchId);
  const canManageTables = userHasPermission(user.roleAssignments, "table.manage", branchId);
  const canConfigurePayments = userHasPermission(user.roleAssignments, "payment.configure", branchId);
  const canManageServiceRequests = userHasPermission(user.roleAssignments, "service.manage", branchId);
  const branch = await db.branch.findFirst({
    where: {
      id: branchId,
      organizationId: user.organizationId,
    },
    select: {
      id: true,
      name: true,
      organization: { select: { name: true } },
      tables: {
        where: { isActive: true },
        orderBy: { code: "asc" },
        select: {
          id: true,
          code: true,
          name: true,
          capacity: true,
          sessions: {
            where: { status: { in: ["OPEN", "CHECK_REQUESTED", "PAYMENT_IN_PROGRESS"] } },
            orderBy: { openedAt: "desc" },
            take: 1,
            select: {
              id: true,
              status: true,
              updatedAt: true,
              orders: {
                where: { status: { not: "CANCELLED" } },
                orderBy: { createdAt: "asc" },
                select: {
                  id: true,
                  updatedAt: true,
                  items: {
                    where: { status: { not: "CANCELLED" } },
                    orderBy: { createdAt: "asc" },
                    select: {
                      id: true,
                      nameSnapshot: true,
                      quantity: true,
                      priceSatang: true,
                      status: true,
                      billLines: {
                        where: { bill: { status: { not: "VOIDED" } } },
                        select: { quantity: true },
                      },
                    },
                  },
                },
              },
              bills: {
                where: { status: { not: "VOIDED" } },
                orderBy: { createdAt: "asc" },
                select: {
                  id: true,
                  billNumber: true,
                  status: true,
                  subtotalSatang: true,
                  discountSatang: true,
                  taxSatang: true,
                  totalSatang: true,
                  lines: { orderBy: { createdAt: "asc" }, select: { id: true, orderItemId: true, quantity: true, nameSnapshot: true, subtotalSatang: true } },
                  discounts: { orderBy: { createdAt: "asc" }, select: { id: true, billLineId: true, amountSatang: true, reason: true } },
                  member: { select: { id: true, name: true, phone: true, loyaltyEntries: { select: { points: true } } } },
                  taxInvoices: { select: { id: true, invoiceNumber: true } },
                  payments: { where: { status: "SUCCEEDED" }, select: { amountSatang: true } },
                },
              },
            },
          },
        },
      },
      paymentMethods: { where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { code: true, name: true, isCash: true } },
      cashShifts: { where: { userId: user.id, status: "OPEN" }, take: 1, select: { id: true } },
    },
  });
  if (!branch) redirect("/settings/branches");

  const pendingServiceRequests = canManageServiceRequests
    ? await db.serviceRequest.count({ where: { branchId: branch.id, status: { in: ["OPEN", "ACKNOWLEDGED"] } } })
    : 0;

  const tables: CounterTable[] = branch.tables.map((table) => {
    const session = table.sessions[0];
    const orderLines = session?.orders.flatMap((order) => order.items.map((item) => ({
      id: item.id,
      name: item.nameSnapshot,
      quantity: item.quantity,
      priceSatang: item.priceSatang,
      status: item.status,
      billedQuantity: item.billLines.reduce((sum, line) => sum + line.quantity, 0),
    }))) ?? [];
    const hasPreparingItem = orderLines.some((item) => ["NEW", "ACKNOWLEDGED", "PREPARING"].includes(item.status));
    let status: CounterTableStatus = "ว่าง";
    if (session?.status === "CHECK_REQUESTED" || session?.status === "PAYMENT_IN_PROGRESS") status = "ขอเช็กบิล";
    else if (session && hasPreparingItem && !orderLines.some((item) => item.status === "SERVED")) status = "รออาหาร";
    else if (session && orderLines.length && orderLines.every((item) => item.status === "SERVED")) status = "เสิร์ฟครบแล้ว";
    else if (session && orderLines.some((item) => item.status === "SERVED")) status = "เสิร์ฟแล้ว";
    else if (session && orderLines.some((item) => item.status === "READY")) status = "รออาหาร";
    else if (session && orderLines.length) status = "กำลังสั่งอาหาร";
    else if (session) status = "มีลูกค้า";

    const lastOrderUpdate = session?.orders.reduce<Date | null>(
      (latest, order) => !latest || order.updatedAt > latest ? order.updatedAt : latest,
      null,
    );
    const latestUpdate = lastOrderUpdate ?? session?.updatedAt ?? null;

    return {
      id: table.id,
      code: table.code,
      name: table.name,
      capacity: table.capacity,
      status,
      sessionId: session?.id ?? null,
      totalSatang: orderLines.reduce((total, item) => total + item.priceSatang * item.quantity, 0),
      updatedAtLabel: latestUpdate ? formatUpdatedAt(latestUpdate) : null,
      hasOpenSession: Boolean(session),
      orderLines,
      bills: session?.bills.map((bill) => ({
        id: bill.id,
        billNumber: bill.billNumber,
        status: bill.status,
        subtotalSatang: bill.subtotalSatang,
        discountSatang: bill.discountSatang,
        taxSatang: bill.taxSatang,
        totalSatang: bill.totalSatang,
        paidSatang: bill.payments.reduce((sum, payment) => sum + payment.amountSatang, 0),
        lines: bill.lines.map((line) => ({ id: line.id, orderItemId: line.orderItemId, quantity: line.quantity, name: line.nameSnapshot, subtotalSatang: line.subtotalSatang })),
        discounts: bill.discounts,
        member: bill.member ? { ...bill.member, points: bill.member.loyaltyEntries.reduce((sum, entry) => sum + entry.points, 0) } : null,
        taxInvoices: bill.taxInvoices,
      })) ?? [],
    };
  });

  return (
    <AppShell branchName={branch.name} organizationName={branch.organization.name} userName={user.displayName}>
      <CounterPosLiveClient
        branchId={branch.id}
        branchName={branch.name}
        organizationName={branch.organization.name}
        initialTableId={query.table}
        canReceivePayments={canReceivePayments}
        canSplitBills={canSplitBills}
        canDiscountBills={canDiscountBills}
        canCancelOrders={canCancelOrders}
        canVoidBills={canVoidBills}
        canManageTables={canManageTables}
        canConfigurePayments={canConfigurePayments}
        canManageServiceRequests={canManageServiceRequests}
        pendingServiceRequests={pendingServiceRequests}
        paymentMethods={branch.paymentMethods}
        hasOpenCashShift={branch.cashShifts.length > 0}
        tables={tables}
      />
    </AppShell>
  );
}
