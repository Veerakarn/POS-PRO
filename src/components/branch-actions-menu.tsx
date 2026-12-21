"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function BranchActionsMenu({ name, children }: { name: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!document.querySelector("dialog:modal") && !ref.current?.contains(event.target as Node)) ref.current?.removeAttribute("open");
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return <details ref={ref} className="branch-actions-menu"><summary aria-label={`จัดการสาขา ${name}`}>⋯</summary><div className="branch-menu-items">{children}</div></details>;
}
