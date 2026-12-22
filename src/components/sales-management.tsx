"use client";
import { SuccessNotice } from "@/components/success-notice";

import { useActionState, useState, useEffect, useRef, useId, type ReactNode } from "react";

import { refundSalePayment, type RefundState } from "@/app/sales/actions";

import { PaymentIcon } from "@/components/shift-management";
const initial: RefundState = {};
type Payment = { id: string; method: string; amountSatang: number; status: string; refundableSatang: number };
export type SaleBill = { id: string; billNumber: number; status: string; tableName: string; subtotalSatang: number; discountSatang: number; taxSatang: number; totalSatang: number; refundedSatang: number; createdAt: string; lines: Array<{ id: string; name: string; quantity: number; subtotalSatang: number }>; discounts: Array<{ id: string; amountSatang: number; reason: string }>; payments: Payment[] };
function money(value: number) { return new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(value / 100); }
function time(value: string) { return new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(new Date(value)); }

function RefundForm({ branchId, payment }: { branchId: string; payment: Payment }) {
  const [state, action, pending] = useActionState(refundSalePayment, initial);
  const [key] = useState(() => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);
  return <form action={action} className="refund-form"><input name="branchId" type="hidden" value={branchId} /><input name="paymentId" type="hidden" value={payment.id} /><input name="idempotencyKey" type="hidden" value={key} /><label><span>ยอดคืนเงิน (บาท)</span><input defaultValue={(payment.refundableSatang / 100).toFixed(2)} max={(payment.refundableSatang / 100).toFixed(2)} min="0.01" name="amount" required step="0.01" type="number" /></label><label><span>เหตุผล</span><input maxLength={200} minLength={3} name="reason" placeholder="เช่น ลูกค้าได้รับรายการไม่ครบ" required /></label>{state.error ? <p className="form-error">{state.error}</p> : null}{state.success ? <SuccessNotice message={state.success} event={state} /> : null}<button className="danger-button" disabled={pending} type="submit">{pending ? "กำลังคืน…" : "ยืนยันการคืนเงิน"}</button></form>;
}
const statusText: Record<string,string> = { OPEN: "รอชำระ", PARTIALLY_PAID: "ชำระบางส่วน", PAID: "ชำระแล้ว", VOIDED: "ยกเลิกบิล", REFUNDED: "คืนเงินแล้ว" };

function paymentLabel(method: string) {
  return ({ CASH: "เงินสด", CARD: "บัตรเครดิต / เดบิต", QR_PAYMENT: "สแกนจ่าย / พร้อมเพย์", BANK_TRANSFER: "โอนเงินผ่านธนาคาร", OTHER: "อื่น ๆ" } as Record<string, string>)[method] ?? method;
}
function RefundDialog({ branchId, payment, bill }: { branchId: string; payment: Payment; bill: SaleBill }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) { dialog.current?.close(); return; }
    const rootOverflow = document.documentElement.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => {
      dialog.current?.close();
      document.documentElement.style.overflow = rootOverflow;
      document.body.style.overflow = bodyOverflow;
    };
  }, [open]);
  return <><button className="danger-button sale-refund-trigger" type="button" onClick={() => setOpen(true)}>คืนเงิน</button><dialog ref={dialog} className="sale-refund-dialog" aria-labelledby={titleId} onCancel={() => setOpen(false)}><header><h2 id={titleId}>รายละเอียดการคืนเงิน บิล#{bill.billNumber} · {bill.tableName}</h2><button type="button" aria-label="ปิดหน้าต่าง" onClick={() => setOpen(false)}>×</button></header><RefundForm key={`${payment.id}:${payment.refundableSatang}`} branchId={branchId} payment={payment} /></dialog></>;
}

export function SalesManagement({ bills, branchId, canRefund, listHeader }: { bills: SaleBill[]; branchId: string; canRefund: boolean; listHeader?: ReactNode }) {
  const [selectedId, setSelectedId] = useState(bills[0]?.id);
  const selected = bills.find(bill => bill.id === selectedId) ?? bills[0];
  function exportBills() {
    const rows = [["เลขบิล", "โต๊ะ", "สถานะ", "วันเวลา", "ยอดรวม", "คืนเงิน", "ยอดสุทธิ"], ...bills.map(bill => [bill.billNumber, bill.tableName, statusText[bill.status] ?? bill.status, time(bill.createdAt), (bill.totalSatang / 100).toFixed(2), (bill.refundedSatang / 100).toFixed(2), ((bill.totalSatang - bill.refundedSatang) / 100).toFixed(2)])];
    const csv = "\uFEFF" + rows.map(row => row.map(value => { const text = String(value); return '"' + (/^[=+@-]/.test(text) ? "'" : "") + text.replaceAll('"', '""') + '"'; }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a"); link.href = url; link.download = "รายการขาย.csv"; link.click(); URL.revokeObjectURL(url);
  }
  return <div className="sales-reference-layout"><section className="sales-history-column"><div className="sales-list-heading"><h2>ประวัติรายการขาย</h2><div className="sales-history-actions">{listHeader}<button className="primary-button" type="button" disabled={!bills.length} aria-label="ส่งออก" title="ส่งออก" onClick={exportBills}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3" /><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><path d="m7 10 5 5 5-5" /></svg><b className="sales-history-action-label">ส่งออก</b></button></div></div><div className="sales-list">{bills.length ? bills.map(bill => <button type="button" className={`sale-select${selected?.id === bill.id ? " selected" : ""}`} aria-pressed={selected?.id === bill.id} key={bill.id} onClick={() => setSelectedId(bill.id)}><span className={`sale-status ${bill.status.toLowerCase()}`}>{statusText[bill.status] ?? bill.status}</span><div><h2>บิล#{bill.billNumber} · {bill.tableName}</h2><strong>{money(bill.totalSatang)}</strong></div><small>{time(bill.createdAt)}</small></button>) : <p className="empty-state">ไม่พบรายการขายตามเงื่อนไข</p>}</div></section>
    {selected ? <aside className="sale-detail"><h2>บิล#{selected.billNumber} · โต๊ะ {selected.tableName}</h2><p className="sale-detail-time">{time(selected.createdAt)}</p><span className={`sale-status sale-detail-status ${selected.status.toLowerCase()}`}><span className="sale-status-symbol" aria-hidden="true">{selected.status === "VOIDED" ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 22H6a2 2 0 01-2-2V4a2 2 0 012-2h8a2.4 2.4 0 011.706.706l3.588 3.588A2.4 2.4 0 0120 8v5" /><path d="M14 2v5a1 1 0 001 1h5" /><path d="m15 17 5 5" /><path d="m20 17-5 5" /></svg> : selected.status === "OPEN" ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 16H8" /><path d="M14 8H8" /><path d="M16 12H8" /><path d="M4 3a1 1 0 011-1 1.3 1.3 0 01.7.2l.933.6a1.3 1.3 0 001.4 0l.934-.6a1.3 1.3 0 011.4 0l.933.6a1.3 1.3 0 001.4 0l.933-.6a1.3 1.3 0 011.4 0l.934.6a1.3 1.3 0 001.4 0l.933-.6A1.3 1.3 0 0119 2a1 1 0 011 1v18a1 1 0 01-1 1 1.3 1.3 0 01-.7-.2l-.933-.6a1.3 1.3 0 00-1.4 0l-.934.6a1.3 1.3 0 01-1.4 0l-.933-.6a1.3 1.3 0 00-1.4 0l-.933.6a1.3 1.3 0 01-1.4 0l-.934-.6a1.3 1.3 0 00-1.4 0l-.933.6a1.3 1.3 0 01-.7.2 1 1 0 01-1-1z" /></svg> : selected.status === "PAID" ? "✓" : selected.status === "REFUNDED" ? "↶" : "○"}</span>{statusText[selected.status] ?? selected.status}</span><div className="sale-lines">{selected.lines.map(line => <div key={line.id}><span>{line.quantity}× {line.name}</span><strong>{money(line.subtotalSatang)}</strong></div>)}</div><div className="sale-detail-totals"><p><span>ยอดรวม</span><span>{money(selected.subtotalSatang)}</span></p><p><span>ส่วนลด</span><span>{money(selected.discountSatang)}</span></p>{selected.taxSatang > 0 ? <p><span>ภาษี</span><span>{money(selected.taxSatang)}</span></p> : null}{selected.refundedSatang > 0 ? <p><span>คืนเงินแล้ว</span><span>{money(selected.refundedSatang)}</span></p> : null}<p><strong>ยอดสุทธิหลังคืนเงิน</strong><strong>{money(selected.totalSatang - selected.refundedSatang)}</strong></p></div>{selected.discounts.length ? <div className="discount-history">{selected.discounts.map(discount => <p key={discount.id}>{discount.reason} · {money(discount.amountSatang)}</p>)}</div> : null}{selected.payments.length ? <div className="sale-payments"><h3>ช่องทางการชำระเงิน</h3>{selected.payments.map(payment => <article key={payment.id}><div><strong className="sale-payment-label"><PaymentIcon code={payment.method} />{paymentLabel(payment.method)}</strong><small>{money(payment.amountSatang)} · {payment.status === "REFUNDED" ? "คืนเงินครบแล้ว" : "รับชำระสำเร็จ"}</small></div></article>)}</div> : <p className="sale-unpaid-note">ยังไม่มีรายการรับชำระเงิน</p>}{canRefund && selected.payments.some(payment => payment.refundableSatang > 0) ? <div className="sale-refund-actions">{selected.payments.filter(payment => payment.refundableSatang > 0).map(payment => <RefundDialog key={payment.id} branchId={branchId} payment={payment} bill={selected} />)}</div> : null}</aside> : null}
  </div>;
}
