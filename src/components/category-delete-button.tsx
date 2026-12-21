"use client";
import { SuccessNotice } from "@/components/success-notice";

import { useActionState } from "react";

import { setMenuCategoryActive, type MenuState } from "@/app/settings/menu/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

const initialState: MenuState = {};

export function CategoryDeleteButton({ categoryId, categoryName, isActive }: { categoryId: string; categoryName: string; isActive: boolean }) {
  const [state, formAction, isPending] = useActionState(setMenuCategoryActive, initialState);

  return (
    <form action={formAction} className="category-status-form">
      <input name="categoryId" type="hidden" value={categoryId} />
      <input name="isActive" type="hidden" value={String(!isActive)} />
      {state.error ? <small className="category-status-message" role="alert">{state.error}</small> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
      <ConfirmSubmitButton
        tone={isActive ? "danger" : "success"}
        aria-label={isActive ? `ลบหมวดหมู่ ${categoryName}` : `กู้คืนหมวดหมู่ ${categoryName}`}
        className={isActive ? "danger-button compact category-delete-icon-button" : "secondary-button category-restore-button"}
        disabled={isPending}
        message={isActive ? `ยืนยันลบหมวดหมู่ “${categoryName}” จากการใช้งานใช่หรือไม่? สามารถกู้คืนได้ภายหลัง` : `ยืนยันกู้คืนหมวดหมู่ “${categoryName}” ใช่หรือไม่?`}
        title={isActive ? `ลบหมวดหมู่ ${categoryName}` : `กู้คืนหมวดหมู่ ${categoryName}`}
        titleText={isActive ? "ยืนยันลบหมวดหมู่" : "ยืนยันกู้คืนหมวดหมู่"}
      >
        {isPending ? "กำลังบันทึก…" : isActive ? <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 24 24" width="20" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg> : <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 3v5h5M3 12a9 9 0 109-9 9 9 0 00-7 3L3 8" /></svg>กู้คืน</>}
      </ConfirmSubmitButton>
    </form>
  );
}
