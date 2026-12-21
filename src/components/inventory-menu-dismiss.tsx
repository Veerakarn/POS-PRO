"use client";

import { useEffect } from "react";

export function InventoryMenuDismiss() {
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;
      // Dialogs belong to the menu but render above the page.
      if (document.querySelector("dialog:modal")) return;
      document.querySelectorAll<HTMLDetailsElement>(".inventory-reference .ingredient-card > details[open]").forEach(menu => {
        if (!menu.contains(event.target as Node)) menu.open = false;
      });
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  return null;
}
