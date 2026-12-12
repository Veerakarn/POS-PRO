"use client";

import { useId, useRef } from "react";
import { TableForm } from "@/components/table-form";

export function TableCreateDialog({ branch, table }: { branch: { id: string; name: string; code: string }; table?: { id: string; name: string; code: string; capacity: number } }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <>
    <button className={table ? "secondary-button table-edit-button" : "primary-button"} type="button" onClick={() => dialog.current?.showModal()}>{table ? "แก้ไขโต๊ะ" : "+ สร้างโต๊ะใหม่"}</button>
    <dialog className="report-settings-dialog table-create-dialog" ref={dialog} aria-labelledby={titleId}>
      <header className="report-settings-heading"><h2 id={titleId}>{table ? "แก้ไขโต๊ะ" : "สร้างโต๊ะใหม่"}</h2>
        <button className="report-settings-close" type="button" aria-label="ปิดสร้างโต๊ะใหม่" onClick={() => dialog.current?.close()}>×</button>
      </header>
      <TableForm branches={[branch]} selectedBranchId={branch.id} table={table} />
    </dialog>
  </>;
}
