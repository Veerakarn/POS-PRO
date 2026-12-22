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
    <aside className={`app-sidebar${isOpen ? " is-open" : ""}`} aria-hidden={!isOpen} inert={!isOpen}>
      <div className="sidebar-heading">
        <Link className="brand" href={homeHref} onClick={() => { if (window.matchMedia("(max-width: 1000px)").matches) setIsOpen(false); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sidebar-restaurant-logo" src="/restaurant-logo.png" alt="โลโก้ร้าน F.A.A" />
          <span className="brand-copy"><strong>F.A.A</strong><small>Fun And Alcohol</small></span>
        </Link>
        <button className="sidebar-close" type="button" aria-label="ปิดเมนูหลัก" onClick={() => setIsOpen(false)}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <nav aria-label="เมนูหลัก" className="sidebar-nav" id="app-sidebar-nav">
        {groups.map((group) => {
          const isExpanded = expanded[group] ?? items.some((item) => item.group === group && (pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.label === "ครัวและบาร์" && (pathname.startsWith("/bar") || pathname.startsWith("/kitchen")))));
          return (
          <div className="sidebar-group" key={group}>
            <button className="sidebar-group-toggle" type="button" aria-expanded={expanded[group] ?? items.some((item) => item.group === group && (pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.label === "ครัวและบาร์" && (pathname.startsWith("/bar") || pathname.startsWith("/kitchen")))))} aria-controls={`sidebar-group-${groups.indexOf(group)}`} onClick={() => setExpanded((current) => ({ ...current, [group]: !(current[group] ?? items.some((item) => item.group === group && (pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.label === "ครัวและบาร์" && (pathname.startsWith("/bar") || pathname.startsWith("/kitchen")))))) }))}><SidebarGroupIcon group={group} />{group === "ตั้งค่า" ? "การตั้งค่า" : group}<svg className="group-chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></button>
            <div id={`sidebar-group-${groups.indexOf(group)}`} className="sidebar-group-content" data-expanded={isExpanded} aria-hidden={!isExpanded} inert={!isExpanded}><div className="sidebar-group-content-inner">
            {items.filter((item) => item.group === group).map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.label === "ครัวและบาร์" && (pathname.startsWith("/bar") || pathname.startsWith("/kitchen")));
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
            </div></div>
          </div>
        ); })}
      </nav>
      <div className="sidebar-footer">
        <span className="sidebar-footer-mark">P</span>
        <span><strong>POS@PRO</strong><small>เครื่องมือจัดการร้านอาหาร</small></span>
      </div>
    </aside>
  );
}

function SidebarGroupIcon({ group }: { group: string }) {
  if (group === "ภาพรวม") return <svg className="sidebar-group-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 00-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 001 1z" />
    <path d="M21.21 15.89A10 10 0 118 2.83" />
  </svg>;

  const paths: Record<string, string> = {
    "ภาพรวม": "M12 3v9h9 M9 3.5A9 9 0 1 0 20.5 15 M15 3.5a9 9 0 0 1 5.5 5.5H15V3.5Z",
    "หน้าร้าน": "M4 7h16v14H4V7Z M4 11h16 M8 7V4h8v3",
    "จัดการร้าน": "m12 3 9 5v8l-9 5-9-5V8l9-5Z M3 8l9 5 9-5 M12 13v8 M7.5 5.5l9 5",
    "ตั้งค่า": "m9 3-.6 2.1-1.8 1L4.5 6.6 3 9l1.6 1.6v2.8L3 15l1.5 2.4 2.1-.5 1.8 1L9 20h3l.6-2.1 1.8-1 2.1.5L18 15l-1.6-1.6v-2.8L18 9l-1.5-2.4-2.1.5-1.8-1L12 3H9Z M13.5 11.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  };
  return <svg className="sidebar-group-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[group] ?? paths["ตั้งค่า"]} /></svg>;
}
