import { OrderingClient } from "@/components/ordering-client";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { readOptionGroups } from "@/lib/menu-options";

export default async function CustomerOrderingPage({
  params,
}: {
  params: Promise<{ branchSlug: string; branchCode: string }>;
}) {
  await connection();
  const { branchSlug } = await params;
  if (branchSlug !== "demo") notFound();
  const user = await requireAuthenticatedUser();
  const organization = await db.organization.findUnique({
    where: { id: user.organizationId },
    select: {
      name: true,
      branches: { orderBy: [{ isActive: "desc" }, { createdAt: "asc" }], take: 1, select: { name: true } },
      menuItems: {
        where: { isActive: true, category: { isActive: true } },
        orderBy: [{ category: { sortOrder: "asc" } }, { createdAt: "asc" }],
        select: { id: true, name: true, description: true, priceSatang: true, imageUrl: true, optionGroups: true, category: { select: { name: true } } },
      },
    },
  });
  if (!organization) redirect("/setup");
  return <OrderingClient tableCode="" tableName="รายการอาหาร" restaurantName={organization.name} branchName={organization.branches[0]?.name}
    menuItems={organization.menuItems.map(item => ({ ...item, category: item.category.name, optionGroups: readOptionGroups(item.optionGroups) }))} />;
}
