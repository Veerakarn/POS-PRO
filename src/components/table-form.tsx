"use client";
import { SuccessNotice } from "@/components/success-notice";

import { useActionState } from "react";

import { createRestaurantTable, updateRestaurantTable, type TableState } from "@/app/settings/tables/actions";

const initialState: TableState = {};

type BranchOption = {
  id: string;
  name: string;
  code: string;
};

export function TableForm({ branches, selectedBranchId, table }: { branches: BranchOption[]; selectedBranchId: string; table?: { id: string; name: string; code: string; capacity: number } }) {
  const [state, formAction, isPending] = useActionState(table ? updateRestaurantTable : createRestaurantTable, initialState);

  return (
    <form action={formAction} className="branch-form">
      <input name="tableId" type="hidden" value={table?.id ?? ""} /><label>
        <span>สาขา</span>
        <select defaultValue={selectedBranchId} name="branchId">
          {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name} · {branch.code}</option>)}
        </select>
      </label>
      <div className="form-grid">
        <label>
          <span>ชื่อโต๊ะ</span>
          <input defaultValue={table?.name} name="name" placeholder="เช่น โต๊ะ A1" required />
        </label>
        <label>
          <span>รหัสโต๊ะ</span>
          <input defaultValue={table?.code} autoCapitalize="characters" name="code" pattern="[A-Z0-9_\x2d]{1,12}" placeholder="A01" required />
        </label>
      </div>
      <label>
        <span>จำนวนที่นั่ง</span>
        <input defaultValue={table?.capacity ?? 4} max={50} min={1} name="capacity" required type="number" />
      </label>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
      <button className="primary-button" disabled={isPending} type="submit">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{table ? <><path d="M15.2 3a2 2 0 011.4.6l3.8 3.8a2 2 0 01.6 1.4V19a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" /><path d="M17 21v-7a1 1 0 00-1-1H8a1 1 0 00-1 1v7M7 3v4a1 1 0 001 1h7" /></> : <path d="M12 5v14M5 12h14" />}</svg>
        {isPending ? "กำลังเพิ่มโต๊ะ…" : table ? "บันทึก" : "เพิ่มโต๊ะ"}
      </button>
    </form>
  );
}
