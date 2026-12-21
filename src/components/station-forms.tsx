"use client";
import { SuccessNotice } from "@/components/success-notice";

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

export function StationForm({ selectedBranchId, station }: { branches: BranchOption[]; selectedBranchId: string; station?: StationOption }) {
  const [state, formAction, isPending] = useActionState(station ? updateProductionStation : createProductionStation, initialState);

  return (
    <form action={formAction} className={`branch-form${station ? " station-edit-form" : " station-create-form"}`}>
      {station ? <input type="hidden" name="stationId" value={station.id} /> : null}
      <input type="hidden" name="branchId" value={selectedBranchId} />
      <label><span>ชื่อจุดผลิต</span><input name="name" defaultValue={station?.name} maxLength={60} placeholder="เช่น ครัว" required /></label>
      <label><span>ประเภท</span><select defaultValue={station?.kind ?? "KITCHEN"} name="kind"><option value="KITCHEN">ครัว</option><option value="BAR">บาร์เครื่องดื่ม</option><option value="SERVICE">จุดบริการ</option><option value="OTHER">อื่น ๆ</option></select></label>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
      <button className="primary-button" disabled={isPending} type="submit">{station ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7" /></svg> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>}{isPending ? "กำลังบันทึก…" : station ? "บันทึก" : "เพิ่มจุดผลิต"}</button>
    </form>
  );
}

export function MenuStationRouteForm({ stations, menuItems, route }: { stations: StationOption[]; menuItems: MenuOption[]; route?: { id: string; menuItemId: string; stationId: string } }) {
  const [state, formAction, isPending] = useActionState(route ? updateMenuStationRoute : routeMenuItemToStation, initialState);
  if (!stations.length || !menuItems.length) return <p className="empty-state">เพิ่มจุดผลิตและเมนูก่อนกำหนดเส้นทางการผลิต</p>;

  return (
    <form action={formAction} className={`branch-form station-route-form${route ? " station-route-edit-form" : ""}`}>
      {route ? <input type="hidden" name="routeId" value={route.id} /> : null}
      <label><span>เมนู</span><select name="menuItemId" defaultValue={route?.menuItemId} required>{menuItems.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.category}</option>)}</select></label>
      <label><span>{route ? "ประเภท" : "ส่งไปที่"}</span><select name="stationId" defaultValue={route?.stationId} required>{stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}</select></label>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
      <button className="primary-button" disabled={isPending} type="submit">{route ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7" /></svg> : <StationActionIcon kind="check" />}{isPending ? "กำลังบันทึก…" : "บันทึกเส้นทาง"}</button>
    </form>
  );
}
