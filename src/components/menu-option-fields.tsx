"use client";

import { useState } from "react";
import type { OptionGroup } from "@/lib/menu-options";

export function MenuOptionFields({ initial = [] }: { initial?: OptionGroup[] }) {
  const [groups, setGroups] = useState(() => initial.map((group) => ({
    name: group.name, required: group.required, choices: group.choices.join("\n"),
  })));
  function update(index: number, patch: Partial<(typeof groups)[number]>) {
    setGroups((current) => current.map((group, i) => i === index ? { ...group, ...patch } : group));
  }
  return <fieldset className="menu-option-fields">
    <legend>ตัวเลือกเมนู</legend>
    <p>เช่น ระดับความเผ็ด หรือระดับความหวาน เว้นว่างได้หากไม่มีตัวเลือก</p>
    <input type="hidden" name="optionGroups" value={JSON.stringify(groups.map((group) => ({
      ...group, choices: group.choices.split("\n").map((choice) => choice.trim()).filter(Boolean),
    })))} />
    {groups.map((group, index) => <div className="menu-option-group" key={index}>
      <label><span>ชื่อกลุ่มตัวเลือก</span><input required maxLength={60} value={group.name} onChange={(event) => update(index, { name: event.target.value })} placeholder="เช่น ระดับความเผ็ด" /></label>
      <label><span>ตัวเลือก (บรรทัดละ 1 ตัวเลือก)</span><textarea required value={group.choices} onChange={(event) => update(index, { choices: event.target.value })} placeholder={"ไม่เผ็ด\nเผ็ดน้อย\nเผ็ดปกติ"} /></label>
      <label><input type="checkbox" checked={group.required} onChange={(event) => update(index, { required: event.target.checked })} /> บังคับเลือก</label>
      <button className="secondary-button compact" type="button" onClick={() => setGroups((current) => current.filter((_, i) => i !== index))}>ลบกลุ่มตัวเลือก</button>
    </div>)}
    <button className="secondary-button compact" type="button" disabled={groups.length >= 6} onClick={() => setGroups((current) => [...current, { name: "", required: true, choices: "" }])}>+ เพิ่มกลุ่มตัวเลือก</button>
  </fieldset>;
}
