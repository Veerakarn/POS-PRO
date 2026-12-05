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
    <button className={primary ? "primary-button" : "secondary-button"} type="button" onClick={() => dialog.current?.showModal()}>{primary ? "+ " : ""}{title}</button>
    <dialog className="report-settings-dialog inventory-form-dialog" aria-labelledby={titleId} ref={dialog}>
      <header className="report-settings-heading"><h2 id={titleId}>{title}</h2>
        <button className="report-settings-close" type="button" aria-label={`ปิด${title}`} onClick={() => dialog.current?.close()}>×</button>
      </header>
      {children}
    </dialog>
  </>;
}
