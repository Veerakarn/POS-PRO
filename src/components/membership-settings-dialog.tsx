"use client";

import { useId, useRef, type ReactNode } from "react";

export function MembershipSettingsDialog({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <>
    <button className="secondary-button membership-settings-trigger" type="button" aria-label="ตั้งค่ากติกาแต้ม" title="ตั้งค่ากติกาแต้ม" onClick={() => dialog.current?.showModal()} style={{ gap: 8 }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 5H3" /><path d="M12 19H3" /><path d="M14 3v4" /><path d="M16 17v4" /><path d="M21 12h-9" /><path d="M21 19h-5" /><path d="M21 5h-7" /><path d="M8 10v4" /><path d="M8 12H3" />
      </svg>
      <b className="membership-settings-trigger-label">ตั้งค่ากติกาแต้ม</b>
    </button>
    <dialog className="report-settings-dialog membership-settings-dialog" ref={dialog} aria-labelledby={titleId}>
      <header className="report-settings-heading"><h2 id={titleId}>ตั้งค่ากติกาสะสมและแลกแต้ม</h2><button className="report-settings-close" type="button" aria-label="ปิดตั้งค่ากติกาแต้ม" onClick={() => dialog.current?.close()}>×</button></header>
      {children}
    </dialog>
  </>;
}
