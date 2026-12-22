"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

const desktopNavigationQuery = "(min-width: 1280px) and (pointer: fine)";
const desktopSnapshot = () => window.matchMedia(desktopNavigationQuery).matches;
const serverDesktopSnapshot = () => false;

const NavigationContext = createContext<{ open: boolean; pinned: boolean; setOpen: (open: boolean) => void } | null>(null);
const NavigationStateContext = createContext<{ desktop: boolean; menuOpen: boolean | null; setMenuOpen: (open: boolean) => void } | null>(null);

export function PersistentNavigationProvider({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState<boolean | null>(null);
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(desktopNavigationQuery);
    const update = () => { setMenuOpen(false); notify(); };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const desktop = useSyncExternalStore(subscribe, desktopSnapshot, serverDesktopSnapshot);
  return <NavigationStateContext.Provider value={{ desktop, menuOpen, setMenuOpen }}>{children}</NavigationStateContext.Provider>;
}

export function useWorkspaceNavigation() {
  const context = useContext(NavigationContext);
  if (!context) throw new Error("Workspace navigation requires its provider");
  return context;
}

export function WorkspaceNavigation({ children }: { children: ReactNode }) {
  const isHome = usePathname() === "/";
  const navigationState = useContext(NavigationStateContext);
  if (!navigationState) throw new Error("Workspace navigation requires persistent state");
  const { menuOpen, setMenuOpen, desktop } = navigationState;
  const open = menuOpen ?? (isHome ? false : desktop);
  const [closing, setClosing] = useState(false);
  const [animateNavigation, setAnimateNavigation] = useState(false);
  const wasOpen = useRef(open);
  useEffect(() => {
    const justClosed = wasOpen.current && !open;
    wasOpen.current = open;
    const update = window.requestAnimationFrame(() => {
      if (justClosed) setClosing(true);
      if (open) setClosing(false);
    });
    if (!open) {
      const timer = window.setTimeout(() => setClosing(false), 280);
      return () => { window.cancelAnimationFrame(update); window.clearTimeout(timer); };
    }
    return () => window.cancelAnimationFrame(update);
  }, [open]);
  const setOpen = (value: boolean) => { setAnimateNavigation(true); if (!value) setClosing(true); setMenuOpen(value); };
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let saved: { x: number; y: number; position: string; top: string; left: string; width: string } | null = null;
    const restore = () => {
      if (!saved) return;
      const previous = saved;
      saved = null;
      Object.assign(document.body.style, { position: previous.position, top: previous.top, left: previous.left, width: previous.width });
      window.scrollTo({ left: previous.x, top: previous.y, behavior: "instant" });
    };
    const update = () => {
      if (!document.querySelector('dialog:modal, [role="dialog"][aria-modal="true"]')) { restore(); return; }
      if (saved) return;
      const style = document.body.style;
      saved = { x: window.scrollX, y: window.scrollY, position: style.position, top: style.top, left: style.left, width: style.width };
      Object.assign(style, { position: "fixed", top: `-${saved.y}px`, left: `-${saved.x}px`, width: "100%" });
    };
    const observer = new MutationObserver(update);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "aria-modal"] });
    update();
    return () => { observer.disconnect(); restore(); };
  }, []);
  useEffect(() => {
    if (!open || desktop) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("dialog:modal")) { setMenuOpen(false); frame.current?.querySelector<HTMLButtonElement>(".workspace-menu-toggle")?.focus(); }
      if (event.key === "Tab" && window.matchMedia("(max-width: 1000px)").matches) {
        const controls = [...(frame.current?.querySelectorAll<HTMLElement>(".app-sidebar a, .app-sidebar button") ?? [])].filter((element) => !element.closest("[inert]") && element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open, desktop, setMenuOpen]);
  useEffect(() => {
    const root = frame.current;
    if (!open || !root) return;
    const content = root.querySelector<HTMLElement>(".app-shell-content");
    if (!content) return;
    const media = window.matchMedia("(max-width: 1000px)");
    const previousOverflow = document.body.style.overflow;
    function updateOverlay() {
      if (!content) return;
      content.inert = media.matches;
      document.body.style.overflow = media.matches ? "hidden" : previousOverflow;
      if (media.matches) root?.querySelector<HTMLButtonElement>(".sidebar-close")?.focus();
    }
    updateOverlay();
    media.addEventListener("change", updateOverlay);
    return () => {
      content.inert = false;
      document.body.style.overflow = previousOverflow;
      media.removeEventListener("change", updateOverlay);
      if (media.matches) root?.querySelector<HTMLButtonElement>(".workspace-menu-toggle")?.focus();
    };
  }, [open]);
  return <NavigationContext.Provider value={{ open, pinned: false, setOpen }}><div ref={frame} className={`app-shell workspace-shell${open || closing ? " navigation-open" : ""}${open ? " navigation-expanded" : ""}${animateNavigation ? " navigation-animate" : ""}`}>
    {children}
    <button className="workspace-menu-backdrop" aria-label="ปิดเมนูด้านข้าง" type="button" tabIndex={-1} onClick={() => { setOpen(false); frame.current?.querySelector<HTMLButtonElement>(".workspace-menu-toggle")?.focus(); }} />
  </div></NavigationContext.Provider>;
}

export function WorkspaceHeaderBrand({ organizationName, branchName }: { organizationName: string; branchName: string }) {
  const { open, setOpen } = useWorkspaceNavigation();
  const pathname = usePathname();
  const pages: [string, string][] = [
    ["/dashboard", "ภาพรวมร้าน"], ["/reports", "รายงาน"], ["/audit", "ประวัติระบบ"],
    ["/pos", "เคาน์เตอร์"], ["/kitchen", "ครัวและบาร์"], ["/bar", "ครัวและบาร์"], ["/requests", "คำขอจากโต๊ะ"],
    ["/shifts", "กะและการชำระ"], ["/sales", "รายการขายและคืนเงิน"], ["/inventory/recipes", "สูตรอาหารและต้นทุน"],
    ["/inventory", "วัตถุดิบและสต็อก"], ["/settings/tables", "โต๊ะและ QR"], ["/settings/menu", "หมวดหมู่และเมนู"],
    ["/settings/promotions", "โปรโมชั่น"], ["/settings/members", "สมาชิกและสะสมแต้ม"], ["/settings/tax", "ภาษีและใบกำกับภาษี"],
    ["/settings/stations", "จุดผลิต"], ["/settings/printers", "เครื่องพิมพ์"],
    ["/settings/branches", "จัดการสาขา"], ["/settings/staff", "พนักงานและสิทธิ์"], ["/settings/readiness", "ความพร้อมของร้าน"],
  ];
  const title = pathname === "/" ? "หน้าหลัก" : pages.find(([path]) => pathname === path || pathname.startsWith(`${path}/`))?.[1] ?? "พื้นที่ทำงาน";
  return <div className="workspace-header-brand" title={`${organizationName} · ${branchName}`}>
    <button className="workspace-menu-toggle" aria-controls="app-sidebar-nav" aria-expanded={open} aria-label={open ? "ปิดเมนูหลัก" : "เปิดเมนูหลัก"} onClick={() => setOpen(!open)} type="button"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 6h18M3 12h18M3 18h18" /></svg></button>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className="topbar-restaurant-logo" src="/restaurant-logo.png" alt="โลโก้ร้าน F.A.A" width={40} height={40} />
    <div className="topbar-page-brand"><strong>F.A.A</strong><small aria-live="polite">{title}</small></div>
  </div>;
}
