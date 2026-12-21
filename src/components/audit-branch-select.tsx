"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export function AuditBranchSelect({ value, branches }: { value: string; branches: { id: string; name: string }[] }) {
  const [selected, setSelected] = useState(value);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const options = [{ id: "all", name: "ทุกสาขา" }, ...branches];

  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  useEffect(() => {
    if (open) root.current?.querySelector<HTMLButtonElement>('[role="option"][aria-selected="true"]')?.focus();
  }, [open]);

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current?.focus(); return; }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (!open) { setOpen(true); return; }
    const buttons = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []);
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (current + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next]?.focus();
  }

  return <div className="audit-branch-select" ref={root} onKeyDown={handleKey} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
    <input type="hidden" name="branch" value={selected} />
    <button className="audit-branch-trigger" type="button" ref={trigger} aria-label={`สาขา: ${options.find((option) => option.id === selected)?.name ?? "ทุกสาขา"}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
      <span>{options.find((option) => option.id === selected)?.name ?? "ทุกสาขา"}</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    <div className={`audit-branch-options${open ? " is-open" : ""}`} id={listId} role="listbox" aria-label="เลือกสาขา" aria-hidden={!open} inert={!open}>
      {options.map((option) => <button role="option" aria-selected={selected === option.id} key={option.id} tabIndex={-1} type="button" onClick={() => { setSelected(option.id); setOpen(false); trigger.current?.focus(); }}>{option.name}{selected === option.id ? <span aria-hidden="true">✓</span> : null}</button>)}
    </div>
  </div>;
}
