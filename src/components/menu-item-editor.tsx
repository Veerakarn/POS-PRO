"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { MenuImageFields } from "@/components/menu-image-fields";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

import {
  archiveMenuItem,
  updateMenuItem,
  type MenuState,
} from "@/app/settings/menu/actions";

const initialState: MenuState = {};

type EditableMenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  priceSatang: number;
  sku: string | null;
  imageUrl: string | null;
};

export function MenuItemEditor({
  item,
  categories,
}: {
  item: EditableMenuItem;
  categories: Array<{ id: string; name: string }>;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (isEditing && !dialog.current?.open) dialog.current?.showModal();
  }, [isEditing]);
  const [updateState, updateAction, isUpdating] = useActionState(
    async (previousState: MenuState, formData: FormData) => {
      const nextState = await updateMenuItem(previousState, formData);
      if (nextState.success) setIsEditing(false);
      return nextState;
    },
    initialState,
  );
  const [archiveState, archiveAction, isArchiving] = useActionState(archiveMenuItem, initialState);

  if (!isEditing) {
    return (
      <details className="menu-card-actions"><summary aria-label={`จัดการเมนู ${item.name}`}><svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><circle cx="3" cy="9" r="1.5" /><circle cx="9" cy="9" r="1.5" /><circle cx="15" cy="9" r="1.5" /></svg></summary><div className="menu-card-action-popover">
        <button className="secondary-button compact" onClick={() => setIsEditing(true)} type="button">แก้ไข</button>
        <form action={archiveAction}>
          <input name="menuItemId" type="hidden" value={item.id} />
          <ConfirmSubmitButton className="danger-button compact" disabled={isArchiving} message={`ยืนยันลบเมนู “${item.name}” ออกจากรายการขายใช่หรือไม่? เมนูจะไม่แสดงให้สั่ง แต่ประวัติเดิมยังคงอยู่`} title={`ลบเมนู ${item.name}`} titleText="ยืนยันลบเมนู">
            {isArchiving ? "กำลังลบ…" : "ลบ"}
          </ConfirmSubmitButton>
        </form>
        {archiveState.error ? <p className="form-error" role="alert">{archiveState.error}</p> : null}
      </div></details>
    );
  }

  return (
    <dialog className="report-settings-dialog menu-form-dialog" ref={dialog} aria-labelledby={titleId} onCancel={() => setIsEditing(false)}>
      <header className="report-settings-heading"><h2 id={titleId}>แก้ไขเมนู</h2><button className="report-settings-close" type="button" aria-label="ปิดแก้ไขเมนู" onClick={() => setIsEditing(false)}>×</button></header>
      <form action={updateAction} className="menu-edit-form">
      <input name="menuItemId" type="hidden" value={item.id} />
      <label><span>หมวดหมู่</span><select defaultValue={item.categoryId} name="categoryId">{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <div className="form-grid"><label><span>ชื่อเมนู</span><input defaultValue={item.name} name="name" required /></label><label><span>ราคา (บาท)</span><input defaultValue={(item.priceSatang / 100).toFixed(2)} inputMode="decimal" name="price" required /></label></div>
      <label><span>คำอธิบาย</span><input defaultValue={item.description ?? ""} name="description" /></label>
      <label><span>รหัสเมนู</span><input defaultValue={item.sku ?? ""} name="sku" /></label>
      <MenuImageFields currentUrl={item.imageUrl} editing disabled={isUpdating} />
      {updateState.error ? <p className="form-error" role="alert">{updateState.error}</p> : null}
      {updateState.success ? <p className="form-success" role="status">{updateState.success}</p> : null}
      <div className="menu-edit-actions"><button className="primary-button compact" disabled={isUpdating} type="submit">{isUpdating ? "กำลังบันทึก…" : "บันทึก"}</button><button className="secondary-button compact" disabled={isUpdating} onClick={() => setIsEditing(false)} type="button">ยกเลิก</button></div>
      </form>
    </dialog>
  );
}
