"use client";

import { useId, useRef } from "react";
import { TableForm } from "@/components/table-form";

export function TableCreateDialog({ branch }: { branch: { id: string; name: string; code: string } }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <>
    <button className="primary-button" type="button" onClick={() => dialog.current?.showModal()}>+ สร้างโต๊ะใหม่</button>
    <dialog className="report-settings-dialog table-create-dialog" ref={dialog} aria-labelledby={titleId}>
      <header className="report-settings-heading"><h2 id={titleId}>สร้างโต๊ะใหม่</h2>
        <button className="report-settings-close" type="button" aria-label="ปิดสร้างโต๊ะใหม่" onClick={() => dialog.current?.close()}>×</button>
      </header>
      <TableForm branches={[branch]} selectedBranchId={branch.id} />
    </dialog>
  </>;
}
