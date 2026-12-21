"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { OptionGroup, OptionSelections } from "@/lib/menu-options";

export function OrderItemOptions({ name, groups, initialSelections = {}, initialNote = "", onSave, onClose }: {
  name: string;
  groups: OptionGroup[];
  initialSelections?: OptionSelections;
  initialNote?: string;
  onSave: (selections: OptionSelections, note: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [selections, setSelections] = useState(initialSelections);
  const [note, setNote] = useState(initialNote);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  const complete = groups.every((group) => !group.required || group.choices.includes(selections[group.name]));
  return <dialog ref={dialog} className="customer-dialog" aria-labelledby={titleId} onCancel={onClose}>
    <h2 id={titleId}>{name}</h2>
    <p className="customer-muted">เลือกตัวเลือกและเพิ่มหมายเหตุสำหรับรายการนี้</p>
    <form className="order-item-options" onSubmit={(event) => { event.preventDefault(); if (complete) onSave(selections, note.trim()); }}>
      {groups.map((group) => <fieldset key={group.name}>
        <legend>{group.name}{group.required ? " (จำเป็น)" : ""}</legend>
        {!group.required ? <label><input type="radio" name={group.name} checked={!selections[group.name]} onChange={() => setSelections((current) => ({ ...current, [group.name]: "" }))} /> ไม่ระบุ</label> : null}
        {group.choices.map((choice) => <label key={choice}><input type="radio" name={group.name} checked={selections[group.name] === choice} onChange={() => setSelections((current) => ({ ...current, [group.name]: choice }))} /> {choice}</label>)}
      </fieldset>)}
      <label>หมายเหตุถึงครัว<textarea maxLength={200} value={note} onChange={(event) => setNote(event.target.value)} placeholder="เช่น ไม่ใส่ผัก แยกน้ำจิ้ม" /></label>
      <div className="customer-dialog-actions"><button className="secondary-button" type="button" onClick={onClose}>ยกเลิก</button><button className="primary-button" disabled={!complete} type="submit">บันทึกรายการ</button></div>
    </form>
  </dialog>;
}
