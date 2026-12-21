"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { MenuImageFields } from "@/components/menu-image-fields";
import { MenuOptionFields } from "@/components/menu-option-fields";
import type { OptionGroup } from "@/lib/menu-options";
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
  optionGroups: OptionGroup[];
};

export function MenuItemEditor({
  item,
  categories,
}: {
  item: EditableMenuItem;
  categories: Array<{ id: string; name: string }>;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (document.querySelector("dialog:modal")) return;
      if (event.target instanceof Node && menuRef.current && !menuRef.current.contains(event.target)) menuRef.current.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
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
      <details ref={menuRef} className="menu-card-actions"><summary aria-label={`จัดการเมนู ${item.name}`}><svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><circle cx="3" cy="9" r="1.5" /><circle cx="9" cy="9" r="1.5" /><circle cx="15" cy="9" r="1.5" /></svg></summary><div className="menu-card-action-popover">
        <button className="secondary-button compact" onClick={() => setIsEditing(true)} type="button"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21.174 6.812a1 1 0 00-3.986-3.987L3.842 16.174a2 2 0 00-.5.83l-1.321 4.352a.5.5 0 00.623.622l4.353-1.32a2 2 0 00.83-.497z" /></svg>แก้ไขเมนู</button>
        <form action={archiveAction}>
          <input name="menuItemId" type="hidden" value={item.id} />
          <ConfirmSubmitButton dialogClassName="menu-delete-dialog" icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6m0 4h.01" /></svg>} className="danger-button compact" disabled={isArchiving} message={`ยืนยันลบเมนู “${item.name}” ออกจากรายการขายใช่หรือไม่? เมนูจะไม่แสดงให้สั่ง แต่ประวัติเดิมยังคงอยู่`} title={`ลบเมนู ${item.name}`} titleText="ยืนยันลบเมนู">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 11v6m4-6v6M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>{isArchiving ? "กำลังลบ…" : "ลบเมนู"}
          </ConfirmSubmitButton>
        </form>
        {archiveState.error ? <p className="form-error" role="alert">{archiveState.error}</p> : null}
      </div></details>
    );
  }

  return (
    <dialog className="report-settings-dialog menu-form-dialog menu-item-edit-dialog" ref={dialog} aria-labelledby={titleId} onCancel={() => setIsEditing(false)}>
      <header className="report-settings-heading"><h2 id={titleId}>แก้ไขเมนู</h2><button className="report-settings-close" type="button" aria-label="ปิดแก้ไขเมนู" onClick={() => setIsEditing(false)}>×</button></header>
      <form action={updateAction} className="menu-edit-form">
      <input name="menuItemId" type="hidden" value={item.id} />
      <label><span>หมวดหมู่</span><select defaultValue={item.categoryId} name="categoryId">{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <div className="form-grid"><label><span>ชื่อเมนู</span><input defaultValue={item.name} name="name" required /></label><label><span>ราคา (บาท)</span><input defaultValue={(item.priceSatang / 100).toFixed(2)} inputMode="decimal" name="price" required /></label></div>
      <label><span>คำอธิบาย</span><input defaultValue={item.description ?? ""} name="description" /></label>
      <label><span>รหัสเมนู</span><input defaultValue={item.sku ?? ""} name="sku" /></label>
      <MenuImageFields currentUrl={item.imageUrl} editing disabled={isUpdating} />
      <MenuOptionFields initial={item.optionGroups} />
      {updateState.error ? <p className="form-error" role="alert">{updateState.error}</p> : null}
      {updateState.success ? <p className="form-success" role="status">{updateState.success}</p> : null}
      <div className="menu-edit-actions"><button className="primary-button compact" disabled={isUpdating} type="submit">{isUpdating ? "กำลังบันทึก…" : "บันทึก"}</button></div>
      </form>
    </dialog>
  );
}
