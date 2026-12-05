"use client";

import { useId, useRef } from "react";

type ReportSettingsProps = {
  branches: { id: string; name: string }[];
  selectedBranchId: string;
  from: string;
  to: string;
};

export function ReportSettings({ branches, selectedBranchId, from, to }: ReportSettingsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button className="primary-button" type="button" onClick={() => dialogRef.current?.showModal()}>
        ตั้งค่ารายงาน
      </button>
      <dialog className="report-settings-dialog" aria-labelledby={titleId} ref={dialogRef}>
        <header className="report-settings-heading">
          <h2 id={titleId}>ตั้งค่ารายงาน</h2>
          <button className="report-settings-close" type="button" aria-label="ปิดตั้งค่ารายงาน" onClick={() => dialogRef.current?.close()}>
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <form className="report-settings-form" action="/reports" method="get">
          <label>
            <span>สาขา</span>
            <select defaultValue={selectedBranchId} name="branch">
              {branches.length > 1 || selectedBranchId === "all" ? <option value="all">ทุกสาขา</option> : null}
              {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
            </select>
          </label>
          <label>
            <span>ตั้งแต่วันที่</span>
            <input defaultValue={from} name="from" type="date" required />
          </label>
          <label>
            <span>ถึงวันที่</span>
            <input defaultValue={to} name="to" type="date" required />
          </label>
          <button className="primary-button" type="submit">ดูรายงาน</button>
        </form>
      </dialog>
    </>
  );
}
