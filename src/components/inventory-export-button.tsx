"use client";

import { inventoryWorkbook } from "@/lib/inventory-workbook";

export function InventoryExportButton() {
  function download() {
    const rows = document.querySelectorAll(".inventory-history .inventory-table tr");
    const data = Array.from(rows, row => Array.from(row.querySelectorAll("th, td"), cell => (cell.textContent ?? "").trim()));
    const workbook = inventoryWorkbook(data);
    const url = URL.createObjectURL(new Blob([workbook.buffer as ArrayBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "stock-movements.xlsx";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <button type="button" className="primary-button inventory-export" aria-label="ส่งออก" title="ส่งออก" onClick={download}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m-5 7 5 5 5-5M3 15v4a2 2 0 002 2h14a2 2 0 002-2v-4" /></svg><b className="inventory-export-label">ส่งออก</b></button>;
}
