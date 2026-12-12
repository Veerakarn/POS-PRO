"use client";

import { useActionState, useId, useRef, useState } from "react";

import { refundSalePayment, type RefundState } from "@/app/sales/actions";

const initial: RefundState = {};
type Payment = { id: string; method: string; amountSatang: number; status: string; refundableSatang: number };
export type SaleBill = { id: string; billNumber: number; status: string; tableName: string; subtotalSatang: number; discountSatang: number; taxSatang: number; totalSatang: number; refundedSatang: number; createdAt: string; lines: Array<{ id: string; name: string; quantity: number; subtotalSatang: number }>; discounts: Array<{ id: string; amountSatang: number; reason: string }>; payments: Payment[] };
function money(value: number) { return new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(value / 100); }
function time(value: string) { return new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(new Date(value)); }

function RefundForm({ branchId, payment }: { branchId: string; payment: Payment }) {
  const [state, action, pending] = useActionState(refundSalePayment, initial);
  const [key] = useState(() => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);
  return <form action={action} className="refund-form"><input name="branchId" type="hidden" value={branchId} /><input name="paymentId" type="hidden" value={payment.id} /><input name="idempotencyKey" type="hidden" value={key} /><label><span>ยอดคืนเงิน (บาท)</span><input defaultValue={(payment.refundableSatang / 100).toFixed(2)} max={(payment.refundableSatang / 100).toFixed(2)} min="0.01" name="amount" required step="0.01" type="number" /></label><label><span>เหตุผล</span><input maxLength={200} minLength={3} name="reason" placeholder="เช่น ลูกค้าได้รับรายการไม่ครบ" required /></label>{state.error ? <p className="form-error">{state.error}</p> : null}{state.success ? <p className="form-success">{state.success}</p> : null}<button className="danger-button" disabled={pending} type="submit">{pending ? "กำลังคืน…" : "ยืนยันการคืนเงิน"}</button></form>;
}

const statusText: Record<string,string> = { OPEN: "รอชำระ", PARTIALLY_PAID: "ชำระบางส่วน", PAID: "ชำระแล้ว", VOIDED: "ยกเลิกบิล", REFUNDED: "คืนเงินแล้ว" };

export function SalesManagement({ bills, branchId, canRefund }: { bills: SaleBill[]; branchId: string; canRefund: boolean }) {
<<<<<<< HEAD
  return <div className="sales-list">{bills.length ? bills.map((bill) => <article className="sale-card" key={bill.id}><header><div><span className={`sale-status ${bill.status.toLowerCase()}`}>{statusText[bill.status] ?? bill.status}</span><h2>บิล #{bill.billNumber} · {bill.tableName}</h2><small>{time(bill.createdAt)}</small></div><strong>{money(bill.totalSatang)}</strong></header><details><summary>ดูรายละเอียด {bill.lines.length} รายการ</summary><div className="sale-lines">{bill.lines.map((line) => <div key={line.id}><span>{line.quantity}× {line.name}</span><strong>{money(line.subtotalSatang)}</strong></div>)}</div><div className="sale-totals"><span>ก่อนส่วนลด <b>{money(bill.subtotalSatang)}</b></span><span>ส่วนลด <b>−{money(bill.discountSatang)}</b></span><span>คืนแล้ว <b>−{money(bill.refundedSatang)}</b></span><span>ยอดสุทธิ <b>{money(bill.totalSatang)}</b></span></div>{bill.discounts.length ? <div className="discount-history">{bill.discounts.map((discount) => <p key={discount.id}>ส่วนลด {money(discount.amountSatang)} · {discount.reason}</p>)}</div> : null}</details><div className="sale-payments">{bill.payments.map((payment) => <article key={payment.id}><div><strong>{payment.method}</strong><span>{money(payment.amountSatang)} · {payment.status === "REFUNDED" ? "คืนครบแล้ว" : "รับชำระสำเร็จ"}</span></div>{canRefund && payment.refundableSatang > 0 ? <details><summary>คืนเงิน</summary><RefundForm branchId={branchId} key={`${payment.id}:${payment.refundableSatang}`} payment={payment} /></details> : null}</article>)}</div></article>) : <p className="empty-state">ยังไม่มีบิลในสาขานี้</p>}</div>;
=======
  const [selectedId, setSelectedId] = useState(bills[0]?.id);
  const selected = bills.find(bill => bill.id === selectedId) ?? bills[0];
  return <div className="sales-reference-layout"><div className="sales-list">{bills.length ? bills.map(bill => <button type="button" className={`sale-select${selected?.id === bill.id ? " selected" : ""}`} key={bill.id} aria-pressed={selected?.id === bill.id} onClick={() => setSelectedId(bill.id)}><span className={`sale-status ${bill.status.toLowerCase()}`}>{statusText[bill.status] ?? "ไม่ทราบสถานะ"}</span><div><h2>บิล#{bill.billNumber} · {bill.tableName}</h2><strong>{money(bill.totalSatang)}</strong></div><small>{time(bill.createdAt)}</small></button>) : <p className="empty-state">ไม่พบบิลตามเงื่อนไข</p>}</div>{selected ? <aside className="sale-detail"><h2>บิล#{selected.billNumber} · โต๊ะ {selected.tableName}</h2><p className="sale-detail-time">{time(selected.createdAt)}</p><span className={`sale-status ${selected.status.toLowerCase()}`}>{selected.status === "PAID" ? "✓ " : ""}{statusText[selected.status] ?? "ไม่ทราบสถานะ"}</span><div className="sale-lines">{selected.lines.map(line => <div key={line.id}><span>{line.quantity}× {line.name}</span><strong>{money(line.subtotalSatang)}</strong></div>)}</div><div className="sale-detail-totals"><p><span>ยอดรวม</span><span>{money(selected.subtotalSatang)}</span></p><p><span>ส่วนลด</span><span>{money(selected.discountSatang)}</span></p><p><span>คืนเงินแล้ว</span><span>{money(selected.refundedSatang)}</span></p><p><strong>ยอดสุทธิหลังคืนเงิน</strong><strong>{money(selected.totalSatang - selected.refundedSatang)}</strong></p></div><div className="sale-payments"><h3>ช่องทางการชำระเงิน</h3>{selected.payments.map(payment => <article key={payment.id}><div><strong>{paymentMethodLabel(payment.method)}</strong><small>{money(payment.amountSatang)} · {payment.status === "REFUNDED" ? "คืนเงินครบแล้ว" : "รับชำระสำเร็จ"}</small></div>{canRefund && payment.refundableSatang > 0 ? <RefundDialog branchId={branchId} billNumber={selected.billNumber} tableName={selected.tableName} payment={payment} /> : null}</article>)}</div></aside> : null}</div>;
>>>>>>> 0108adecf2abaaca5fb127e32c891914769d3c26
}

function paymentMethodLabel(method: string) {
  const labels: Record<string, string> = {
    CASH: "เงินสด", CARD: "บัตรเครดิตและเดบิต", QR_PAYMENT: "สแกนคิวอาร์โค้ด / พร้อมเพย์",
    BANK_TRANSFER: "โอนเงินผ่านธนาคาร", OTHER: "ช่องทางอื่น",
  };
  return labels[method] ?? method;
}

function RefundDialog({ branchId, billNumber, tableName, payment }: {
  branchId: string; billNumber: number; tableName: string; payment: Payment;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <>
    <button className="danger-button" type="button" onClick={() => dialog.current?.showModal()}>คืนเงิน</button>
    <dialog className="report-settings-dialog sale-refund-dialog" ref={dialog} aria-labelledby={titleId}>
      <header className="report-settings-heading"><h2 id={titleId}>รายละเอียดการคืนเงิน บิล#{billNumber} · {tableName}</h2>
        <button className="report-settings-close" type="button" aria-label="ปิดรายละเอียดการคืนเงิน" onClick={() => dialog.current?.close()}>×</button>
      </header>
      <RefundForm branchId={branchId} payment={payment} key={`${payment.id}:${payment.refundableSatang}`} />
    </dialog>
  </>;
}