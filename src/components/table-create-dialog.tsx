"use client";

import { useId, useRef } from "react";
import { TableForm } from "@/components/table-form";

export function TableCreateDialog({ branch, table }: { branch: { id: string; name: string; code: string }; table?: { id: string; name: string; code: string; capacity: number } }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <>
    <button className={table ? "secondary-button table-edit-button" : "primary-button"} type="button" aria-label={table ? `แก้ไขโต๊ะ ${table.name}` : "สร้างโต๊ะใหม่"} onClick={() => dialog.current?.showModal()}>{table ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.375 2.625a1 1 0 013 3l-9.013 9.014a2 2 0 01-.853.505l-2.873.84a.5.5 0 01-.62-.62l.84-2.873a2 2 0 01.506-.852z"/></svg> : "+ สร้างโต๊ะใหม่"}</button>
    <dialog className="report-settings-dialog table-create-dialog" ref={dialog} aria-labelledby={titleId}>
      <header className="report-settings-heading"><h2 id={titleId}>{table ? "แก้ไขโต๊ะ" : "สร้างโต๊ะใหม่"}</h2>
        <button className="report-settings-close" type="button" aria-label="ปิดสร้างโต๊ะใหม่" onClick={() => dialog.current?.close()}>×</button>
      </header>
      <TableForm branches={[branch]} selectedBranchId={branch.id} table={table} />
    </dialog>
  </>;
}
