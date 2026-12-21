"use client";
import { SuccessNotice } from "@/components/success-notice";

import { useActionState } from "react";

import { createBranch, type BranchState } from "@/app/settings/branches/actions";

const initialState: BranchState = {};

export function BranchForm({ branch }: { branch?: { id: string; name: string; code: string; timezone: string; currency: string } }) {
  const [state, formAction, isPending] = useActionState(createBranch, initialState);

  return (
    <form action={formAction} className={`branch-form${branch ? " branch-edit-form" : " branch-create-form"}`}>{branch ? <input name="branchId" type="hidden" value={branch.id} /> : null}
      <label>
        <span>ชื่อสาขา</span>
        <input defaultValue={branch?.name} name="name" placeholder="เช่น กรุงเทพ" required />
      </label>
      <label>
        <span>รหัสสาขา</span>
        <input defaultValue={branch?.code} autoCapitalize="characters" name="code" pattern="[A-Z0-9_\x2d]{2,12}" placeholder="เช่น BKK01" required />
        <small>ใช้ภาษาอังกฤษ ตัวเลข _ หรือ - เช่น ASK01</small>
      </label>
      <div className="form-grid">
        <label>
          <span>เขตเวลา</span>
          <select defaultValue={branch?.timezone ?? "Asia/Bangkok"} name="timezone">
            <option value="Asia/Bangkok">Asia/Bangkok</option>
            <option value="Asia/Jakarta">Asia/Jakarta</option>
            <option value="Asia/Singapore">Asia/Singapore</option>
          </select>
        </label>
        <label>
          <span>สกุลเงิน</span>
          <select defaultValue={branch?.currency ?? "THB"} name="currency">
            <option value="THB">THB · บาท</option>
            <option value="IDR">IDR · รูเปียห์</option>
            <option value="SGD">SGD · ดอลลาร์สิงคโปร์</option>
          </select>
        </label>
      </div>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
      <button className="primary-button" disabled={isPending} type="submit">
        {!branch ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7" /></svg>}
        {isPending ? "กำลังบันทึก…" : branch ? "บันทึก" : "เพิ่มสาขา"}
      </button>
    </form>
  );
}
