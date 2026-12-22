"use client";

import { useEffect, useId, useRef, useState } from "react";

const statuses = [
  { value: "PAID", label: "ชำระแล้ว" },
  { value: "OPEN", label: "รอชำระ" },
  { value: "REFUNDED", label: "คืนเงินแล้ว" },
  { value: "VOIDED", label: "ยกเลิกบิล" },
];

export function SalesStatusFilter({ selected, branch, query, from, to }: {
  selected: string[]; branch: string; query: string; from: string; to: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    let restore: (() => void) | undefined;
    const sync = () => {
      if (modal.open && !restore) {
        const root = document.documentElement;
        const body = document.body;
        const rootOverflow = root.style.overflow;
        const bodyOverflow = body.style.overflow;
        root.style.overflow = "hidden";
        body.style.overflow = "hidden";
        restore = () => { root.style.overflow = rootOverflow; body.style.overflow = bodyOverflow; };
      } else if (!modal.open && restore) {
        restore();
        restore = undefined;
      }
    };
    const observer = new MutationObserver(sync);
    observer.observe(modal, { attributes: true, attributeFilter: ["open"] });
    sync();
    return () => { observer.disconnect(); restore?.(); };
  }, []);
  const titleId = useId();
  const [checked, setChecked] = useState(selected);
  const all = checked.length === 0;
  const values = statuses.map((status) => status.value);
  return <>
    <button className="secondary-button" type="button" aria-label="กรองสถานะ" title="กรองสถานะ" onClick={() => { setChecked(selected); dialog.current?.showModal(); }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 20a1 1 0 00.553.895l2 1A1 1 0 0014 21v-7a2 2 0 01.517-1.341L21.74 4.67A1 1 0 0021 3H3a1 1 0 00-.742 1.67l7.225 7.989A2 2 0 0110 14z" /></svg><b className="sales-history-action-label">กรองสถานะ</b></button>
    <dialog className="report-settings-dialog sales-status-dialog" ref={dialog} aria-labelledby={titleId}>
      <header className="report-settings-heading"><h2 id={titleId}>กรองสถานะ</h2><button className="report-settings-close" aria-label="ปิดตัวกรองสถานะ" type="button" onClick={() => dialog.current?.close()}>×</button></header>
      <form action="/sales" method="get">
        <input type="hidden" name="branch" value={branch} /><input type="hidden" name="q" value={query} />
        <input type="hidden" name="from" value={from} /><input type="hidden" name="to" value={to} />
        <input type="hidden" name="status" value={checked.join(",")} />
        <fieldset className="audit-category-options"><legend className="sales-filter-legend">เลือกสถานะบิล</legend>
          <label><input type="checkbox" checked={all} onChange={(event) => setChecked(event.target.checked ? [] : ["none"])} />ทั้งหมด</label>
          {statuses.map((status) => <label key={status.value}><input type="checkbox" checked={all || checked.includes(status.value)} onChange={(event) => {
            const current = all ? values : checked.filter((value) => value !== "none");
            const next = event.target.checked ? [...current, status.value] : current.filter((value) => value !== status.value);
            setChecked(next.length ? next : ["none"]);
          }} />{status.label}</label>)}
        </fieldset>
        <div className="audit-filter-actions"><button className="secondary-button" type="button" onClick={() => setChecked([])}>ล้างค่า</button><button className="primary-button" type="submit">ใช้ตัวกรอง</button></div>
      </form>
    </dialog>
  </>;
}
