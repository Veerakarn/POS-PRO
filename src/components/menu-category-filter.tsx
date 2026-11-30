"use client";

import { useState } from "react";
import { MenuDialog } from "@/components/menu-dialog";

export function MenuCategoryFilter({ categories, selected, query }: {
  categories: { id: string; name: string }[]; selected: string[]; query: string;
}) {
  const [checked, setChecked] = useState(selected);
  const all = checked.length === 0;
  return <MenuDialog title="ตัวกรอง">
    <form action="/settings/menu" method="get">
      <input name="q" type="hidden" value={query} />
      <input name="categories" type="hidden" value={checked.join(",")} />
      <fieldset className="audit-category-options"><legend>หมวดหมู่เมนู</legend>
        <label><input type="checkbox" checked={all} onChange={(event) => setChecked(event.target.checked ? [] : ["none"])} />ทั้งหมด</label>
        {categories.map((category) => <label key={category.id}><input type="checkbox" checked={all || checked.includes(category.id)} onChange={(event) => {
          const current = all ? categories.map((item) => item.id) : checked.filter((id) => id !== "none");
          const next = event.target.checked ? [...current, category.id] : current.filter((id) => id !== category.id);
          setChecked(next.length ? next : ["none"]);
        }} />{category.name}</label>)}
      </fieldset>
      <div className="audit-filter-actions"><button className="secondary-button" type="button" onClick={() => setChecked([])}>ล้างค่า</button><button className="primary-button" type="submit">ใช้ตัวกรอง</button></div>
    </form>
  </MenuDialog>;
}
