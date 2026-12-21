"use client";
import { SuccessNotice } from "@/components/success-notice";

import { useActionState } from "react";

import { setRestaurantTableActive, type TableState } from "@/app/settings/tables/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

const initialState: TableState = {};

export function TableDeleteButton({ tableId, tableName, isActive }: { tableId: string; tableName: string; isActive: boolean }) {
  const [state, formAction, isPending] = useActionState(setRestaurantTableActive, initialState);

  return (
    <form action={formAction} className="table-status-form">
      <input name="tableId" type="hidden" value={tableId} />
      <input name="isActive" type="hidden" value={String(!isActive)} />
      {state.error ? <small className="table-status-message" role="alert">{state.error}</small> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
      <ConfirmSubmitButton tone={isActive ? "danger" : "success"} className={isActive ? "danger-button compact" : "secondary-button table-restore-button"} confirmLabel={isActive ? "ลบโต๊ะ" : "กู้คืน"} disabled={isPending} message={isActive ? `ยืนยันลบโต๊ะ “${tableName}” จากการใช้งานใช่หรือไม่? ประวัติเดิมจะยังถูกเก็บไว้` : `ยืนยันกู้คืนโต๊ะ “${tableName}” ใช่หรือไม่?`} title={isActive ? `ลบโต๊ะ ${tableName}` : `กู้คืนโต๊ะ ${tableName}`} titleText={isActive ? "ยืนยันลบโต๊ะ" : "ยืนยันกู้คืนโต๊ะ"}>
        {isActive ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 11v6m4-6v6M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg> : <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 3v5h5M3 12a9 9 0 109-9 9 9 0 00-7 3L3 8"/></svg>กู้คืนโต๊ะ</>}
      </ConfirmSubmitButton>
    </form>
  );
}
