import { notFound } from "next/navigation";
import { connection } from "next/server";

import {
  OrderingClient,
  type OrderingMenuItem,
} from "@/components/ordering-client";
import { db } from "@/lib/db";
import { readOptionGroups } from "@/lib/menu-options";

export default async function LiveCustomerOrderingPage({
  params,
  searchParams,
}: {
  params: Promise<{ branchSlug: string; branchCode: string; tableCode: string }>;
  searchParams: Promise<{ k?: string; s?: string }>;
}) {
  await connection();
  const [{ branchSlug, branchCode, tableCode }, { k: qrSecret, s: sessionNonce }] = await Promise.all([params, searchParams]);
  if (!qrSecret || !sessionNonce) notFound();

  const table = await db.restaurantTable.findFirst({
    where: {
      code: tableCode.toUpperCase(),
      qrSecret,
      isActive: true,
      sessions: { some: { accessNonce: sessionNonce, status: { in: ["OPEN", "CHECK_REQUESTED", "PAYMENT_IN_PROGRESS"] } } },
      branch: {
        code: branchCode.toUpperCase(),
        organization: {
          slug: branchSlug.toLowerCase(),
        },
      },
    },
    select: {
      name: true,
      code: true,
      sessions: {
        where: { accessNonce: sessionNonce, status: { in: ["OPEN", "CHECK_REQUESTED", "PAYMENT_IN_PROGRESS"] } },
        select: { id: true },
        take: 1,
      },
      branch: {
        select: {
          name: true,
          organization: {
            select: {
              name: true,
              menuItems: {
                where: { isActive: true, category: { isActive: true } },
                orderBy: { createdAt: "asc" },
                select: {
                  id: true,
                  name: true,
                  description: true,
                  optionGroups: true,
                  priceSatang: true,
                  imageUrl: true,
                  category: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!table) notFound();

  const menuItems: OrderingMenuItem[] = table.branch.organization.menuItems.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    optionGroups: readOptionGroups(item.optionGroups),
    priceSatang: item.priceSatang,
    imageUrl: item.imageUrl,
    category: item.category.name,
  }));

  return (
    <OrderingClient
      branchName={table.branch.name}
      menuItems={menuItems}
      restaurantName={table.branch.organization.name}
      tableCode={table.code}
      tableName={table.name}
      orderingContext={{
        branchSlug,
        branchCode,
        qrSecret,
      sessionNonce,
      }}
    />
  );
}
