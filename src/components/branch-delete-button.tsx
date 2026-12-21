"use client";
import { SuccessNotice } from "@/components/success-notice";

import { useActionState } from "react";
import { PrinterIcon } from "@/components/printer-icon";

import { deleteBranch, type BranchState } from "@/app/settings/branches/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

const initialState: BranchState = {};

export function BranchDeleteButton({ branchId, branchName }: { branchId: string; branchName: string }) {
  const [state, formAction, isPending] = useActionState(deleteBranch, initialState);

  return (
    <form action={formAction} className="branch-delete-form">
      <input name="branchId" type="hidden" value={branchId} />
      {state.error ? <small className="branch-delete-message" role="alert">{state.error}</small> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
      <ConfirmSubmitButton dialogClassName="branch-delete-dialog" icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg>} className="danger-button compact" disabled={isPending} message={`ยืนยันลบสาขา “${branchName}” ใช่หรือไม่?`} title="ลบสาขา" titleText="ยืนยันลบสาขา">
        <PrinterIcon kind="delete" />{isPending ? "กำลังลบ…" : "ลบสาขา"}
      </ConfirmSubmitButton>
    </form>
  );
}
