"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import "./kitchen-display.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setKitchenTracking, updateKitchenOrder } from "@/app/kitchen/actions";
import { groupKitchenOrders } from "@/lib/order-progress";
import type { ProductionArea } from "@/lib/production-access";
import type { ProductionStationBoard, ProductionTicket } from "@/lib/production-board";

export type KitchenTicket = ProductionTicket & { createdAt?: string };
export type KitchenStationBoard = ProductionStationBoard;

export function KitchenDisplayClient({
  branchId,
  trackingEnabled,
  branchName,
  stations,
  unroutedTickets,
  area,
  canManageTracking,
  canManageStations,
}: {
  branchId: string;
  trackingEnabled: boolean;
  branchName: string;
  stations: KitchenStationBoard[];
  unroutedTickets: KitchenTicket[];
  area: ProductionArea;
  canManageTracking: boolean;
  canManageStations: boolean;
}) {
  const router = useRouter();
  const servedDialog = useRef<HTMLDialogElement>(null);
  const [servedTicket, setServedTicket] = useState<{ orderId: string; orderNumber: number; tableName: string; stationId: string | null; area: ProductionArea } | null>(null);
  useEffect(() => {
    const modal = servedDialog.current;
    if (!modal || !servedTicket) return;
    const rootOverflow = document.documentElement.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    modal.showModal();
    return () => {
      modal.close();
      document.documentElement.style.overflow = rootOverflow;
      document.body.style.overflow = bodyOverflow;
    };
  }, [servedTicket]);
  const trackingDialog = useRef<HTMLDialogElement>(null);
  const [trackingDialogOpen, setTrackingDialogOpen] = useState(false);
  useEffect(() => {
    const modal = trackingDialog.current;
    if (!modal || !trackingDialogOpen) return;
    const rootOverflow = document.documentElement.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    modal.showModal();
    return () => {
      modal.close();
      document.documentElement.style.overflow = rootOverflow;
      document.body.style.overflow = bodyOverflow;
    };
  }, [trackingDialogOpen]);
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState("ทั้งหมด");
  const [tabHost, setTabHost] = useState<Element | null>(null);
  useEffect(() => {
    const topbar = document.querySelector(".topbar");
    if (!topbar) return;
    const host = document.createElement("div");
    host.className = "kitchen-topbar-tabs";
    topbar.insertBefore(host, topbar.querySelector(".topbar-context"));
    setTabHost(host);
    return () => host.remove();
  }, []);
  const [now, setNow] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});

  function run(action: () => Promise<{ error?: string; success?: string }>) {
    setFeedback({});
    startTransition(async () => {
      try { setFeedback(await action()); }
      catch { setFeedback({ error: "เชื่อมต่อไม่สำเร็จ กรุณาลองอีกครั้ง" }); }
      router.refresh();
    });
  }

  useEffect(() => {
    function refreshWhenVisible() {
      if (document.visibilityState === "visible") { setNow(Date.now()); router.refresh(); }
    }
    refreshWhenVisible();
    const interval = window.setInterval(refreshWhenVisible, 5_000);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", refreshWhenVisible); };
  }, [router]);

  const boards = [
    ...stations.filter((station) => tab === "ทั้งหมด" || station.kind === tab),
    ...(unroutedTickets.length && tab === "ทั้งหมด" ? [{ id: null, name: "ยังไม่กำหนดจุดผลิต", kind: area === "BAR" ? "บาร์" : "ครัว", tickets: unroutedTickets }] : []),
  ];
  const tickets = boards.flatMap((station) => groupKitchenOrders(station.tickets).map((ticket) => {
    const createdAt = station.tickets.find((line) => line.orderId === ticket.orderId)?.createdAt;
    const elapsed = createdAt && now !== null ? Math.max(0, Math.floor((now - Date.parse(createdAt)) / 60000)) : null;
    const waiting = ticket.lines.some((line) => line.status === "NEW");
    const ready = ticket.lines.every((line) => line.status === "READY" || line.status === "SERVED");
    return { ...ticket, stationId: station.id, stationName: station.name, area: (station.kind === "บาร์" ? "BAR" : "KITCHEN") as ProductionArea, elapsed, overdue: elapsed !== null && elapsed > 30, stage: waiting ? "waiting" : ready ? "ready" : "preparing" };
  })).sort((a, b) => Number(b.overdue) - Number(a.overdue) || (b.elapsed ?? 0) - (a.elapsed ?? 0) || a.orderNumber - b.orderNumber);
  const columns = [{ key: "waiting", label: "รอรับออเดอร์" }, { key: "preparing", label: "กำลังทำ" }, { key: "ready", label: "พร้อมเสิร์ฟ" }];

  return <main className="kitchen-page kitchen-reference">
    <dialog ref={servedDialog} className="kitchen-tracking-dialog" aria-labelledby="served-dialog-title" onCancel={() => setServedTicket(null)} onClose={() => setServedTicket(null)}>
      <header><h2 id="served-dialog-title">ยืนยันเสิร์ฟแล้ว</h2><button type="button" aria-label="ปิดหน้าต่าง" onClick={() => setServedTicket(null)}>×</button></header>
      <p>ยืนยันว่าเสิร์ฟอาหารออเดอร์ #{servedTicket?.orderNumber} โต๊ะ {servedTicket?.tableName} ครบทุกรายการแล้ว?</p>
      <footer><button className="secondary-button" type="button" onClick={() => setServedTicket(null)}>ยกเลิก</button><button className="primary-button" type="button" disabled={pending || !servedTicket} onClick={() => {
        if (!servedTicket) return;
        const ticket = servedTicket;
        setServedTicket(null);
        run(() => updateKitchenOrder({ branchId, orderId: ticket.orderId, stationId: ticket.stationId, area: ticket.area, status: "SERVED" }));
      }}>ยืนยันเสิร์ฟแล้ว</button></footer>
    </dialog>
    <dialog ref={trackingDialog} className="kitchen-tracking-dialog" aria-labelledby="tracking-dialog-title" onCancel={() => setTrackingDialogOpen(false)} onClose={() => setTrackingDialogOpen(false)}>
      <header><h2 id="tracking-dialog-title">{trackingEnabled ? "ปิด" : "เปิด"}การติดตามสถานะ</h2><button type="button" aria-label="ปิดหน้าต่าง" onClick={() => setTrackingDialogOpen(false)}>×</button></header>
      <p>{trackingEnabled ? "เมื่อปิดการติดตามสถานะ รายการจะแสดงจนกว่าจะปิดโต๊ะ" : "เมื่อเปิดการติดตามสถานะ สามารถรับออเดอร์ ทำเครื่องหมายพร้อมเสิร์ฟ และยืนยันเสิร์ฟแล้วได้"}</p>
      <footer><button className="secondary-button" type="button" onClick={() => setTrackingDialogOpen(false)}>ยกเลิก</button><button className="primary-button" type="button" disabled={pending} onClick={() => { setTrackingDialogOpen(false); run(() => setKitchenTracking({ branchId, enabled: !trackingEnabled })); }}>ยืนยัน{trackingEnabled ? "ปิด" : "เปิด"}การติดตาม</button></footer>
    </dialog>
    <header className="kitchen-header">
      {tabHost ? createPortal(<nav className="kitchen-tabs" aria-label="จุดผลิต">{["ทั้งหมด", ...new Set(stations.map((station) => station.kind))].map((kind) => <button key={kind} type="button" aria-pressed={tab === kind} className={tab === kind ? "active" : ""} onClick={() => setTab(kind)}>{kind === "บาร์" ? "บาร์น้ำ" : kind}</button>)}</nav>, tabHost) : null}
      <span className="sr-only">{branchName}</span>
      {canManageStations ? <Link className="secondary-button" href="/settings/stations"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22v-8.3a4 4 0 00-1.172-2.872L3 3" /><path d="m15 9 6-6M16 3h5v5M8 3H3v5" /></svg>ตั้งค่าจุดผลิต</Link> : null}
      {area === "KITCHEN" && canManageTracking ? <button className="secondary-button kitchen-tracking-button" role="switch" aria-checked={trackingEnabled} disabled={pending} type="button" onClick={() => setTrackingDialogOpen(true)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{trackingEnabled ? <><path d="M19.08 19.08A10 10 0 114.92 4.92" /><path d="m2 2 20 20" /><path d="M8.35 2.69A10 10 0 0121.3 15.65" /></> : <circle cx="12" cy="12" r="10" />}</svg><span className="kitchen-tracking-label-full">{trackingEnabled ? "ปิดการติดตามสถานะ" : "เปิดการติดตามสถานะ"}</span><span className="kitchen-tracking-label-mobile">{trackingEnabled ? "ปิดติดตาม" : "เปิดติดตาม"}</span></button> : null}
    </header>
    {feedback.error ? <p className="form-error" role="alert">{feedback.error}</p> : null}
    <section className="kitchen-status-board">{columns.map((column) => {
      const visible = tickets.filter((ticket) => ticket.stage === column.key);
      return <section className={`kitchen-status-column ${column.key}`} key={column.key} aria-label={column.label}>
        <header className="kitchen-column-heading"><h2>{column.label}</h2><span>{visible.length}</span></header>
        <div className="kitchen-ticket-list">{visible.map((ticket) => <article className={`kitchen-ticket ${ticket.stage}${ticket.overdue && ticket.stage === "preparing" ? " overdue" : ""}`} key={`${ticket.stationId ?? "unrouted"}-${ticket.orderId}`}>
          <header className="ticket-top"><strong>โต๊ะ {ticket.tableName}</strong><div className="ticket-meta"><span>#{ticket.orderNumber}</span><time>◷ {ticket.elapsed === null ? ticket.createdAtLabel : `${ticket.elapsed} นาที`}</time></div></header>
          <ul className="kitchen-order-lines">{ticket.lines.map((line) => <li className={line.status === "READY" || line.status === "SERVED" ? "line-ready" : ""} key={line.id}><label>{ticket.stage !== "waiting" && trackingEnabled ? <input type="checkbox" checked={line.status === "READY" || line.status === "SERVED"} disabled={pending || line.status === "SERVED"} aria-label={`${line.name} พร้อมเสิร์ฟ`} onChange={(event) => run(() => updateKitchenOrder({ branchId, orderId: ticket.orderId, stationId: ticket.stationId, area: ticket.area, itemId: line.id, status: event.target.checked ? "READY" : "ACKNOWLEDGED" }))} /> : null}<span><strong>{line.quantity}×</strong> {line.name}</span></label>{line.note ? <p>{line.note}</p> : null}</li>)}</ul>
          {trackingEnabled ? <footer><button disabled={pending || (ticket.stage === "preparing" && !ticket.lines.every((line) => line.status === "READY" || line.status === "SERVED"))} type="button" onClick={() => {
            if (ticket.stage === "ready") { setServedTicket(ticket); return; }
            run(() => updateKitchenOrder({ branchId, orderId: ticket.orderId, stationId: ticket.stationId, area: ticket.area, status: ticket.stage === "waiting" ? "ACKNOWLEDGED" : ticket.stage === "preparing" ? "READY" : "SERVED" }));
          }}>{ticket.stage === "waiting" ? "รับออเดอร์" : ticket.stage === "preparing" ? "พร้อมเสิร์ฟ" : "เสิร์ฟแล้ว"}</button></footer> : null}
        </article>)}</div>
        {!visible.length ? <p className="empty-state">ไม่มีรายการ{column.label}</p> : null}
      </section>;
    })}</section>
  </main>;
}
