"use client";
import { SuccessNotice } from "@/components/success-notice";

import { useActionState } from "react";
import { MenuImageFields } from "@/components/menu-image-fields";
import { MenuOptionFields } from "@/components/menu-option-fields";

import {
  createMenuCategory,
  createMenuItem,
  updateMenuCategory,
  type MenuState,
} from "@/app/settings/menu/actions";

const initialState: MenuState = {};

export function CategoryForm({ category }: { category?: { id: string; name: string } }) {
  const [state, formAction, isPending] = useActionState(category ? updateMenuCategory : createMenuCategory, initialState);
  return (
    <form action={formAction} className="inline-form">
      {category ? <input type="hidden" name="categoryId" value={category.id} /> : null}
      <label>
        <span>ชื่อหมวดหมู่</span>
        <input name="name" defaultValue={category?.name} maxLength={60} placeholder="เช่น อาหารจานเดียว" required />
      </label>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
      <button className="primary-button compact" disabled={isPending} type="submit">{category ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 011.4.6l3.8 3.8a2 2 0 01.6 1.4V19a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" /><path d="M17 21v-7a1 1 0 00-1-1H8a1 1 0 00-1 1v7M7 3v4a1 1 0 001 1h7" /></svg> : null}{isPending ? "กำลังบันทึก…" : category ? "บันทึก" : "เพิ่มหมวดหมู่"}</button>
    </form>
  );
}

export function MenuItemForm({ categories }: { categories: Array<{ id: string; name: string }> }) {
  const [state, formAction, isPending] = useActionState(createMenuItem, initialState);
  const hasCategories = categories.length > 0;
  return (
    <form action={formAction} className="branch-form">
      <label>
        <span>หมวดหมู่</span>
        <select disabled={!hasCategories} name="categoryId" required>
          {hasCategories ? categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>) : <option>เพิ่มหมวดหมู่ก่อน</option>}
        </select>
      </label>
      <div className="form-grid">
        <label>
          <span>ชื่อเมนู</span>
          <input disabled={!hasCategories} name="name" placeholder="เช่น ข้าวกะเพราหมู" required />
        </label>
        <label>
          <span>ราคา (บาท)</span>
          <input disabled={!hasCategories} inputMode="decimal" name="price" placeholder="89" required />
        </label>
      </div>
      <label>
        <span>คำอธิบาย</span>
        <input disabled={!hasCategories} name="description" placeholder="ไม่บังคับ" />
      </label>
      <div className="form-grid">
        <label>
          <span>รหัสเมนู</span>
          <input disabled={!hasCategories} name="sku" placeholder="KRP01 (ไม่บังคับ)" />
        </label>
      </div>
      <MenuImageFields disabled={!hasCategories || isPending} />
      <MenuOptionFields />
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <SuccessNotice message={state.success} event={state} /> : null}
      <button className="primary-button" disabled={isPending || !hasCategories} type="submit">{isPending ? "กำลังเพิ่มเมนู…" : "เพิ่มเมนู"}</button>
    </form>
  );
}
