"use client";

import { useId, useRef, type ReactNode } from "react";

export function MenuDialog({ title, children, primary = false, trigger }: { title: string; children: ReactNode; primary?: boolean; trigger?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <>
    <button className={primary ? "primary-button" : "secondary-button compact"} type="button" aria-label={title} onClick={() => dialog.current?.showModal()}>{trigger ?? title}</button>
    <dialog className={`report-settings-dialog menu-form-dialog${title.includes("เพิ่มเมนูใหม่") ? " menu-item-create-dialog" : title === "แก้ไขหมวดหมู่" ? " category-edit-dialog" : title === "แก้ไขโปรโมชั่น" ? " promotion-edit-dialog" : ""}`} ref={dialog} aria-labelledby={titleId}>
      <header className="report-settings-heading"><h2 id={titleId}>{title.replace(/^\+\s*/, "")}</h2><button className="report-settings-close" type="button" aria-label={`ปิด${title}`} onClick={() => dialog.current?.close()}>×</button></header>
      {children}
    </dialog>
  </>;
}
