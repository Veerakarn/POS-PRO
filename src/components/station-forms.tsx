"use client";

import { useActionState } from "react";
import { StationActionIcon } from "@/components/station-action-icon";

import {
  createProductionStation,
  updateProductionStation,
  updateMenuStationRoute,
  routeMenuItemToStation,
  type StationState,
} from "@/app/settings/stations/actions";

const initialState: StationState = {};

type BranchOption = { id: string; name: string; code: string };
type StationOption = { id: string; name: string; kind: string };
type MenuOption = { id: string; name: string; category: string };

export function StationForm({ branches, selectedBranchId, station }: { branches: BranchOption[]; selectedBranchId: string; station?: StationOption }) {
  const [state, formAction, isPending] = useActionState(station ? updateProductionStation : createProductionStation, initialState);

  return (
    <form action={formAction} className="branch-form">
      {station ? <input type="hidden" name="stationId" value={station.id} /> : null}
      <label><span>สาขา</span><select defaultValue={selectedBranchId} name="branchId">{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name} · {branch.code}</option>)}</select></label>
      <label><span>ชื่อจุดผลิต</span><input name="name" defaultValue={station?.name} maxLength={60} placeholder="เช่น ครัวร้อน, บาร์น้ำ" required /></label>
      <label><span>ประเภท</span><select defaultValue={station?.kind ?? "KITCHEN"} name="kind"><option value="KITCHEN">ครัว</option><option value="BAR">บาร์เครื่องดื่ม</option><option value="SERVICE">จุดบริการ</option><option value="OTHER">อื่น ๆ</option></select></label>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <p className="form-success" role="status">{state.success}</p> : null}
      <button className="primary-button" disabled={isPending} type="submit">{isPending ? "กำลังบันทึก…" : station ? "บันทึก" : "เพิ่มจุดผลิต"}</button>
    </form>
  );
}

export function MenuStationRouteForm({ stations, menuItems, route }: { stations: StationOption[]; menuItems: MenuOption[]; route?: { id: string; menuItemId: string; stationId: string } }) {
  const [state, formAction, isPending] = useActionState(route ? updateMenuStationRoute : routeMenuItemToStation, initialState);
  if (!stations.length || !menuItems.length) return <p className="empty-state">เพิ่มจุดผลิตและเมนูก่อนกำหนดเส้นทางการผลิต</p>;

  return (
    <form action={formAction} className="branch-form station-route-form">
      {route ? <input type="hidden" name="routeId" value={route.id} /> : null}
      <label><span>เมนู</span><select name="menuItemId" defaultValue={route?.menuItemId} required>{menuItems.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.category}</option>)}</select></label>
      <label><span>ส่งไปที่</span><select name="stationId" defaultValue={route?.stationId} required>{stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}</select></label>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <p className="form-success" role="status">{state.success}</p> : null}
      <button className="primary-button" disabled={isPending} type="submit"><StationActionIcon kind="check" />{isPending ? "กำลังบันทึก…" : "บันทึกเส้นทาง"}</button>
    </form>
  );
}
