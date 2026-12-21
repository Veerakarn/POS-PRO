"use client";

import { useEffect, useId, useRef, useState } from "react";
import { auditCategories } from "@/lib/audit-categories";

function CategoryChevron() {
  return <svg className="audit-category-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>;
}

type AuditFiltersProps = {
  branch: string;
  query: string;
  period: string;
  actor: string;
  entities: string[];
  actors: { id: string; displayName: string }[];
};

export function AuditFilters({ branch, query, period, actor, entities, actors }: AuditFiltersProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const modal = dialog.current;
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
  const [selected, setSelected] = useState(entities);
  const [all, setAll] = useState(entities.length === 0);
  const [periodValue, setPeriodValue] = useState(period);
  const [actorValue, setActorValue] = useState(actor);
  const allPages = auditCategories.flatMap((category) => category.pages.map((page) => page.value));

  function toggle(values: string[], checked: boolean) {
    const current = all ? allPages : selected;
    const next = checked ? [...new Set([...current, ...values])] : current.filter((value) => !values.includes(value));
    setAll(false);
    setSelected(next);
  }

  return <>
    <button className="secondary-button" type="button" onClick={() => {
      setAll(entities.length === 0);
      setSelected(entities);
      setPeriodValue(period);
      setActorValue(actor);
      dialog.current?.showModal();
    }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 8h4M12 21v-9M12 8V3M17 16h4M19 12V3M19 21v-5M3 14h4M5 10V3M5 21v-7" /></svg>ตัวกรอง</button>
    <dialog className="report-settings-dialog audit-filter-dialog" aria-labelledby={titleId} ref={dialog}>
      <header className="report-settings-heading"><h2 id={titleId}>ตัวกรอง</h2><button className="report-settings-close" type="button" aria-label="ปิดตัวกรอง" onClick={() => dialog.current?.close()}>×</button></header>
      <form action="/audit" method="get" className="report-settings-form">
        <input type="hidden" name="branch" value={branch} />
        <input type="hidden" name="q" value={query} />
        <label><span>ช่วงวันที่</span><select name="period" value={periodValue} onChange={(event) => setPeriodValue(event.target.value)}>
          <option value="all">ทั้งหมด</option><option value="today">วันนี้</option><option value="week">7 วันล่าสุด</option><option value="month">30 วันล่าสุด</option>
        </select></label>
        <label><span>ผู้ดำเนินการ</span><select name="actor" value={actorValue} onChange={(event) => setActorValue(event.target.value)}>
          <option value="all">ทั้งหมด</option><option value="system">ระบบหรือลูกค้า</option>
          {actors.map((person) => <option key={person.id} value={person.id}>{person.displayName}</option>)}
        </select></label>
        <fieldset className="audit-category-options"><legend>หมวดหมู่ระบบ</legend>
          <details className="audit-category-root" open><summary><CategoryChevron /><input aria-label="เลือกทุกหมวดหมู่ระบบ" type="checkbox" checked={all} onClick={(event) => event.stopPropagation()} onChange={(event) => { setAll(event.target.checked); setSelected([]); }} />ทั้งหมด</summary>
          {auditCategories.map((category) => {
            const values = category.pages.map((page) => page.value);
            return <details key={category.label}>
              <summary><CategoryChevron /><input aria-label={`เลือกหมวด${category.label}`} type="checkbox" checked={all || values.every((value) => selected.includes(value))} onClick={(event) => event.stopPropagation()} onChange={(event) => toggle(values, event.target.checked)} />{category.label}</summary>
              {category.pages.map((page) => <label key={page.value}><input type="checkbox" checked={all || selected.includes(page.value)} onChange={(event) => toggle([page.value], event.target.checked)} />{page.label}</label>)}
            </details>;
          })}
          </details>
        </fieldset>
        {!all ? <input type="hidden" name="entities" value={selected.join(",") || "none"} /> : null}
        <div className="audit-filter-actions"><button className="secondary-button" type="button" onClick={() => { setAll(true); setSelected([]); setActorValue("all"); setPeriodValue("all"); }}>ล้างค่า</button><button className="primary-button" type="submit">ใช้ตัวกรอง</button></div>
      </form>
    </dialog>
  </>;
}
