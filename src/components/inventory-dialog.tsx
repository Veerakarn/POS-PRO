"use client";

import { useId, useRef, type ReactNode } from "react";

export function InventoryDialog({ title, children, primary = false }: {
  title: string;
  children: ReactNode;
  primary?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <>
    <button className={primary ? "primary-button" : "secondary-button"} type="button" onClick={() => dialog.current?.showModal()}>{title === "บันทึกสต็อก" ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 011.4.6l3.8 3.8a2 2 0 01.6 1.4V19a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" /><path d="M17 21v-7a1 1 0 00-1-1H8a1 1 0 00-1 1v7" /><path d="M7 3v4a1 1 0 001 1h7" /></svg> : primary ? "+ " : ""}{title}</button>
    <dialog className="report-settings-dialog inventory-form-dialog" aria-labelledby={titleId} ref={dialog}>
      <header className="report-settings-heading"><h2 id={titleId}>{title}</h2>
        <button className="report-settings-close" type="button" aria-label={`ปิด${title}`} onClick={() => dialog.current?.close()}>×</button>
      </header>
      {children}
    </dialog>
  </>;
}
