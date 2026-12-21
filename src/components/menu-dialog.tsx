"use client";

import { useId, useRef, useState, type ReactNode } from "react";

export function MenuDialog({ title, children, primary = false, trigger }: { title: string; children: ReactNode; primary?: boolean; trigger?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [contentOpen, setContentOpen] = useState(false);
  return <>
    <button className={primary ? "primary-button" : "secondary-button compact"} type="button" aria-label={title} onClick={() => { setContentOpen(true); dialog.current?.showModal(); }}>{trigger ?? title}</button>
    <dialog className={`report-settings-dialog menu-form-dialog${title.includes("เพิ่มเมนูใหม่") ? " menu-item-create-dialog" : title === "แก้ไขหมวดหมู่" ? " category-edit-dialog" : title === "แก้ไขโปรโมชั่น" ? " promotion-edit-dialog" : title === "ทำซ้ำโปรโมชั่น" ? " promotion-duplicate-dialog" : title === "แก้ไขข้อมูลสมาชิก" ? " member-edit-dialog" : title.includes("เพิ่มสมาชิกใหม่") ? " member-create-dialog" : ""}`} ref={dialog} onClose={event => { if (event.target === event.currentTarget) setContentOpen(false); }} aria-labelledby={titleId}>
      <header className="report-settings-heading"><h2 id={titleId}>{title.replace(/^[+＋]\s*/, "")}</h2><button className="report-settings-close" type="button" aria-label={`ปิด${title}`} onClick={() => dialog.current?.close()}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></header>
      {contentOpen ? children : null}
    </dialog>
  </>;
}
