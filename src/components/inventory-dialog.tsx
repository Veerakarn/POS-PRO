"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export function InventoryDialog({ title, children, primary = false }: {
  title: string;
  children: ReactNode;
  primary?: boolean;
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
  return <>
    <button className={primary ? "primary-button" : "secondary-button"} type="button" aria-label={title} title={title} onClick={() => dialog.current?.showModal()}>{title === "บันทึกสต็อก" ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 011.4.6l3.8 3.8a2 2 0 01.6 1.4V19a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" /><path d="M17 21v-7a1 1 0 00-1-1H8a1 1 0 00-1 1v7" /><path d="M7 3v4a1 1 0 001 1h7" /></svg> : title === "เพิ่มวัตถุดิบ" ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22V12" /><path d="M16 17h6M19 14v6" /><path d="M21 10.535V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.729l7 4a2 2 0 002 .001l1.675-.955" /><path d="M3.29 7 12 12l8.71-5m-13.21-2.73 8.997 5.148" /></svg> : title === "แก้ไขข้อมูล" ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21.174 6.812a1 1 0 00-3.986-3.987L3.842 16.174a2 2 0 00-.5.83l-1.321 4.352a.5.5 0 00.623.622l4.353-1.32a2 2 0 00.83-.497z" /></svg> : title === "ตั้งจุดเตือน" ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.268 21a2 2 0 003.464 0" /><path d="M3.262 15.326A1 1 0 004 17h16a1 1 0 00.74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 006 8c0 4.499-1.411 5.956-2.738 7.326" /></svg> : title === "แสดงสูตร" ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v16M16 13h2M16 9h2" /><path d="M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z" /><path d="M6 13h2M6 9h2" /></svg> : primary ? "+ " : ""}<b className="inventory-dialog-trigger-label">{title}</b></button>
    <dialog className={`report-settings-dialog inventory-form-dialog${title === "เพิ่มวัตถุดิบ" ? " ingredient-create-dialog" : title === "บันทึกสต็อก" ? " stock-movement-dialog" : title === "แก้ไขข้อมูล" ? " ingredient-edit-dialog" : title === "ตั้งจุดเตือน" ? " stock-threshold-dialog" : ""}`} aria-labelledby={titleId} ref={dialog}>
      <header className="report-settings-heading"><h2 id={titleId}>{title}</h2>
        <button className="report-settings-close" type="button" aria-label={`ปิด${title}`} onClick={() => dialog.current?.close()}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
      </header>
      {children}
    </dialog>
  </>;
}
