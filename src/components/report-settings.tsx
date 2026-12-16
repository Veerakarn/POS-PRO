"use client";

import { useEffect, useId, useRef, useState } from "react";

type ReportSettingsProps = {
  branches: { id: string; name: string }[];
  selectedBranchId: string;
  from: string;
  to: string;
};

export function ReportSettings({ branches, selectedBranchId, from, to }: ReportSettingsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const modal = dialogRef.current;
    if (!modal) return;
    let restore: (() => void) | undefined;
    const syncScroll = () => {
      if (modal.open && !restore) {
        const root = document.documentElement;
        const body = document.body;
        const rootOverflow = root.style.overflow;
        const bodyOverflow = body.style.overflow;
        root.style.overflow = "hidden";
        body.style.overflow = "hidden";
        restore = () => {
          root.style.overflow = rootOverflow;
          body.style.overflow = bodyOverflow;
        };
      } else if (!modal.open && restore) {
        restore();
        restore = undefined;
      }
    };
    const observer = new MutationObserver(syncScroll);
    observer.observe(modal, { attributes: true, attributeFilter: ["open"] });
    syncScroll();
    return () => { observer.disconnect(); restore?.(); };
  }, []);
  const titleId = useId();
  const [startDate, setStartDate] = useState(from);
  const [endDate, setEndDate] = useState(to);

  return (
    <>
      <button className="primary-button" type="button" onClick={() => dialogRef.current?.showModal()}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 8a1 1 0 01-1-1V2a2.4 2.4 0 011.704.706l3.588 3.588A2.4 2.4 0 0120 8z" />
          <path d="M20 8v12a2 2 0 01-2 2h-4.182M4 10.592V4a2 2 0 012-2h8" />
          <path d="m3.305 19.53.923-.382m0-2.296-.924-.383m2.548-1.241-.383-.923m.383 6.467-.383.924m2.679-6.468.383-.923m-.001 7.391-.382-.924m1.625-3.92.922-.383m-.922 2.679.922.383" />
          <circle cx="7" cy="18" r="3" />
        </svg>
        ตั้งค่ารายงาน
      </button>
      <dialog className="report-settings-dialog report-settings-reference" aria-labelledby={titleId} ref={dialogRef}>
        <header className="report-settings-heading">
          <h2 id={titleId}>ตั้งค่ารายงาน</h2>
          <button className="report-settings-close" type="button" aria-label="ปิดตั้งค่ารายงาน" onClick={() => dialogRef.current?.close()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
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
          <button className="primary-button" type="submit">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 18v-6" />
              <path d="M14 2v5a1 1 0 001 1h5" />
              <path d="M16 18v-3" />
              <path d="M6 22a2 2 0 01-2-2V4a2 2 0 012-2h8a2.4 2.4 0 011.704.706l3.588 3.588A2.4 2.4 0 0120 8v12a2 2 0 01-2 2z" />
              <path d="M8 18v-1" />
            </svg>
            ดูรายงาน
          </button>
        </form>
      </dialog>
    </>
  );
}
