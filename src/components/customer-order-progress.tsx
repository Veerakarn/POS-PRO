"use client";

import { useEffect, useState } from "react";
import { getQrOrderStatus, type QrStatusInput, type QrStatusResult } from "@/app/q/status-actions";
import { formatBaht } from "@/lib/demo-data";
import { orderItemStatusLabels } from "@/lib/order-progress";

export function CustomerOrderProgress({ context, refreshKey }: { context: QrStatusInput; refreshKey: string }) {
  const { branchSlug, branchCode, tableCode, qrSecret, sessionNonce } = context;
  const [progress, setProgress] = useState<QrStatusResult | null>(null);
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      if (document.visibilityState === "visible") {
        try {
          const result = await getQrOrderStatus({ branchSlug, branchCode, tableCode, qrSecret, sessionNonce });
          if (!stopped) setProgress(result);
        } catch {
          if (!stopped) setProgress({ enabled: false, orders: [], error: "โหลดสถานะอาหารไม่ได้ กำลังลองเชื่อมต่อใหม่" });
        }
      }
      if (!stopped) timer = setTimeout(poll, 10_000);
    }
    void poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [branchSlug, branchCode, tableCode, qrSecret, sessionNonce, refreshKey]);

  if (progress?.error) return <p className="ordering-feedback" role="status">{progress.error}</p>;
  if (!progress) return <p>กำลังโหลดประวัติ…</p>;
  if (!progress.enabled) return <p>ร้านยังไม่เปิดแสดงสถานะอาหาร</p>;
  if (!progress.orders.length) return <p>ยังไม่มีประวัติการสั่งอาหาร</p>;
  return <section className="customer-order-progress" aria-label="สถานะอาหารของโต๊ะ">
    <p>อัปเดตอัตโนมัติทุก 10 วินาที · แสดงรายการล่าสุดไม่เกิน 100 ออเดอร์</p>
    <div className="customer-order-list">{progress.orders.map((order) => <article key={order.id}>
      <h3>ออเดอร์ #{order.orderNumber}{order.createdAt ? <time>{new Date(order.createdAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น.</time> : null}</h3>
      <ul>{order.items.map((item) => <li key={item.id}><span>{item.quantity}× {item.name}</span><span>{item.priceSatang === undefined ? "" : formatBaht(item.priceSatang * item.quantity)}</span><strong className={`food-progress-${item.status.toLowerCase()}`}>{orderItemStatusLabels[item.status] ?? "ส่งรายการแล้ว"}</strong></li>)}</ul>
    </article>)}</div><p>รวมออเดอร์ทั้งหมด {progress.orders.length} ครั้ง ({progress.orders.reduce((sum, order) => sum + order.items.reduce((count, item) => count + item.quantity, 0), 0)} รายการ)</p>
  </section>;
}
