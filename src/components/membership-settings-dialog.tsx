"use client";

import { useId, useRef, type ReactNode } from "react";

export function MembershipSettingsDialog({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <>
    <button className="secondary-button" type="button" onClick={() => dialog.current?.showModal()}>ตั้งค่ากติกาแต้ม</button>
    <dialog className="report-settings-dialog membership-settings-dialog" ref={dialog} aria-labelledby={titleId}>
      <header className="report-settings-heading"><h2 id={titleId}>ตั้งค่ากติกาสะสมและแลกแต้ม</h2><button className="report-settings-close" type="button" aria-label="ปิดตั้งค่ากติกาแต้ม" onClick={() => dialog.current?.close()}>×</button></header>
      {children}
    </dialog>
  </>;
}
