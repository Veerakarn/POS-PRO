"use client";

import { useId, useRef, useState } from "react";

type ReportSettingsProps = {
  branches: { id: string; name: string }[];
  selectedBranchId: string;
  from: string;
  to: string;
};

export function ReportSettings({ branches, selectedBranchId, from, to }: ReportSettingsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [startDate, setStartDate] = useState(from);
  const [endDate, setEndDate] = useState(to);

  return (
    <>
      <button className="primary-button" type="button" onClick={() => dialogRef.current?.showModal()}>
        ตั้งค่ารายงาน
      </button>
      <dialog className="report-settings-dialog report-settings-reference" aria-labelledby={titleId} ref={dialogRef}>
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
            <input value={startDate} onChange={(event) => setStartDate(event.target.value)} max={endDate || undefined} name="from" type="date" required />
          </label>
          <label>
            <span>ถึงวันที่</span>
            <input value={endDate} onChange={(event) => setEndDate(event.target.value)} min={startDate || undefined} name="to" type="date" required />
          </label>
          <button className="primary-button" type="submit">ดูรายงาน</button>
        </form>
      </dialog>
    </>
  );
}
