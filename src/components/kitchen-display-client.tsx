"use client";

import { useEffect, useState, useTransition } from "react";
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
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});
  const columns = [{ key: "waiting", label: "รอรับออเดอร์" }, { key: "preparing", label: "กำลังทำ" }, { key: "ready", label: "พร้อมเสิร์ฟ" }];
  const overdueMinutes = 30;
  const [tab, setTab] = useState("ทั้งหมด");
  const [now, setNow] = useState<number | null>(null);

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
      setNow(Date.now());
      if (document.visibilityState === "visible") router.refresh();
    }
    refreshWhenVisible();
    const interval = window.setInterval(refreshWhenVisible, 5_000);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", refreshWhenVisible); };
  }, [router]);
  const boards = [
    ...stations.filter((station) => tab === "ทั้งหมด" || station.kind === tab),
    ...(tab === "ทั้งหมด" && unroutedTickets.length ? [{ id: null, name: "ยังไม่กำหนดจุดผลิต", kind: "", tickets: unroutedTickets }] : []),
  ];
  const tickets = boards.flatMap((station) => groupKitchenOrders(station.tickets).map((ticket) => {
    const createdAt = station.tickets.find((line) => line.orderId === ticket.orderId)?.createdAt;
    const elapsed = createdAt && now !== null ? Math.max(0, Math.floor((now - Date.parse(createdAt)) / 60_000)) : null;
    const waiting = ticket.lines.some((line) => line.status === "NEW");
    const ready = ticket.lines.every((line) => line.status === "READY");
    return {
      ...ticket,
      area: (station.kind === "บาร์" ? "BAR" : "KITCHEN") as ProductionArea,
      stationId: station.id,
      stationName: station.name,
      elapsed,
      overdue: elapsed !== null && elapsed > overdueMinutes,
      stage: waiting ? "waiting" : ready ? "ready" : "preparing",
    };
  })).sort((a, b) => Number(b.overdue) - Number(a.overdue) || (b.elapsed ?? 0) - (a.elapsed ?? 0));

  return <main className="kitchen-page kitchen-workspace kitchen-reference">
    <header className="kitchen-header">
      <div><h1>ครัวและบาร์</h1><p>{branchName} · อัปเดตทุก 5 วินาที</p></div>
      <nav className="kitchen-tabs" aria-label="จุดผลิต">
        {["ทั้งหมด", ...new Set(stations.map((station) => station.kind))].map((kind) =>
          <button key={kind} type="button" aria-pressed={tab === kind} className={tab === kind ? "active" : ""} onClick={() => setTab(kind)}>{kind === "บาร์" ? "บาร์น้ำ" : kind}</button>)}
      </nav>
      {canManageStations ? <Link className="secondary-button" href="/settings/stations">ตั้งค่าจุดผลิต</Link> : null}
    </header>
    {canManageTracking ? <details className="kitchen-options"><summary>การติดตามสถานะอาหาร</summary>
      <section className="kitchen-tracking-settings">
        <div><strong>ติดตามสถานะอาหารให้ลูกค้า</strong><p>{trackingEnabled ? "เปิดอยู่ · รับออเดอร์ เตรียมอาหาร แล้วกดยืนยันเมื่อเสิร์ฟแล้ว" : "ปิดอยู่ · แสดงรายการจนกว่าจะปิดโต๊ะ"}</p></div>
        <button aria-checked={trackingEnabled} role="switch" className="secondary-button" disabled={pending} onClick={() => run(() => setKitchenTracking({ branchId, enabled: !trackingEnabled }))} type="button">{trackingEnabled ? "ปิดการติดตามสถานะ" : "เปิดการติดตามสถานะ"}</button>
      </section>
    </details> : null}
    {feedback.error ? <p className="form-error" role="alert">{feedback.error}</p> : null}
    {feedback.success ? <p className="form-success" role="status">{feedback.success}</p> : null}
    <section className="kitchen-status-board">
      {columns.map((column) => {
        const visible = tickets.filter((ticket) => ticket.stage === column.key);
        return <section className={`kitchen-status-column ${column.key}`} key={column.key} aria-label={column.label}>
          <header className="kitchen-column-heading"><h2>{column.label}</h2><span>{visible.length}</span></header>
          <div className="kitchen-ticket-list">{visible.map((ticket) => <article className={`kitchen-ticket ${ticket.stage}${ticket.overdue && ticket.stage === "preparing" ? " overdue" : ""}`} key={`${ticket.stationId ?? "unrouted"}-${ticket.orderId}`}>
            <header className="ticket-top"><div><strong>โต๊ะ {ticket.tableName}</strong><small>{ticket.stationName}</small></div><div className="ticket-meta"><span>#{ticket.orderNumber}</span><time>{ticket.elapsed === null ? ticket.createdAtLabel : `${ticket.elapsed} นาที`}</time>{ticket.overdue && ticket.stage === "preparing" ? <b>รอนานเกินกำหนด</b> : null}</div></header>
            <ul className="kitchen-order-lines">{ticket.lines.map((line) => <li key={line.id} className={line.status === "READY" ? "line-ready" : ""}>
              <label>{ticket.stage !== "waiting" && trackingEnabled ? <input type="checkbox" checked={line.status === "READY"} disabled={pending} aria-label={`${line.name} พร้อมเสิร์ฟ`} onChange={(event) => run(() => updateKitchenOrder({ branchId, orderId: ticket.orderId, stationId: ticket.stationId, itemId: line.id, area: ticket.area, status: event.target.checked ? "READY" : "ACKNOWLEDGED" }))} /> : null}
                <span><strong>{line.quantity}×</strong> {line.name}</span>
              </label>{line.note ? <p>{line.note}</p> : null}
            </li>)}</ul>
            {trackingEnabled ? <footer><button disabled={pending} type="button" onClick={() => {
              if (ticket.stage === "ready" && !window.confirm(`ยืนยันว่าเสิร์ฟออเดอร์ #${ticket.orderNumber} โต๊ะ ${ticket.tableName} แล้ว?`)) return;
              run(() => updateKitchenOrder({ branchId, orderId: ticket.orderId, stationId: ticket.stationId, area: ticket.area, status: ticket.stage === "waiting" ? "ACKNOWLEDGED" : ticket.stage === "ready" ? "SERVED" : "READY" }));
            }}>{pending ? "กำลังบันทึก…" : ticket.stage === "waiting" ? "รับออเดอร์" : ticket.stage === "ready" ? "เสิร์ฟแล้ว" : "พร้อมเสิร์ฟ"}</button></footer> : null}
          </article>)}</div>
          {!visible.length ? <p className="empty-state">ไม่มีรายการ</p> : null}
        </section>;
      })}
    </section>
    {!stations.length ? <section className="empty-request-state"><h2>ยังไม่มีจุดผลิต</h2><p>เพิ่มครัวหรือบาร์ แล้วกำหนดเส้นทางเมนูเพื่อให้รายการแสดงที่นี่</p></section> : null}
  </main>;
}
