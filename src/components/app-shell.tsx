import type { ReactNode } from "react";

import { AccountMenu } from "@/components/account-menu";
import { WorkspaceHeaderBrand, WorkspaceNavigation } from "@/components/workspace-navigation";
import { AppNavigation } from "@/components/app-navigation";
import { defaultLandingRoute, getCurrentUser } from "@/lib/auth";
import { userHasPermission } from "@/lib/authorization";

const navigation = [
  { href: "/dashboard", label: "ภาพรวมร้าน", permission: "report.view", group: "ภาพรวม" },
  { href: "/reports", label: "รายงาน", permission: "report.view", group: "ภาพรวม" },
  { href: "/audit", label: "ประวัติระบบ", permission: "report.view", group: "ภาพรวม" },
  { href: "/pos", label: "เคาน์เตอร์", permission: "pos.use", group: "หน้าร้าน" },
  { href: "/kitchen", label: "ครัวและบาร์", permission: "kitchen.view", group: "หน้าร้าน" },
  { href: "/bar", label: "บาร์", permission: "bar.view", group: "หน้าร้าน" },
  { href: "/requests", label: "คำขอจากโต๊ะ", permission: "service.manage", group: "หน้าร้าน" },
  { href: "/shifts", label: "กะและการชำระ", permission: "cashshift.operate", group: "หน้าร้าน" },
  { href: "/sales", label: "รายงานขายและคืนเงิน", permission: "sales.view", group: "หน้าร้าน" },
  { href: "/inventory", label: "วัตถุดิบและสต็อก", permission: "inventory.manage", group: "จัดการร้าน" },
  { href: "/settings/tables", label: "โต๊ะและ QR", permission: "table.manage", group: "จัดการร้าน" },
  { href: "/settings/menu", label: "หมวดหมู่และเมนู", permission: "menu.manage", group: "จัดการร้าน" },
  { href: "/settings/promotions", label: "โปรโมชั่น", permission: "organization.manage", group: "จัดการร้าน" },
  { href: "/settings/members", label: "สมาชิกและสะสมแต้ม", permission: "organization.manage", group: "จัดการร้าน" },
  { href: "/settings/tax", label: "ภาษีและใบกำกับภาษี", permission: "payment.configure", group: "จัดการร้าน" },
  { href: "/settings/stations", label: "จุดผลิตและเส้นทางเมนู", permission: "menu.manage", group: "ตั้งค่า" },
  { href: "/settings/printers", label: "เครื่องพิมพ์และคิวงาน", permission: "printer.manage", group: "ตั้งค่า" },
  { href: "/settings/branches", label: "จัดการสาขา", permission: "branch.manage", group: "ตั้งค่า" },
  { href: "/settings/staff", label: "พนักงานและสิทธิ์", permission: "user.manage", group: "ตั้งค่า" },
  { href: "/settings/readiness", label: "ความพร้อมของร้าน", permission: "organization.manage", group: "ตั้งค่า" },
];

export async function AppShell({
  children,
  branchName = "ยังไม่ได้เลือกสาขา",
  organizationName = "POS@PRO",
  userName,
}: {
  children: ReactNode;
  branchName?: string;
  organizationName?: string;
  userName?: string;
}) {
  const currentUser = await getCurrentUser();
  const allowedNavigation = currentUser
    ? navigation.filter((item) =>
        userHasPermission(currentUser.roleAssignments, item.permission),
      )
    : [];
  const combinedNavigation = allowedNavigation.filter((item) => item.href !== "/bar");
  if (!combinedNavigation.some((item) => item.href === "/kitchen") && allowedNavigation.some((item) => item.href === "/bar")) combinedNavigation.splice(3, 0, { ...navigation.find((item) => item.href === "/bar")!, label: "ครัวและบาร์" });
  const resolvedUserName = currentUser?.displayName ?? userName;

  return (
    <WorkspaceNavigation>
      <AppNavigation homeHref={currentUser ? defaultLandingRoute(currentUser) : "/"} items={combinedNavigation} organizationName={organizationName} />
      <div className="app-shell-content">
        <header className="topbar">
          <WorkspaceHeaderBrand organizationName={organizationName} branchName={branchName} />
          <div className="topbar-context">
            <span>พื้นที่ทำงาน</span>
            <strong><span aria-hidden="true" className="topbar-status-dot" />สาขา {branchName}</strong>
          </div>
          {currentUser ? (
            <AccountMenu account={{ displayName: currentUser.displayName, email: currentUser.email, avatarData: currentUser.avatarData }} />
          ) : resolvedUserName ? <span className="user-chip">{resolvedUserName}</span> : null}
        </header>
        {children}
      </div>
    </WorkspaceNavigation>
  );
}
