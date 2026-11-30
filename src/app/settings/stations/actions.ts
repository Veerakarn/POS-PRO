"use server";

import { revalidatePath } from "next/cache";

import { requireOrganizationPermission } from "@/lib/auth";
import { db } from "@/lib/db";

export type StationState = {
  error?: string;
  success?: string;
};

function readText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function refreshStationPages(branchId: string) {
  revalidatePath("/settings/stations");
  revalidatePath(`/kitchen/${branchId}`);
  revalidatePath("/kitchen");
  revalidatePath(`/pos/${branchId}`);
  revalidatePath("/dashboard");
}

export async function createProductionStation(_: StationState, formData: FormData): Promise<StationState> {
  const user = await requireOrganizationPermission("menu.manage");
  const branchId = readText(formData, "branchId");
  const name = readText(formData, "name");
  const kind = readText(formData, "kind");
  const allowedKinds = ["KITCHEN", "BAR", "SERVICE", "OTHER"];

  if (!branchId || !name || name.length > 60 || !allowedKinds.includes(kind)) {
    return { error: "กรอกชื่อจุดผลิตและประเภทให้ถูกต้อง" };
  }

  const branch = await db.branch.findFirst({
    where: { id: branchId, organizationId: user.organizationId },
    select: { id: true },
  });
  if (!branch) return { error: "ไม่พบสาขาที่เลือก" };

  try {
    const station = await db.$transaction(async (tx) => {
      const createdStation = await tx.productionStation.create({
        data: { branchId: branch.id, name, kind },
      });
      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          branchId: branch.id,
          actorId: user.id,
          action: "production_station.created",
          entityType: "ProductionStation",
          entityId: createdStation.id,
          after: { name: createdStation.name, kind: createdStation.kind },
        },
      });
      return createdStation;
    });
    refreshStationPages(branch.id);
    return { success: `เพิ่มจุดผลิต ${station.name} แล้ว` };
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? error.code : undefined;
    if (code === "P2002") return { error: "มีจุดผลิตชื่อนี้ในสาขาที่เลือกแล้ว" };
    return { error: "เพิ่มจุดผลิตไม่สำเร็จ กรุณาลองอีกครั้ง" };
  }
}

export async function routeMenuItemToStation(_: StationState, formData: FormData): Promise<StationState> {
  const user = await requireOrganizationPermission("menu.manage");
  const stationId = readText(formData, "stationId");
  const menuItemId = readText(formData, "menuItemId");
  if (!stationId || !menuItemId) return { error: "เลือกจุดผลิตและเมนูที่ต้องการ" };

  const [station, menuItem] = await Promise.all([
    db.productionStation.findFirst({
      where: { id: stationId, branch: { organizationId: user.organizationId }, isActive: true },
      select: { id: true, branchId: true, name: true },
    }),
    db.menuItem.findFirst({
      where: { id: menuItemId, organizationId: user.organizationId, isActive: true, category: { isActive: true } },
      select: { id: true, name: true },
    }),
  ]);
  if (!station || !menuItem) return { error: "ไม่พบจุดผลิตหรือเมนูที่เลือก" };

  try {
    await db.$transaction(async (tx) => {
      const route = await tx.menuItemStation.create({
        data: { stationId: station.id, menuItemId: menuItem.id },
      });
      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          branchId: station.branchId,
          actorId: user.id,
          action: "menu_item.routed_to_station",
          entityType: "MenuItemStation",
          entityId: route.id,
          after: { stationId: station.id, menuItemId: menuItem.id },
        },
      });
    });
    refreshStationPages(station.branchId);
    return { success: `ส่ง ${menuItem.name} ไปยัง ${station.name} แล้ว` };
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? error.code : undefined;
    if (code === "P2002") return { error: "เมนูนี้ถูกกำหนดไปยังจุดผลิตนี้แล้ว" };
    return { error: "กำหนดเส้นทางเมนูไม่สำเร็จ กรุณาลองอีกครั้ง" };
  }
}

export async function updateProductionStation(_: StationState, form: FormData): Promise<StationState> {
  const user = await requireOrganizationPermission("menu.manage");
  const id = readText(form, "stationId");
  const name = readText(form, "name");
  const kind = readText(form, "kind");
  if (!id || !name || name.length > 60 || !["KITCHEN", "BAR", "SERVICE", "OTHER"].includes(kind)) return { error: "กรอกชื่อจุดผลิตและประเภทให้ถูกต้อง" };
  try {
    const branchId = await db.$transaction(async (tx) => {
      const station = await tx.productionStation.findFirst({ where: { id, isActive: true, branch: { organizationId: user.organizationId } } });
      if (!station) throw new Error("ไม่พบจุดผลิต");
      await tx.productionStation.update({ where: { id }, data: { name, kind } });
      await tx.auditLog.create({ data: { organizationId: user.organizationId, branchId: station.branchId, actorId: user.id, action: "production_station.updated", entityType: "ProductionStation", entityId: id, before: { name: station.name, kind: station.kind }, after: { name, kind } } });
      return station.branchId;
    }, { isolationLevel: "Serializable" });
    refreshStationPages(branchId);
    return { success: "บันทึกจุดผลิตแล้ว" };
  } catch { return { error: "แก้ไขไม่สำเร็จ ชื่ออาจซ้ำหรือจุดผลิตเปลี่ยนแปลงแล้ว" }; }
}

export async function deleteProductionStation(_: StationState, form: FormData): Promise<StationState> {
  const user = await requireOrganizationPermission("menu.manage");
  const id = readText(form, "stationId");
  try {
    const branchId = await db.$transaction(async (tx) => {
      const station = await tx.productionStation.findFirst({ where: { id, isActive: true, branch: { organizationId: user.organizationId } } });
      if (!station) throw new Error("ไม่พบจุดผลิต");
      await tx.productionStation.update({ where: { id }, data: { isActive: false } });
      await tx.auditLog.create({ data: { organizationId: user.organizationId, branchId: station.branchId, actorId: user.id, action: "production_station.deactivated", entityType: "ProductionStation", entityId: id, before: { isActive: true }, after: { isActive: false } } });
      return station.branchId;
    }, { isolationLevel: "Serializable" });
    refreshStationPages(branchId);
    return { success: "ลบจุดผลิตออกจากการใช้งานแล้ว" };
  } catch { return { error: "ลบจุดผลิตไม่สำเร็จ กรุณาลองอีกครั้ง" }; }
}

export async function updateMenuStationRoute(_: StationState, form: FormData): Promise<StationState> {
  const user = await requireOrganizationPermission("menu.manage");
  const id = readText(form, "routeId");
  const stationId = readText(form, "stationId");
  const menuItemId = readText(form, "menuItemId");
  if (!id || !stationId || !menuItemId) return { error: "เลือกเมนูและจุดผลิตให้ครบ" };
  try {
    const branchId = await db.$transaction(async (tx) => {
      const route = await tx.menuItemStation.findFirst({ where: { id, station: { branch: { organizationId: user.organizationId } } }, include: { station: true } });
      if (!route) throw new Error("ไม่พบเส้นทาง");
      const station = await tx.productionStation.findFirst({ where: { id: stationId, branchId: route.station.branchId, isActive: true } });
      const menu = await tx.menuItem.findFirst({ where: { id: menuItemId, organizationId: user.organizationId, isActive: true, category: { isActive: true } } });
      if (!station || !menu) throw new Error("ไม่พบเมนูหรือจุดผลิตในสาขานี้");
      await tx.menuItemStation.update({ where: { id }, data: { stationId, menuItemId } });
      await tx.auditLog.create({ data: { organizationId: user.organizationId, branchId: station.branchId, actorId: user.id, action: "menu_route.updated", entityType: "MenuItemStation", entityId: id, before: { menuItemId: route.menuItemId, stationId: route.stationId }, after: { menuItemId, stationId } } });
      return station.branchId;
    }, { isolationLevel: "Serializable" });
    refreshStationPages(branchId);
    return { success: "บันทึกเส้นทางแล้ว" };
  } catch { return { error: "แก้ไขเส้นทางไม่สำเร็จ เส้นทางอาจซ้ำหรือข้อมูลเปลี่ยนแปลงแล้ว" }; }
}

export async function deleteMenuStationRoute(_: StationState, form: FormData): Promise<StationState> {
  const user = await requireOrganizationPermission("menu.manage");
  const id = readText(form, "routeId");
  try {
    const branchId = await db.$transaction(async (tx) => {
      const route = await tx.menuItemStation.findFirst({ where: { id, station: { branch: { organizationId: user.organizationId } } }, include: { station: true } });
      if (!route) throw new Error("ไม่พบเส้นทาง");
      await tx.menuItemStation.delete({ where: { id } });
      await tx.auditLog.create({ data: { organizationId: user.organizationId, branchId: route.station.branchId, actorId: user.id, action: "menu_route.deleted", entityType: "MenuItemStation", entityId: id, before: { menuItemId: route.menuItemId, stationId: route.stationId } } });
      return route.station.branchId;
    }, { isolationLevel: "Serializable" });
    refreshStationPages(branchId);
    return { success: "ลบเส้นทางแล้ว" };
  } catch { return { error: "ลบเส้นทางไม่สำเร็จ กรุณาลองอีกครั้ง" }; }
}