"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWorkspaceNavigation } from "@/components/workspace-navigation";

type NavigationItem = {
  href: string;
  label: string;
  group: string;
};

export function AppNavigation({
  homeHref,
  items,
  organizationName,
}: {
  homeHref: string;
  items: NavigationItem[];
  organizationName: string;
}) {
  const pathname = usePathname();
  const { open: isOpen, setOpen: setIsOpen } = useWorkspaceNavigation();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const groups = [...new Set(items.map((item) => item.group))];

  return (
    <aside className={`app-sidebar${isOpen ? " is-open" : ""}`}>
      <div className="sidebar-heading">
        <Link className="brand" href={homeHref} onClick={() => { if (window.matchMedia("(max-width: 1000px)").matches) setIsOpen(false); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sidebar-restaurant-logo" src="/restaurant-logo.png" alt="โลโก้ร้าน F.A.A" />
          <span className="brand-copy"><strong>{organizationName}</strong><small>Fun And Alcohol</small></span>
        </Link>
        {<button
          aria-controls="app-sidebar-nav"
          aria-expanded={isOpen}
          aria-label={isOpen ? "ปิดเมนู" : "เปิดเมนู"}
          className="sidebar-toggle"
          onClick={() => setIsOpen(!isOpen)}
          type="button"
        >
          <span aria-hidden="true">☰</span> เมนู
        </button>}
      </div>
      <nav aria-label="เมนูหลัก" className="sidebar-nav" id="app-sidebar-nav">
        {groups.map((group) => (
          <div className="sidebar-group" key={group}>
            <button className="sidebar-group-toggle" type="button" aria-expanded={expanded[group] ?? items.some((item) => item.group === group && (pathname === item.href || pathname.startsWith(`${item.href}/`)))} aria-controls={`sidebar-group-${groups.indexOf(group)}`} onClick={() => setExpanded((current) => ({ ...current, [group]: !(current[group] ?? items.some((item) => item.group === group && (pathname === item.href || pathname.startsWith(`${item.href}/`)))) }))}><span aria-hidden="true">{group === "ภาพรวม" ? "◷" : group === "หน้าร้าน" ? "▣" : group === "จัดการร้าน" ? "◇" : "⚙"}</span>{group === "ตั้งค่า" ? "การตั้งค่า" : group}<span className="group-chevron" aria-hidden="true">⌄</span></button>
            <div id={`sidebar-group-${groups.indexOf(group)}`} hidden={!(expanded[group] ?? items.some((item) => item.group === group && (pathname === item.href || pathname.startsWith(`${item.href}/`))))}>
            {items.filter((item) => item.group === group).map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={active ? "sidebar-link active" : "sidebar-link"}
                  href={item.href}
                  key={item.href}
                  onClick={() => { if (window.matchMedia("(max-width: 1000px)").matches) setIsOpen(false); }}
                  prefetch={false}
                >
                  <span aria-hidden="true" className="sidebar-link-mark" />
                  <span>{item.label}</span>
                  <span aria-hidden="true" className="sidebar-chevron">›</span>
                </Link>
              );
            })}
            </div>
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <span className="sidebar-footer-mark">P</span>
        <span><strong>POS@PRO</strong><small>เครื่องมือจัดการร้านอาหาร</small></span>
      </div>
    </aside>
  );
}
