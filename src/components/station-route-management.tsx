"use client";
import { SuccessNotice } from "@/components/success-notice";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { StationActionIcon } from "@/components/station-action-icon";
import { deleteMenuStationRoute, deleteProductionStation } from "@/app/settings/stations/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { MenuDialog } from "@/components/menu-dialog";
import { MenuStationRouteForm } from "@/components/station-forms";

type Station = { id: string; name: string; kind: string };
type Menu = { id: string; name: string; category: string };
type Route = { id: string; stationId: string; menuItemId: string; name: string; category: string };

export function StationCardMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => { if (!document.querySelector("dialog:modal") && !ref.current?.contains(event.target as Node)) ref.current?.removeAttribute("open"); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return <details ref={ref} className="station-card-menu"><summary aria-label="จัดการจุดผลิต">⋯</summary><div>{children}</div></details>;
}

export function DeleteStationResource({ id, name, station = false }: { id: string; name: string; station?: boolean }) {
  const [state, action, pending] = useActionState(station ? deleteProductionStation : deleteMenuStationRoute, {});
  return <form action={action}>
    <input type="hidden" name={station ? "stationId" : "routeId"} value={id} />
    <ConfirmSubmitButton className="danger-button compact" disabled={pending} dialogClassName={station ? "station-route-delete-dialog station-delete-dialog" : "station-route-delete-dialog"} icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg>} title={station ? "ลบจุดผลิต" : "ลบเส้นทาง"} titleText={station ? "ยืนยันลบจุดผลิต" : "ยืนยันลบเส้นทางเมนู"} message={station ? `ยืนยันลบจุดผลิต “${name}” ใช่หรือไม่?` : `ยืนยันลบเส้นทางเมนู “${name}” ใช่หรือไม่?`}>
      <StationActionIcon kind="delete" />{station ? <span>{pending ? "กำลังบันทึก…" : "ลบจุดผลิต"}</span> : <span className="sr-only">ลบเส้นทาง</span>}
    </ConfirmSubmitButton>
    {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
    {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
  </form>;
}

export function StationRouteManagement({ stations, menuItems, routes }: { stations: Station[]; menuItems: Menu[]; routes: Route[] }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [draft, setDraft] = useState<string[]>([]);
  const visible = routes.filter((route) => route.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())
    && (!selected.length || selected.includes(route.stationId)));
  return <>
    <div className="station-route-tools">
      <label><span className="sr-only">ค้นหาชื่อเมนู</span><StationActionIcon kind="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ค้นหาชื่อเมนู…" /></label>
      <MenuDialog title="ตัวกรอง" trigger={<>ตัวกรอง<StationActionIcon kind="chevron" /></>}>
        <fieldset className="audit-category-options station-filter-options"><legend className="sr-only">จุดผลิต</legend>
          <label className="station-filter-all"><StationActionIcon kind="chevron" /><input type="checkbox" checked={!draft.length} onChange={(event) => setDraft(event.target.checked ? [] : ["none"])} />ทั้งหมด</label>
          {stations.map((station) => <label key={station.id}><input type="checkbox" checked={!draft.length || draft.includes(station.id)} onChange={(event) => {
            const current = draft.length ? draft.filter((id) => id !== "none") : stations.map((item) => item.id);
            const next = event.target.checked ? [...current, station.id] : current.filter((id) => id !== station.id);
            setDraft(next.length ? next : ["none"]);
          }} />{station.name}</label>)}
        </fieldset>
        <div className="audit-filter-actions"><button className="secondary-button" type="button" onClick={() => { setDraft([]); setSelected([]); }}>ล้างค่า</button><button className="primary-button" type="button" onClick={(event) => { setSelected(draft); event.currentTarget.closest("dialog")?.close(); }}>ใช้ตัวกรอง</button></div>
      </MenuDialog>
    </div>
    <MenuStationRouteForm stations={stations} menuItems={menuItems} />
    <div className="station-route-table-wrap"><table className="station-route-table">
      <thead><tr><th>เมนู</th><th>ส่งไปที่</th><th><span className="sr-only">จัดการ</span></th></tr></thead>
      <tbody>{visible.map((route) => {
        const station = stations.find((item) => item.id === route.stationId);
        return <tr key={route.id}><td>{route.name} · {route.category}</td><td><span className={`station-kind ${station?.kind.toLowerCase()}`}>{station?.name}</span></td><td><div className="station-row-actions">
          <MenuDialog title="แก้ไขเส้นทางเมนู" trigger={<StationActionIcon kind="edit" />}><MenuStationRouteForm key={`${route.id}:${route.menuItemId}:${route.stationId}`} stations={stations} menuItems={menuItems} route={route} /></MenuDialog>
          <DeleteStationResource id={route.id} name={`${route.name} · ${route.category}`} />
        </div></td></tr>;
      })}{!visible.length ? <tr><td colSpan={3} className="empty-state">ไม่พบเส้นทางตามเงื่อนไข</td></tr> : null}</tbody>
    </table></div>
  </>;
}
