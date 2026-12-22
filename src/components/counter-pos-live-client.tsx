"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

import {
  getCounterTableQr,
  openCounterTable,
  reprintCounterTableQr,
} from "@/app/pos/actions";
import { CounterBillingControls } from "@/components/counter-billing-controls";
import { PosIcon } from "@/components/pos-icon";
import { PrinterIcon } from "@/components/printer-icon";

export type CounterTableStatus = "ว่าง" | "กำลังสั่ง" | "มีลูกค้า" | "กำลังสั่งอาหาร" | "รออาหาร" | "เสิร์ฟแล้ว" | "เสิร์ฟครบแล้ว" | "ขอเช็กบิล";

export type CounterTable = {
  id: string;
  code: string;
  name: string;
  capacity: number;
  status: CounterTableStatus;
  sessionId: string | null;
  totalSatang: number;
  updatedAtLabel: string | null;
  hasOpenSession: boolean;
  orderLines: Array<{
    id: string;
    name: string;
    quantity: number;
    priceSatang: number;
    status: string;
    billedQuantity: number;
  }>;
  bills: CounterBill[];
};

export type CounterBill = {
  id: string;
  billNumber: number;
  status: string;
  subtotalSatang: number;
  discountSatang: number;
  taxSatang: number;
  totalSatang: number;
  paidSatang: number;
  lines: Array<{ id: string; orderItemId: string; quantity: number; name: string; subtotalSatang: number }>;
  discounts: Array<{ id: string; billLineId: string | null; amountSatang: number; reason: string }>;
  member: { id: string; name: string; phone: string; points: number } | null;
  taxInvoices: Array<{ id: string; invoiceNumber: string }>;
};

export type CounterPaymentOption = { code: string; name: string; isCash: boolean };

type Feedback = { message: string; tone: "success" | "error" };
type CounterActionResult = { error?: string; success?: string; warning?: string; qrDataUrl?: string; printQueued?: number; sessionId?: string };

const statusClass: Record<CounterTableStatus, string> = {
  ว่าง: "available",
  กำลังสั่ง: "ordering",
  รออาหาร: "waiting",
  ขอเช็กบิล: "check-requested",
  มีลูกค้า: "occupied",
  กำลังสั่งอาหาร: "ordering",
  เสิร์ฟแล้ว: "partly-served",
  เสิร์ฟครบแล้ว: "served",
};

const orderItemStatus: Record<string, string> = {
  NEW: "เข้าคิวแล้ว",
  ACKNOWLEDGED: "ครัวรับแล้ว",
  PREPARING: "กำลังทำ",
  READY: "พร้อมเสิร์ฟ",
  SERVED: "เสิร์ฟแล้ว",
  CANCELLED: "ยกเลิก",
};

function formatBaht(satang: number) {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(satang / 100);
}

export function CounterPosLiveClient({
  branchId,
  branchName,
  tables,
  initialTableId,
  pendingServiceRequests,
  paymentMethods,
  hasOpenCashShift,
  canReceivePayments,
  canSplitBills,
  canDiscountBills,
  canCancelOrders,
  canVoidBills,
  canManageTables,
  canConfigurePayments,
  canManageServiceRequests,
}: {
  branchId: string;
  branchName: string;
  organizationName: string;
  tables: CounterTable[];
  initialTableId?: string;
  pendingServiceRequests: number;
  paymentMethods: CounterPaymentOption[];
  hasOpenCashShift: boolean;
  canReceivePayments: boolean;
  canSplitBills: boolean;
  canDiscountBills: boolean;
  canCancelOrders: boolean;
  canVoidBills: boolean;
  canManageTables: boolean;
  canConfigurePayments: boolean;
  canManageServiceRequests: boolean;
}) {
  const router = useRouter();
  const [selectedTableId, setSelectedTableId] = useState(() => tables.find((table) => table.id === initialTableId)?.id ?? tables.find((table) => table.hasOpenSession)?.id ?? tables[0]?.id ?? "");
  const [filter, setFilter] = useState<CounterTableStatus | "ทั้งหมด" | "จองโต๊ะ" | "เก็บโต๊ะ">("ทั้งหมด");
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [tableView, setTableView] = useState<"tables" | "detail">(initialTableId ? "detail" : "tables");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [sessionQr, setSessionQr] = useState<{ sessionId: string; tableId: string; tableName: string; image: string; printQueued?: number; warning?: string } | null>(null);
  const [qrBySession, setQrBySession] = useState<Record<string, { image?: string; error?: string }>>({});
  const [qrPrintFeedback, setQrPrintFeedback] = useState<{ sessionId: string; message: string; tone: "success" | "error" } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isQrPending, startQrTransition] = useTransition();
  const [isQrPrinting, startQrPrintTransition] = useTransition();

  const selectedTable = tables.find((table) => table.id === selectedTableId) ?? tables[0];
  const visibleTables = useMemo(
    () => tables.filter((table) => (filter === "ทั้งหมด" || table.status === filter) && `${table.name} ${table.code}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())),
    [filter, tables, search],
  );
  const availableCount = tables.filter((table) => table.status === "ว่าง").length;
  const checkCount = tables.filter((table) => table.status === "ขอเช็กบิล").length;
  const selectedSessionId = selectedTable?.sessionId ?? null;
  const selectedTableForQr = selectedTable?.id ?? null;
  const selectedQr = selectedSessionId ? qrBySession[selectedSessionId] : null;
  const selectedQrImage = selectedQr?.image;

  const loadQr = useCallback((tableId: string, sessionId: string) => {
    startQrTransition(async () => {
      try {
        const result = await getCounterTableQr({ branchId, tableId, sessionId });
        setQrBySession((current) => ({
          ...current,
          [sessionId]: result.qrDataUrl ? { image: result.qrDataUrl } : { error: result.error ?? "แสดง QR ไม่สำเร็จ" },
        }));
      } catch {
        setQrBySession((current) => ({ ...current, [sessionId]: { error: "โหลด QR ไม่สำเร็จ กรุณาลองอีกครั้ง" } }));
      }
    });
  }, [branchId]);

  useEffect(() => {
    if (selectedTableForQr && selectedSessionId) loadQr(selectedTableForQr, selectedSessionId);
  }, [loadQr, selectedTableForQr, selectedSessionId]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible" && !document.querySelector('[role="dialog"], dialog[open]')) router.refresh();
    };
    const refreshTimer = window.setInterval(refreshWhenVisible, 5_000);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [router]);

  if (!selectedTable) {
    return (
      <main className="pos-page">
        <section className="empty-request-state">
          <span>+</span>
          <h2>ยังไม่มีโต๊ะในสาขานี้</h2>
          <p>เพิ่มโต๊ะจากเมนู “โต๊ะและ QR” ก่อนใช้งานเคาน์เตอร์</p>
        </section>
      </main>
    );
  }

  function selectTable(tableId: string) {
    setSelectedTableId(tableId);
    setTableView("detail");
    setFeedback(null);
    setQrPrintFeedback(null);
  }

  function run(action: () => Promise<CounterActionResult>, onSuccess?: (result: CounterActionResult) => void) {
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.error) {
          setFeedback({ message: result.error, tone: "error" });
          return;
        }
        setFeedback({ message: result.warning ?? result.success ?? "บันทึกรายการแล้ว", tone: result.warning ? "error" : "success" });
        onSuccess?.(result);
        router.refresh();
      } catch {
        setFeedback({ message: "บันทึกรายการไม่สำเร็จ กรุณาลองอีกครั้ง", tone: "error" });
      }
    });
  }

  function openTable(table: CounterTable) {
    run(() => openCounterTable({ branchId, tableId: table.id }), (result) => {
      if (result.qrDataUrl && result.sessionId) showQr(result.sessionId, table.id, table.name, result.qrDataUrl, result.printQueued ?? 0, result.warning);
    });
  }

  function showQr(sessionId: string, tableId: string, tableName: string, image: string, printQueued?: number, warning?: string) {
    setQrPrintFeedback(null);
    setSessionQr({ sessionId, tableId, tableName, image, printQueued, warning });
  }

  function printQr(tableId: string, sessionId: string) {
    setQrPrintFeedback(null);
    startQrPrintTransition(async () => {
      try {
        const result = await reprintCounterTableQr({ branchId, tableId, sessionId });
        setQrPrintFeedback({ sessionId, message: result.error ?? result.success ?? "ส่งงานพิมพ์แล้ว", tone: result.error ? "error" : "success" });
      } catch {
        setQrPrintFeedback({ sessionId, message: "ส่งพิมพ์ QR ไม่สำเร็จ กรุณาลองอีกครั้ง", tone: "error" });
      }
    });
  }

  return (
    <main className="pos-page pos-workspace counter-reference">
      {sessionQr ? (
        <div className="session-qr-overlay" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSessionQr(null);
        }}>
          <section aria-labelledby="session-qr-title" aria-modal="true" className="session-qr-dialog" role="dialog">
            <button aria-label="ปิด QR" autoFocus className="session-qr-close" onClick={() => setSessionQr(null)} type="button">×</button>
            <p className="eyebrow">QR ประจำโต๊ะ</p>
            <h2 id="session-qr-title">{sessionQr.tableName}</h2>
            <Image alt={`QR รอบปัจจุบันของ ${sessionQr.tableName}`} height={260} src={sessionQr.image} unoptimized width={260} />
            <p>QR นี้ใช้ได้เฉพาะรอบที่เปิดอยู่ เมื่อปิดโต๊ะแล้ว QR นี้จะใช้ไม่ได้</p>
            {sessionQr.warning ? <p className="form-error">{sessionQr.warning}</p> : null}
            {sessionQr.printQueued === undefined ? null : sessionQr.printQueued ? (
              <p className="form-success">ส่งงานพิมพ์แล้ว {sessionQr.printQueued} เครื่อง · กรุณารับ QR จากเครื่องพิมพ์</p>
            ) : !sessionQr.warning ? (
              <p className="configuration-notice">ยังไม่ได้ตั้งเส้นทางพิมพ์ QR · <a href="/settings/printers">ตั้งค่าเครื่องพิมพ์</a></p>
            ) : null}
            {qrPrintFeedback?.sessionId === sessionQr.sessionId ? (
              <p className={qrPrintFeedback.tone === "error" ? "form-error" : "form-success"} role="status">{qrPrintFeedback.message}</p>
            ) : null}
            <div className="session-qr-dialog-actions">
              <button className="primary-button" disabled={isQrPrinting} onClick={() => printQr(sessionQr.tableId, sessionQr.sessionId)} type="button">
                <PrinterIcon />{isQrPrinting ? "กำลังส่งพิมพ์…" : "พิมพ์ QR"}
              </button>
              <button className="secondary-button" onClick={() => setSessionQr(null)} type="button">ปิด</button>
            </div>
          </section>
        </div>
      ) : null}
      <header className="pos-header">
        <div>
          <p className="eyebrow">COUNTER POS <span> / {branchName}</span></p>
          <h1>เคาน์เตอร์<span className="pos-live-indicator"><i /> อัปเดตสด</span></h1>
          <p className="pos-header-description">จัดการโต๊ะ รับออเดอร์ และชำระเงิน</p>
        </div>
        <div className="pos-actions">
          {canManageServiceRequests ? <Link className="secondary-button pos-service-link" href="/requests" aria-label={`คำขอจากโต๊ะ ${pendingServiceRequests} รายการ`} title="คำขอจากโต๊ะ"><PosIcon name="receipt" /><b className="counter-action-text">คำขอจากโต๊ะ</b> <span>{pendingServiceRequests}</span></Link> : null}
          <button
            className="primary-button compact counter-open-table-action"
            aria-label="เปิดโต๊ะ"
            title="เปิดโต๊ะ"
            disabled={isPending || !tables.some((table) => table.status === "ว่าง")}
            onClick={() => {
              const nextTable = tables.find((table) => table.status === "ว่าง");
              if (nextTable) {
                selectTable(nextTable.id);
                openTable(nextTable);
              }
            }}
            type="button"
          >
            <svg className="counter-open-table-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg><span className="counter-action-text">เปิดโต๊ะ</span>
          </button>
        </div>
      </header>

      <div className="pos-overview" aria-label="ภาพรวมโต๊ะ">
        {[
          { label: "โต๊ะทั้งหมด", count: tables.length, icon: "tables" as const },
          { label: "โต๊ะว่าง", count: availableCount, icon: "tables" as const },
          { label: "รอเช็กบิล", count: checkCount, icon: "receipt" as const },
          { label: "มีลูกค้า", count: tables.filter((table) => table.status === "มีลูกค้า").length, icon: "guests" as const },
          { label: "รออาหาร", count: tables.filter((table) => table.status === "รออาหาร").length, icon: "food" as const },
          { label: "กำลังใช้งาน", count: tables.filter((table) => table.hasOpenSession).length, icon: "guests" as const },
        ].map((metric, index) => <div className={index === 0 ? "metric-selected" : ""} key={metric.label}><span>{metric.label}<strong>{metric.count}</strong></span><PosIcon name={metric.icon} /></div>)}
      </div>
      <div className="pos-view-switch" aria-label="มุมมอง Counter POS">
        <button aria-pressed={tableView === "tables"} className={tableView === "tables" ? "active" : ""} onClick={() => setTableView("tables")} type="button"><PosIcon name="tables" />โต๊ะทั้งหมด</button>
        <button aria-pressed={tableView === "detail"} className={tableView === "detail" ? "active" : ""} onClick={() => setTableView("detail")} type="button"><PosIcon name="receipt" />{selectedTable.name}</button>
      </div>

      <div className={`pos-layout pos-view-${tableView}`}>
        <section className="table-board" aria-label="ผังโต๊ะ">
          <div className="pos-board-heading"><div><h2>เลือกโต๊ะ</h2><span>{visibleTables.length} จาก {tables.length} โต๊ะ</span></div><div className="pos-board-tools"><label className="pos-search"><PosIcon name="search" /><input aria-label="ค้นหาโต๊ะ" placeholder="ค้นหาเลขโต๊ะ…" type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label><button className={`pos-filter-toggle${filtersOpen ? " active" : ""}`} aria-label="กรองสถานะโต๊ะ" aria-expanded={filtersOpen} aria-controls="pos-status-filters" type="button" onClick={() => setFiltersOpen(!filtersOpen)}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 6h16M7 12h13m-10 6h10" /></svg></button></div></div>
          <div className={`filter-row${filtersOpen ? " is-filter-open" : ""}`} id="pos-status-filters" aria-label="กรองสถานะโต๊ะ">
            {(["ทั้งหมด", "ว่าง", "มีลูกค้า", "รออาหาร", "เสิร์ฟแล้ว", "เสิร์ฟครบแล้ว", "ขอเช็กบิล"] as const).map((status) => (
              <button
                className={filter === status ? "filter-button active" : "filter-button"}
                aria-pressed={filter === status}
                key={status}
                onClick={() => setFilter(status)}
                type="button"
              >
                {status}<span>{status === "ทั้งหมด" ? tables.length : tables.filter((table) => table.status === status).length}</span>
              </button>
            ))}
          </div>
          <div className="table-grid">
            {visibleTables.map((table) => (
              <button
                className={`table-card ${statusClass[table.status]} ${selectedTable.id === table.id ? "selected" : ""}`}
                aria-pressed={selectedTable.id === table.id}
                key={table.id}
                onClick={() => selectTable(table.id)}
                type="button"
              >
                <div className="pos-table-card-top"><span className="table-status">{table.status}</span><span className="pos-table-selected" aria-hidden="true">{selectedTable.id === table.id ? "✓" : <PosIcon name="tables" />}</span></div>
                <strong>{table.name}</strong>
                <div className="counter-table-meta"><small>{table.code} · {table.capacity} ที่นั่ง</small><svg className="counter-table-status-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{table.status === "ว่าง" || table.status === "เสิร์ฟครบแล้ว" ? <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></> : table.status === "ขอเช็กบิล" ? <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6m-6 4h6" /></> : table.status === "มีลูกค้า" ? <><circle cx="12" cy="8" r="3" /><path d="M5 21v-3a7 7 0 0 1 14 0v3" /></> : <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>}</svg></div>
                <span className="pos-table-amount">{table.totalSatang ? formatBaht(table.totalSatang) : table.hasOpenSession ? "ยังไม่มีรายการ" : "เปิดโต๊ะ"}</span>
                {table.updatedAtLabel ? <em>{table.updatedAtLabel}</em> : null}
              </button>
            ))}
          </div>
          {!visibleTables.length ? <div className="pos-table-empty"><PosIcon name="search" /><h3>ไม่พบโต๊ะที่ค้นหา</h3><p>ลองเปลี่ยนคำค้นหรือเลือกสถานะอื่น</p><button type="button" className="secondary-button" onClick={() => { setSearch(""); setFilter("ทั้งหมด"); }}>แสดงโต๊ะทั้งหมด</button></div> : null}
        </section>

        <aside className={`pos-order-panel${selectedTable.bills.length === 0 ? " counter-before-bill" : ""}`} data-table-state={selectedTable.status} aria-label={`รายละเอียด ${selectedTable.name}`}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">รายละเอียดโต๊ะ</p>
              <h2>{selectedTable.name}</h2>
            </div>
            <span className={`status-pill ${statusClass[selectedTable.status]}`}>{selectedTable.status}</span>
          </div>

          {feedback ? <div className="counter-table-feedback-strip" style={{ display: "block", flex: "0 0 auto", borderRadius: 0, border: 0, margin: 0, padding: "12px 16px", width: "100%", maxWidth: "none", alignSelf: "stretch", boxSizing: "border-box", background: feedback.tone === "error" ? "#fde6e1" : "#e3f4e9", color: feedback.tone === "error" ? "#923c33" : "#205f41", boxShadow: "none", fontSize: 12, lineHeight: 1.5 }} role="status">{feedback.message}</div> : null}

          {!selectedTable.hasOpenSession ? (
            <div className="empty-order counter-vacant-state">
              <div className="counter-vacant-message"><span className="pos-empty-icon"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v7M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2ZM3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20" /></svg></span><h3>พร้อมรับลูกค้า</h3><p>เปิดโต๊ะเพื่อเริ่มให้บริการและสร้าง QR สั่งอาหาร</p></div>
              <div className="counter-vacant-footer"><button className="primary-button" disabled={isPending} onClick={() => openTable(selectedTable)} type="button">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>{isPending ? "กำลังเปิดโต๊ะ…" : "เปิดโต๊ะ"}
              </button></div>
            </div>
          ) : (
            <>
              <div className="pos-qr-details" key={selectedTable.id}>
              <section aria-label={`QR ของ ${selectedTable.name}`} className="counter-active-qr">
                <div className="counter-active-qr-heading">
                  <div><p className="eyebrow">QR ประจำโต๊ะ</p><h3>{selectedTable.name}</h3></div>
                  <span>ใช้ได้จนกว่าจะปิดโต๊ะ</span>
                </div>
                {selectedQrImage ? (
                  <div className="counter-active-qr-content">
                    <button aria-label={`ขยาย QR ของ ${selectedTable.name}`} className="counter-active-qr-image" onClick={() => { if (selectedSessionId) showQr(selectedSessionId, selectedTable.id, selectedTable.name, selectedQrImage); }} type="button">
                      <Image alt={`QR รอบปัจจุบันของ ${selectedTable.name}`} height={148} src={selectedQrImage} unoptimized width={148} />
                    </button>
                    <div className="counter-active-qr-details">
                      <p>QR สั่งอาหารโต๊ะ {selectedTable.name}</p>
                      <button className="secondary-button" onClick={() => { if (selectedSessionId) showQr(selectedSessionId, selectedTable.id, selectedTable.name, selectedQrImage); }} type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5M3 3l6 6M21 3l-6 6M21 21l-6-6M3 21l6-6" /></svg>ขยาย</button>
                      <button className="primary-button" disabled={!selectedSessionId || isQrPrinting} onClick={() => { if (selectedSessionId) printQr(selectedTable.id, selectedSessionId); }} type="button">
                        <PrinterIcon />{isQrPrinting ? "กำลังส่งพิมพ์…" : "พิมพ์"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="counter-active-qr-empty">
                    <p>{selectedQr?.error ?? (isQrPending ? "กำลังโหลด QR ของรอบโต๊ะ…" : "กำลังเตรียม QR ของรอบโต๊ะ…")}</p>
                    {selectedQr?.error && selectedSessionId ? (
                      <button className="secondary-button" disabled={isQrPending} onClick={() => loadQr(selectedTable.id, selectedSessionId)} type="button">ลองโหลด QR อีกครั้ง</button>
                    ) : null}
                    <button className="primary-button" disabled={!selectedSessionId || isQrPrinting} onClick={() => { if (selectedSessionId) printQr(selectedTable.id, selectedSessionId); }} type="button">
                      <PrinterIcon />{isQrPrinting ? "กำลังส่งพิมพ์…" : "พิมพ์"}
                    </button>
                  </div>
                )}
                {qrPrintFeedback?.sessionId === selectedSessionId ? <p className={`pos-feedback ${qrPrintFeedback.tone}`} role="status">{qrPrintFeedback.message}</p> : null}
              </section>
              </div>
              <div className="pos-order-list-heading"><h3>รายการอาหาร</h3><span>{selectedTable.orderLines.reduce((sum, item) => sum + item.quantity, 0)} รายการ</span></div>
              {selectedTable.orderLines.length ? (
                <div className="order-lines">
                  {selectedTable.orderLines.map((item) => (
                    <div className={`pos-order-line item-${item.status.toLowerCase()}`} key={item.id}>
                      <span>{item.quantity}×</span>
                      <div>
                        <strong>{item.name}</strong>
                        <small className="pos-item-status">{orderItemStatus[item.status] ?? item.status}</small>
                        {item.billedQuantity ? <small>ออกบิลแล้ว {item.billedQuantity}/{item.quantity}</small> : null}
                      </div>
                      <span>{formatBaht(item.priceSatang * item.quantity)}</span>
                    </div>
                  ))}
                </div>
              ) : <div className="empty-order pos-empty-items"><span className="counter-empty-items-icon"><PosIcon name={selectedTable.status === "กำลังสั่งอาหาร" ? "food" : "receipt"} /></span><p>{selectedTable.status === "กำลังสั่งอาหาร" ? "ลูกค้ากำลังเลือกเมนู" : "ยังไม่มีรายการอาหาร"}</p><small>รอลูกค้าสแกน QR สั่งอาหาร<br />หรือกด “เพิ่มรายการ” เพื่อสั่งแทนลูกค้า</small></div>}



              {selectedTable.hasOpenSession ? <CounterBillingControls branchId={branchId} canReceivePayments={canReceivePayments} canSplitBills={canSplitBills} canDiscountBills={canDiscountBills} canCancelOrders={canCancelOrders} canVoidBills={canVoidBills} canManageTables={canManageTables} canConfigurePayments={canConfigurePayments} hasOpenCashShift={hasOpenCashShift} paymentMethods={paymentMethods} table={selectedTable} tables={tables} /> : null}
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
