"use client";
import { PrinterIcon } from "@/components/printer-icon";
import { useActionState } from "react";
import { setBranchActive } from "@/app/settings/branches/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

export function BranchStatusButton({ id, name, active }: { id: string; name: string; active: boolean }) {
  const [state, action, pending] = useActionState(setBranchActive, {});
  return <form action={action}><input name="branchId" type="hidden" value={id} /><input name="isActive" type="hidden" value={String(!active)} />
    <ConfirmSubmitButton dialogClassName={`branch-status-dialog ${active ? "branch-disable-dialog" : "branch-enable-dialog"}`} icon={active ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg> : undefined} className={active ? "danger-button compact" : "secondary-button compact"} tone={active ? "danger" : "success"} disabled={pending} title={active ? "ปิดใช้งานสาขา" : "เปิดใช้งานสาขา"} titleText={active ? "ยืนยันปิดใช้งานสาขา" : "ยืนยันเปิดใช้งานสาขา"} message={`ยืนยัน${active ? "ปิด" : "เปิด"}ใช้งาน “${name}” ใช่หรือไม่? ประวัติเดิมยังคงอยู่`}>
      <PrinterIcon kind="power" />{pending ? "กำลังบันทึก…" : active ? "ปิดใช้งาน" : "เปิดใช้งาน"}
    </ConfirmSubmitButton>
    {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
  </form>;
}
