"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { issueTaxInvoice } from "@/app/settings/commerce/actions";

import {
  applyCounterDiscount,
  cancelCounterTable,
  applyCounterPromoCode,
  cancelCounterOrderItem,
  createSplitCounterBill,
  mergeCounterTable,
  moveCounterTable,
  receiveCounterPayment,
  requestCounterBill,
  linkCounterMember,
  redeemCounterMemberPoints,
  voidCounterBill,
  type CounterActionResult,
} from "@/app/pos/actions";
import type { CounterPaymentOption, CounterTable } from "@/components/counter-pos-live-client";

type Feedback = { message: string; tone: "success" | "error" };
type TableOperation = "split" | "cancel" | "move" | "merge" | "cancel-table";

function CounterOperationDialog({ children, onClose, title, className = "" }: { children: ReactNode; onClose: () => void; title: string; className?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog aria-labelledby={titleId} className={`pos-operation-dialog ${className}`} onCancel={(event) => { event.preventDefault(); onClose(); }} ref={dialogRef}>
      <header className="pos-operation-dialog-header">
        <h3 id={titleId}>{title}</h3>
        <button aria-label="ปิดหน้าต่าง" autoFocus className="pos-operation-dialog-close" onClick={onClose} type="button">×</button>
      </header>
      {children}
    </dialog>
  );
}

function money(satang: number) {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
  }).format(satang / 100);
}

function createIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function paymentMethodLabel(method: CounterPaymentOption) {
  switch (method.code) {
    case "CARD": return "บัตรเครดิต/เดบิต";
    case "QR_PAYMENT":
    case "BANK_TRANSFER": return "โอนเงิน";
    default: return method.name;
  }
}

function paymentMethodOptions(methods: CounterPaymentOption[]) {
  let hasTransferOption = false;
  return methods.filter((method) => {
    if (method.code !== "QR_PAYMENT" && method.code !== "BANK_TRANSFER") return true;
    if (hasTransferOption) return false;
    hasTransferOption = true;
    return true;
  });
}

function paymentMethodHint(method: CounterPaymentOption | undefined) {
  switch (method?.code) {
    case "QR_PAYMENT":
    case "BANK_TRANSFER": return "ใช้รับเงินที่ลูกค้าโอนผ่าน QR หรือเข้าบัญชีร้าน";
    default: return null;
  }
}

export function CounterBillingControls({
  branchId,
  table,
  tables,
  paymentMethods,
  hasOpenCashShift,
  canReceivePayments,
  canSplitBills,
  canDiscountBills,
  canCancelOrders,
  canVoidBills,
  canManageTables,
  canConfigurePayments,
}: {
  branchId: string;
  table: CounterTable;
  tables: CounterTable[];
  paymentMethods: CounterPaymentOption[];
  hasOpenCashShift: boolean;
  canReceivePayments: boolean;
  canSplitBills: boolean;
  canDiscountBills: boolean;
  canCancelOrders: boolean;
  canVoidBills: boolean;
  canManageTables: boolean;
  canConfigurePayments: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [splitQuantities, setSplitQuantities] = useState<Record<string, number>>({});
  const [moveTarget, setMoveTarget] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");
  const [activeOperation, setActiveOperation] = useState<TableOperation | null>(null);

  const availableLines = useMemo(
    () => table.orderLines
      .map((line) => ({ ...line, availableQuantity: Math.max(0, line.quantity - line.billedQuantity) }))
      .filter((line) => line.availableQuantity > 0),
    [table.orderLines],
  );
  const isEmptyOpenTable = table.hasOpenSession && table.orderLines.length === 0;
  const cancelableLines = table.orderLines.filter((line) => line.billedQuantity === 0);
  const vacantTargets = tables.filter((candidate) => candidate.id !== table.id && !candidate.hasOpenSession);
  const activeTargets = tables.filter((candidate) => candidate.id !== table.id && candidate.hasOpenSession);

  function run(action: () => Promise<CounterActionResult>, onSuccess?: () => void, refreshOnError = false) {
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.error) {
          setFeedback({ message: result.error, tone: "error" });
          if (refreshOnError) router.refresh();
          return;
        }
        setFeedback({ message: result.success ?? "บันทึกรายการแล้ว", tone: "success" });
        onSuccess?.();
        router.refresh();
      } catch {
        setFeedback({ message: "ทำรายการไม่สำเร็จ กรุณาลองอีกครั้ง", tone: "error" });
      }
    });
  }

  function submitSplitBill() {
    const selections = availableLines
      .map((line) => ({ orderItemId: line.id, quantity: splitQuantities[line.id] ?? 0 }))
      .filter((line) => line.quantity > 0);
    if (!selections.length) {
      setFeedback({ message: "เลือกอย่างน้อย 1 รายการสำหรับบิลแยก", tone: "error" });
      return;
    }
    run(
      () => createSplitCounterBill({ branchId, tableId: table.id, selections }),
      () => { setSplitQuantities({}); setActiveOperation(null); },
    );
  }

  return (
    <section className="billing-controls" aria-label="จัดการบิลและโต๊ะ">
      <div className="counter-item-actions">
        {table.status !== "ขอเช็กบิล" || table.bills.length === 0 ? <Link className="secondary-button" href={`/pos/${branchId}/add-items/${table.id}`}><span aria-hidden="true">+</span> เพิ่มรายการ</Link> : <span className="pos-check-note">รอชำระเงิน</span>}
        {(canCancelOrders && cancelableLines.length > 0) || isEmptyOpenTable ? <button className="danger-button" disabled={isPending || !canCancelOrders || cancelableLines.length === 0} onClick={() => { setFeedback(null); setActiveOperation("cancel"); }} type="button"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" /></svg>ยกเลิกรายการ</button> : null}
      </div>
      <div className="billing-footer-summary"><span>ยอดรวม ({table.orderLines.reduce((sum, item) => sum + item.quantity, 0)} รายการ)</span><strong>{money(table.totalSatang)}</strong></div>
      <div className={`billing-section-heading${availableLines.length || isEmptyOpenTable ? " has-unbilled-items" : ""}`}>
        <div>
          <p className="eyebrow">บิลและการชำระเงิน</p>
<h3>บิลและการชำระเงิน</h3>
          {(canSplitBills && availableLines.length > 0) || isEmptyOpenTable ? <button className="secondary-button compact billing-footer-split" type="button" disabled={isPending || !canSplitBills || availableLines.length === 0} onClick={() => { setFeedback(null); setActiveOperation("split"); }}>แยกบิลตามรายการ</button> : null}
        </div>
        {availableLines.length || isEmptyOpenTable ? (
          <button
            className="primary-button compact"
            disabled={isPending || availableLines.length === 0}
            onClick={() => run(() => requestCounterBill({ branchId, tableId: table.id }))}
            type="button"
          >
            ออกบิลทั้งหมด
          </button>
        ) : null}
      </div>

      {feedback && !activeOperation ? <p className={`billing-feedback ${feedback.tone}`} role="status">{feedback.message}</p> : null}

      {(canSplitBills && availableLines.length > 0) || (canCancelOrders && cancelableLines.length > 0) || canManageTables || (canCancelOrders && Boolean(table.sessionId)) ? (
        <div className="pos-operation-buttons">
          {canSplitBills && availableLines.length && !["รออาหาร", "เสิร์ฟแล้ว", "เสิร์ฟครบแล้ว"].includes(table.status) ? <button className="secondary-button billing-operation-split" disabled={isPending} onClick={() => { setFeedback(null); setActiveOperation("split"); }} type="button">แยกบิลตามรายการ</button> : null}
          
          {canManageTables ? <button className="secondary-button" disabled={isPending || vacantTargets.length === 0} title={vacantTargets.length === 0 ? "ไม่มีโต๊ะว่างสำหรับย้าย" : undefined} onClick={() => { setFeedback(null); setActiveOperation("move"); }} type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4" /></svg>ย้ายโต๊ะ</button> : null}
          {canManageTables && activeTargets.length ? <button className="secondary-button" disabled={isPending} onClick={() => { setFeedback(null); setActiveOperation("merge"); }} type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="12" height="12" rx="2" /><rect x="9" y="9" width="12" height="12" rx="2" /></svg>รวมโต๊ะ</button> : null}
          {canCancelOrders && table.sessionId ? <button className="danger-button cancel-table-trigger" type="button" disabled={isPending} onClick={() => { setFeedback(null); setActiveOperation("cancel-table"); }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></svg>ยกเลิกโต๊ะ</button> : null}
        </div>
      ) : null}

      
      {activeOperation === "cancel-table" ? <CounterOperationDialog className="counter-cancel-table-dialog" title="ยืนยันยกเลิกโต๊ะ" onClose={() => setActiveOperation(null)}>
        <p>ยืนยันยกเลิกโต๊ะ “{table.name}” ใช่หรือไม่? รายการอาหารจะถูกยกเลิกและคืนสต็อก</p>
        {feedback ? <p className={`billing-feedback ${feedback.tone}`} role="status">{feedback.message}</p> : null}
        <div className="table-operation-row"><button className="secondary-button" type="button" disabled={isPending} onClick={() => setActiveOperation(null)}>ยกเลิก</button><button className="danger-button" type="button" disabled={isPending} onClick={() => run(() => cancelCounterTable({ branchId, tableId: table.id, sessionId: table.sessionId! }), () => setActiveOperation(null))}>{isPending ? "กำลังยกเลิก…" : "ยืนยัน"}</button></div>
      </CounterOperationDialog> : null}
      {activeOperation === "split" ? (
        <CounterOperationDialog onClose={() => setActiveOperation(null)} title="แยกบิลตามรายการ">
          <p className="pos-operation-dialog-description">เลือกจำนวนของแต่ละเมนูที่ต้องการแยกไปสร้างเป็นบิลใหม่</p>
          {feedback ? <p className={`billing-feedback ${feedback.tone}`} role="status">{feedback.message}</p> : null}
          <div className="split-bill-form">
            {availableLines.map((line) => {
              const selected = splitQuantities[line.id] ?? 0;
              return (
                <div className="split-line" key={line.id}>
                  <div>
                    <strong>{line.name}</strong>
                    <small>เหลือ {line.availableQuantity} · {money(line.priceSatang)} / รายการ</small>
                  </div>
                  <div className="quantity-control">
                    <button
                      aria-label={`ลดจำนวน ${line.name}`}
                      disabled={isPending || selected === 0}
                      onClick={() => setSplitQuantities((current) => ({ ...current, [line.id]: Math.max(0, selected - 1) }))}
                      type="button"
                    >−</button>
                    <span>{selected}</span>
                    <button
                      aria-label={`เพิ่มจำนวน ${line.name}`}
                      disabled={isPending || selected >= line.availableQuantity}
                      onClick={() => setSplitQuantities((current) => ({ ...current, [line.id]: Math.min(line.availableQuantity, selected + 1) }))}
                      type="button"
                    >+</button>
                  </div>
                </div>
              );
            })}
            <button className="secondary-button" disabled={isPending} onClick={submitSplitBill} type="button">
              {isPending ? "กำลังสร้าง…" : "สร้างบิลจากรายการที่เลือก"}
            </button>
          </div>
        </CounterOperationDialog>
      ) : null}

      {activeOperation === "cancel" ? (
        <CounterOperationDialog className="counter-cancel-items-dialog" onClose={() => setActiveOperation(null)} title="ยกเลิกรายการอาหาร">
          <p className="pos-operation-dialog-description">เลือกรายการที่ยังไม่ออกบิล แล้วระบุเหตุผลก่อนยกเลิก</p>
          {feedback ? <p className={`billing-feedback ${feedback.tone}`} role="status">{feedback.message}</p> : null}
          <div className="cancel-item-list">
            {cancelableLines.map((line) => <CancelItemControl branchId={branchId} disabled={isPending} itemId={line.id} itemName={line.name} key={line.id} onSuccess={() => setActiveOperation(null)} run={run} tableId={table.id} />)}
          </div>
        </CounterOperationDialog>
      ) : null}

      {activeOperation === "move" ? (
        <CounterOperationDialog className="counter-move-table-dialog" onClose={() => setActiveOperation(null)} title="ย้ายโต๊ะ">
          <p className="pos-operation-dialog-description">ย้ายทั้งรอบโต๊ะ รวมรายการอาหารและคำขอจากลูกค้า ไปยังโต๊ะว่าง</p>
          {feedback ? <p className={`billing-feedback ${feedback.tone}`} role="status">{feedback.message}</p> : null}
          <div className="table-operation-row">
            <fieldset className="counter-move-table-picker"><legend>เลือกโต๊ะปลายทาง</legend><div className="counter-move-table-options">{vacantTargets.map((target) => <button className={moveTarget === target.id ? "selected" : ""} aria-pressed={moveTarget === target.id} disabled={isPending} key={target.id} onClick={() => setMoveTarget(target.id)} type="button">{target.name}</button>)}</div></fieldset>
            <button className="primary-button" disabled={isPending || !moveTarget} onClick={() => run(() => moveCounterTable({ branchId, tableId: table.id, targetTableId: moveTarget }), () => { setMoveTarget(""); setActiveOperation(null); })} type="button">{isPending ? "กำลังย้าย…" : "ยืนยันย้ายโต๊ะ"}</button>
          </div>
        </CounterOperationDialog>
      ) : null}

      {activeOperation === "merge" ? (
        <CounterOperationDialog onClose={() => setActiveOperation(null)} title="รวมโต๊ะ">
          <p className="pos-operation-dialog-description">ย้ายบิล ออเดอร์ และคำขอทั้งหมดจากโต๊ะนี้ไปรวมกับโต๊ะที่เปิดอยู่</p>
          {feedback ? <p className={`billing-feedback ${feedback.tone}`} role="status">{feedback.message}</p> : null}
          <div className="table-operation-row">
            <label><span>เลือกโต๊ะหลักที่เปิดอยู่</span><select onChange={(event) => setMergeTarget(event.target.value)} value={mergeTarget}><option value="">เลือกโต๊ะหลัก</option>{activeTargets.map((target) => <option key={target.id} value={target.id}>{target.name}</option>)}</select></label>
            <button className="danger-button" disabled={isPending || !mergeTarget} onClick={() => run(() => mergeCounterTable({ branchId, tableId: table.id, targetTableId: mergeTarget }), () => { setMergeTarget(""); setActiveOperation(null); })} type="button">{isPending ? "กำลังรวม…" : "ยืนยันรวมโต๊ะ"}</button>
          </div>
        </CounterOperationDialog>
      ) : null}

      {table.bills.length ? (
        <div className="counter-bill-list">
          {table.bills.map((bill) => (
            <BillCard
              bill={bill}
              branchId={branchId}
              canReceivePayments={canReceivePayments}
              canDiscountBills={canDiscountBills}
              canVoidBills={canVoidBills}
              canConfigurePayments={canConfigurePayments}
              hasOpenCashShift={hasOpenCashShift}
              isPending={isPending}
              key={`${bill.id}:${bill.totalSatang}:${bill.paidSatang}`}
              paymentMethods={paymentMethods}
              run={run}
            />
          ))}
        </div>
      ) : <p className="billing-empty">ยังไม่มีบิล กดออกบิลทั้งหมดหรือเลือกแยกบิล</p>}

    </section>
  );
}

function BillCard({
  bill,
  branchId,
  canReceivePayments,
  canDiscountBills,
  canVoidBills,
  canConfigurePayments,
  paymentMethods,
  hasOpenCashShift,
  isPending,
  run,
}: {
  bill: CounterTable["bills"][number];
  branchId: string;
  canReceivePayments: boolean;
  canDiscountBills: boolean;
  canVoidBills: boolean;
  canConfigurePayments: boolean;
  paymentMethods: CounterPaymentOption[];
  hasOpenCashShift: boolean;
  isPending: boolean;
  run: (action: () => Promise<CounterActionResult>, onSuccess?: () => void, refreshOnError?: boolean) => void;
}) {
  const [discountKind, setDiscountKind] = useState<"FIXED" | "PERCENT">("FIXED");
  const [discountValue, setDiscountValue] = useState("");
  const [discountReason, setDiscountReason] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [memberPhone, setMemberPhone] = useState("");
  const [memberName, setMemberName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(() => paymentMethods.find((method) => hasOpenCashShift || !method.isCash)?.code ?? paymentMethods[0]?.code ?? "");
  const [paymentAmount, setPaymentAmount] = useState(() => (Math.max(0, bill.totalSatang - bill.paidSatang) / 100).toFixed(2));
  const [paymentKey, setPaymentKey] = useState(createIdempotencyKey);
  const [voidReason, setVoidReason] = useState("");
  const [voidDialogOpen, setVoidDialogOpen] = useState(false);
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [extrasFeedback, setExtrasFeedback] = useState<CounterActionResult>({});

  function runExtra(action: () => Promise<CounterActionResult>, onSuccess?: () => void) {
    setExtrasFeedback({});
    run(async () => {
      try { const result = await action(); setExtrasFeedback(result); return result; }
      catch { const result = { error: "เชื่อมต่อไม่สำเร็จ กรุณาลองอีกครั้ง" }; setExtrasFeedback(result); return result; }
    }, onSuccess);
  }
  const remaining = Math.max(0, bill.totalSatang - bill.paidSatang);
  const paymentAmountSatang = Math.round(Number(paymentAmount) * 100);
  const selectedPaymentMethod = paymentMethods.find((method) => method.code === paymentMethod);
  const paymentOptions = paymentMethodOptions(paymentMethods);
  const selectedPaymentHint = paymentMethodHint(selectedPaymentMethod);
  const statusText: Record<string, string> = { OPEN: "รอชำระ", PARTIALLY_PAID: "ชำระบางส่วน", PAID: "ชำระแล้ว", REFUNDED: "คืนเงินแล้ว" };

  function submitDiscount() {
    const numericValue = Number(discountValue);
    if (!Number.isFinite(numericValue) || numericValue <= 0) return;
    const value = Math.round(numericValue * 100);
    runExtra(
      () => applyCounterDiscount({ branchId, billId: bill.id, kind: discountKind, value, reason: discountReason }),
      () => {
        setDiscountValue("");
        setDiscountReason("");
      },
    );
  }

  function submitPayment() {
    const amountSatang = selectedPaymentMethod?.isCash ? Math.min(paymentAmountSatang, remaining) : paymentAmountSatang;
    if (!Number.isInteger(amountSatang) || amountSatang < 1 || !paymentMethod) return;
    run(
      () => receiveCounterPayment({ branchId, billId: bill.id, method: paymentMethod, amountSatang, idempotencyKey: paymentKey }),
      () => {
        setPaymentKey(createIdempotencyKey());
        setPaymentAmount((Math.max(0, remaining - amountSatang) / 100).toFixed(2));
      },
      true,
    );
  }

  return (
    <article className="counter-bill-card counter-checkout-card">
      <header className="counter-bill-header">
        <div>
          <span className={`sale-status ${bill.status.toLowerCase()}`}>{statusText[bill.status] ?? bill.status}</span>
          <h4>บิล #{bill.billNumber}</h4>
        </div>
        <strong>{money(bill.totalSatang)}</strong>
      </header>
      <div className="counter-bill-lines">
        {bill.lines.map((line) => <p key={line.id}><span>{line.quantity}× {line.name}</span><b>{money(line.subtotalSatang)}</b></p>)}
      </div>
      <div className="counter-bill-summary">
        <span>ก่อนส่วนลด <b>{money(bill.subtotalSatang)}</b></span>
        <span>ส่วนลด <b>−{money(bill.discountSatang)}</b></span>
        <span>รับแล้ว <b>{money(bill.paidSatang)}</b></span>
        <span className="remaining">คงเหลือ <b>{money(remaining)}</b></span>
      </div>
      {bill.discounts.length ? <div className="bill-discount-history">{bill.discounts.map((discount) => <small key={discount.id}>ส่วนลด {money(discount.amountSatang)} · {discount.reason}</small>)}</div> : null}

      {bill.member ? <div className="bill-member-info"><strong>สมาชิก · {bill.member.name}</strong><span>{bill.member.phone} · {bill.member.points} แต้ม</span></div> : null}
      {canDiscountBills && remaining > 0 ? <>
        <button className="bill-extras-trigger" type="button" onClick={() => { setExtrasFeedback({}); setExtrasOpen(true); }}>+ เพิ่มส่วนลด / รหัสสมาชิก</button>
        {extrasOpen ? <CounterOperationDialog title="รหัสสมาชิก / โปรโมชั่น / ส่วนลด" onClose={() => setExtrasOpen(false)}>
          <div className="counter-extras-dialog">
            {extrasFeedback.error ? <p className="form-error" role="alert">{extrasFeedback.error}</p> : null}
            {extrasFeedback.success ? <p className="form-success" role="status">{extrasFeedback.success}</p> : null}
            <section><h4>สมาชิก</h4>
        {!bill.member ? <div className="bill-action-form"><label><span>เบอร์สมาชิก</span><input autoComplete="tel" inputMode="numeric" type="tel" maxLength={10} pattern="0[0-9]{9}" onChange={(event) => setMemberPhone(event.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="กรอกเบอร์สมาชิก…" value={memberPhone} /></label><label><span>ชื่อสมาชิก</span><input maxLength={100} onChange={(event) => setMemberName(event.target.value)} placeholder="กรอกชื่อสมาชิก…" value={memberName} /></label><button className="secondary-button" disabled={isPending || memberName.trim().length < 2 || !/^0\d{9}$/.test(memberPhone)} onClick={() => runExtra(() => linkCounterMember({ branchId, billId: bill.id, phone: memberPhone, name: memberName }), () => { setMemberPhone(""); setMemberName(""); })} type="button">สมัคร/ผูกสมาชิก</button></div> : <button className="secondary-button" disabled={isPending} onClick={() => runExtra(() => redeemCounterMemberPoints({ branchId, billId: bill.id }))} type="button">แลกแต้มเป็นส่วนลด</button>}
            </section>
            <section><h4>รหัสโปรโมชั่น</h4><div className="bill-action-form"><input aria-label="รหัสโปรโมชั่น" maxLength={24} onChange={(event) => setPromoCode(event.target.value.toUpperCase())} placeholder="เช่น PROMOTION01" value={promoCode} /><button className="secondary-button" disabled={isPending || promoCode.trim().length < 3} onClick={() => runExtra(() => applyCounterPromoCode({ branchId, billId: bill.id, code: promoCode }), () => setPromoCode(""))} type="button">ใช้รหัสโปรโมชั่น</button></div></section>
            <section><h4>ส่วนลด</h4>
          <div className="bill-action-form">
            
            <label><span>ประเภท</span><select onChange={(event) => setDiscountKind(event.target.value as "FIXED" | "PERCENT")} value={discountKind}><option value="FIXED">จำนวนเงิน (บาท)</option><option value="PERCENT">เปอร์เซ็นต์ (%)</option></select></label>
            <label><span>{discountKind === "FIXED" ? "จำนวนเงิน" : "เปอร์เซ็นต์"}</span><input max={discountKind === "PERCENT" ? 100 : undefined} min="0.01" onChange={(event) => setDiscountValue(event.target.value)} step="0.01" type="number" value={discountValue} /></label>
            <label><span>เหตุผล</span><input maxLength={200} minLength={3} onChange={(event) => setDiscountReason(event.target.value)} placeholder="เช่น โปรโมชั่นสมาชิก" value={discountReason} /></label>
            <button className="secondary-button" disabled={isPending || !discountValue || discountReason.trim().length < 3} onClick={submitDiscount} type="button">ใช้ส่วนลด</button>
          </div>

            </section>
          </div>
        </CounterOperationDialog> : null}
      </> : null}
      {bill.taxInvoices.map((invoice) => <p className="tax-invoice-link" key={invoice.id}><Link href={`/tax-invoices/${invoice.id}`}>เปิดใบกำกับภาษี {invoice.invoiceNumber}</Link></p>)}
      {canConfigurePayments && bill.status === "PAID" && bill.taxInvoices.length === 0 ? <TaxInvoiceIssueForm branchId={branchId} billId={bill.id} /> : null}

      {(canDiscountBills || canReceivePayments) && remaining > 0 ? (
        <div className="bill-control-grid">
          {canReceivePayments ? <div className="bill-action-form payment-form">
            <label className="payment-select-label"><span>ช่องทางการชำระเงิน</span><select onChange={(event) => setPaymentMethod(event.target.value)} value={paymentMethod}>{paymentOptions.map((method) => <option key={method.code} value={method.code}>{paymentMethodLabel(method)}</option>)}</select></label>
            <h4 className="counter-payment-heading">ช่องทางชำระเงิน</h4><div className="counter-payment-options" aria-label="ช่องทางการชำระเงิน">{paymentOptions.map((method) => <button className={paymentMethod === method.code ? "active" : ""} type="button" key={method.code} disabled={isPending} aria-pressed={paymentMethod === method.code} onClick={() => setPaymentMethod(method.code)}>
              <span aria-hidden="true">{method.isCash ? "฿" : method.code === "CARD" ? "▤" : "▦"}</span>{paymentMethodLabel(method)}
            </button>)}</div>
            {selectedPaymentHint ? <small className="payment-method-hint">{selectedPaymentHint}</small> : null}
            <label><span>{selectedPaymentMethod?.isCash ? "รับเงินมา (บาท)" : "รับชำระ (บาท)"}</span><input max={selectedPaymentMethod?.isCash ? undefined : (remaining / 100).toFixed(2)} min="0.01" onChange={(event) => setPaymentAmount(event.target.value)} step="0.01" type="number" value={paymentAmount} /></label>
            {selectedPaymentMethod?.isCash ? <><div className="counter-cash-presets">{[remaining, 50000, 100000].map((amount, index) => <button type="button" key={index} disabled={isPending} onClick={() => setPaymentAmount((amount / 100).toFixed(2))}>{index === 0 ? "พอดี" : money(amount)}</button>)}</div><div className="counter-cash-change"><span>เงินทอน</span><strong>{money(Number.isFinite(paymentAmountSatang) ? Math.max(0, paymentAmountSatang - remaining) : 0)}</strong></div></> : null}
            {selectedPaymentMethod?.isCash && !hasOpenCashShift ? <small className="cash-shift-warning">ต้องเปิดกะเงินสดก่อนรับช่องทางนี้</small> : null}
            <div className="counter-checkout-total"><span>ยอดรวม ({bill.lines.reduce((sum, line) => sum + line.quantity, 0)} รายการ)</span><strong>{money(remaining)}</strong></div><button className="primary-button counter-checkout-submit" disabled={isPending || remaining < 1 || !Number.isInteger(paymentAmountSatang) || paymentAmountSatang < 1 || (!selectedPaymentMethod?.isCash && paymentAmountSatang > remaining) || !paymentMethod || (Boolean(selectedPaymentMethod?.isCash) && !hasOpenCashShift)} onClick={submitPayment} type="button">รับชำระเงิน</button>
          </div> : null}
        </div>
      ) : null}

      {canVoidBills && bill.paidSatang === 0 ? (
        <>
        <button className="danger-button counter-void-button" disabled={isPending} type="button" onClick={() => setVoidDialogOpen(true)}>ยกเลิกบิล</button>
        {voidDialogOpen ? <CounterOperationDialog className="counter-void-reason-dialog" title="ยกเลิกบิล" onClose={() => setVoidDialogOpen(false)}>
          <label className="counter-void-reason-field"><span>เหตุผล</span><input maxLength={200} minLength={3} onChange={(event) => setVoidReason(event.target.value)} placeholder="ระบุเหตุผล หรือเลือกด้านล่าง" value={voidReason} /></label>
          <div className="counter-void-reason-options">{["ลูกค้าเปลี่ยนใจ", "ทำอาหารผิด", "วัตถุดิบหมด"].map((reason) => <button type="button" key={reason} aria-pressed={voidReason === reason} onClick={() => setVoidReason(reason)}>{reason}</button>)}</div>
          <div className="counter-void-reason-actions"><button className="secondary-button" type="button" disabled={isPending} onClick={() => setVoidDialogOpen(false)}>กลับ</button><button className="danger-button" disabled={isPending || voidReason.trim().length < 3} onClick={() => run(() => voidCounterBill({ branchId, billId: bill.id, reason: voidReason }))} type="button">{isPending ? "กำลังยกเลิก…" : "ยกเลิก"}</button></div>
        </CounterOperationDialog> : null}
        </>
      ) : null}
    </article>
  );
}

function TaxInvoiceIssueForm({ branchId, billId }: { branchId: string; billId: string }) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [taxId, setTaxId] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  return <details className="bill-action-form tax-invoice-form"><summary>ออกใบกำกับภาษีเต็มรูป</summary>
    <label><span>ชื่อผู้ซื้อ</span><input maxLength={200} onChange={(event) => setName(event.target.value)} value={name} /></label>
    <label><span>ที่อยู่ผู้ซื้อ</span><textarea maxLength={500} onChange={(event) => setAddress(event.target.value)} rows={2} value={address} /></label>
    <label><span>เลขผู้เสียภาษีผู้ซื้อ (ไม่บังคับ)</span><input inputMode="numeric" maxLength={13} onChange={(event) => setTaxId(event.target.value)} value={taxId} /></label>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
    <button className="secondary-button" disabled={pending} type="button" onClick={() => startTransition(async () => { const data = new FormData(); data.set("branchId", branchId); data.set("billId", billId); data.set("buyerName", name); data.set("buyerAddress", address); data.set("buyerTaxId", taxId); const result = await issueTaxInvoice({}, data); if (result.error) setError(result.error); else window.location.reload(); })}>{pending ? "กำลังออกเอกสาร…" : "สร้างเอกสาร"}</button>
  </details>;
}

function CancelItemControl({ branchId, tableId, itemId, itemName, disabled, onSuccess, run }: { branchId: string; tableId: string; itemId: string; itemName: string; disabled: boolean; onSuccess: () => void; run: (action: () => Promise<CounterActionResult>, onSuccess?: () => void) => void }) {
  const [reason, setReason] = useState("");
  return <div className="cancel-item-row"><label><span>ยกเลิก {itemName}</span><input maxLength={200} minLength={3} onChange={(event) => setReason(event.target.value)} placeholder="เหตุผล" value={reason} /></label><div className="cancel-reason-options">{["ลูกค้าเปลี่ยนใจ", "ทำอาหารผิด", "วัตถุดิบหมด"].map((value) => <button className="secondary-button" type="button" disabled={disabled} key={value} onClick={() => setReason(value)}>{value}</button>)}</div><button className="danger-button" disabled={disabled || reason.trim().length < 3} onClick={() => run(() => cancelCounterOrderItem({ branchId, tableId, orderItemId: itemId, reason }), () => { setReason(""); onSuccess(); })} type="button">ยกเลิกรายการ</button></div>;
}
