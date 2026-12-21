import Link from "next/link";
import { MemberList, MemberForm } from "@/components/member-list";
import { MenuDialog } from "@/components/menu-dialog";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { MembershipSettingsDialog } from "@/components/membership-settings-dialog";
import { bangkokDateKey } from "@/lib/report-period";
import { MembershipForm } from "@/components/commerce-forms";
import { requireOrganizationPermission } from "@/lib/auth";
import { db } from "@/lib/db";

type MembershipSnapshot = { earnEveryBaht: number; pointsPerInterval: number; redemptionCapPercent: number };

function membershipSnapshot(value: unknown): MembershipSnapshot | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const snapshot = value as Record<string, unknown>;
  const { earnEveryBaht, pointsPerInterval, redemptionCapPercent } = snapshot;
  if (typeof earnEveryBaht !== "number" || typeof pointsPerInterval !== "number" || typeof redemptionCapPercent !== "number") return null;
  return { earnEveryBaht, pointsPerInterval, redemptionCapPercent };
}

function formatMembershipSnapshot(value: unknown) {
  const snapshot = membershipSnapshot(value);
  if (!snapshot) return "ยังไม่เคยตั้งค่า";
  return `ซื้อทุก ${snapshot.earnEveryBaht.toLocaleString("th-TH")} บาท ได้ ${snapshot.pointsPerInterval.toLocaleString("th-TH")} แต้ม · จำกัดแลก ${snapshot.redemptionCapPercent}% ของบิล`;
}

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  await connection();
  const user = await requireOrganizationPermission("organization.manage");
  const query = await searchParams;
  const [org, settings, members, entries, settingsHistory] = await Promise.all([
    db.organization.findUnique({ where: { id: user.organizationId }, select: { name: true, branches: { orderBy: [{ isActive: "desc" }, { createdAt: "asc" }], select: { id: true, name: true } } } }),
    db.membershipSettings.findUnique({ where: { organizationId: user.organizationId } }),
    db.customerMember.findMany({ where: { organizationId: user.organizationId }, orderBy: [{ isActive: "desc" }, { createdAt: "desc" }], take: 300, select: { id: true, name: true, phone: true, createdAt: true, isActive: true, loyaltyEntries: { orderBy: { createdAt: "desc" }, take: 10, select: { id: true, points: true, note: true, createdAt: true } } } }),
    db.loyaltyEntry.groupBy({ by: ["memberId"], where: { member: { organizationId: user.organizationId } }, _sum: { points: true } }),
    db.auditLog.findMany({ where: { organizationId: user.organizationId, action: "membership.settings_updated" }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 10, select: { id: true, before: true, after: true, createdAt: true, actor: { select: { displayName: true } } } }),
  ]);
  const selectedBranch = org?.branches.find(branch => branch.id === query.branch) ?? org?.branches[0];
  const branchFilter = selectedBranch ? { bill: { branchId: selectedBranch.id } } : {};
  const today = new Date(bangkokDateKey(new Date()) + "T00:00:00+07:00");
  const tomorrow = new Date(today.getTime() + 86400000);
  const [memberCount, earnedToday, redeemed] = await Promise.all([
    db.customerMember.count({ where: { organizationId: user.organizationId } }),
    db.loyaltyEntry.aggregate({ where: { member: { organizationId: user.organizationId }, ...branchFilter, kind: "EARN", createdAt: { gte: today, lt: tomorrow } }, _sum: { points: true } }),
    db.loyaltyEntry.aggregate({ where: { member: { organizationId: user.organizationId }, ...branchFilter, kind: "REDEEM" }, _sum: { points: true } }),
  ]);
  const metrics = [
    { label: "จำนวนสมาชิกทั้งหมด", value: `${memberCount.toLocaleString("th-TH")} ราย`, icon: "members" },
    { label: "แต้มสะสมวันนี้", value: `+${(earnedToday._sum.points ?? 0).toLocaleString("th-TH")} แต้ม`, icon: "points" },
    { label: "มูลค่าแต้มที่แลกแล้ว", value: new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(-(redeemed._sum.points ?? 0) / 100), icon: "redeemed" },
  ];
  const balance = new Map(entries.map((entry) => [entry.memberId, entry._sum.points ?? 0]));
  return <AppShell branchName={selectedBranch?.name} organizationName={org?.name} userName={user.displayName}><main className="branch-page members-page members-reference">
    <header className="dashboard-header"><div><p className="eyebrow">การจัดการสมาชิกและแต้ม</p><h1>สมาชิกและสะสมแต้ม</h1><p className="page-description">สมัครสมาชิกจากหน้าเคาน์เตอร์ ด้วยเบอร์มือถือ และสะสมแต้มอัตโนมัติเมื่อชำระบิลครบ</p></div><nav className="branch-switcher member-branch-switcher" aria-label="เลือกสาขา">{org?.branches.map(branch => <Link key={branch.id} href={`/settings/members?branch=${encodeURIComponent(branch.id)}`} className={`filter-button${selectedBranch?.id === branch.id ? " active" : ""}`}>{branch.name}</Link>)}</nav><MembershipSettingsDialog><MembershipForm defaults={{ earnEveryBaht: Math.max(1, Math.round((settings?.pointsPerHundredSatang ?? 10_000) / 100)), pointsPerInterval: settings?.pointsPerHundredBaht ?? 1, redemptionCapPercent: settings?.redemptionCapPercent ?? 50 }} />
      <section className="membership-history"><h3>ประวัติการตั้งค่าแต้ม</h3>{settingsHistory.length ? <div className="membership-history-list">{settingsHistory.map((entry) => <article key={entry.id}><small>{new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(entry.createdAt)} · {entry.actor?.displayName ?? "ผู้ใช้ที่ไม่ทราบชื่อ"}</small><p><span>ก่อน:</span> {formatMembershipSnapshot(entry.before)}</p><p><span>หลัง:</span> {formatMembershipSnapshot(entry.after)}</p></article>)}</div> : <p className="membership-history-empty">ยังไม่มีประวัติการเปลี่ยนกติกาแต้ม</p>}</section>
    </MembershipSettingsDialog><MenuDialog title="＋ เพิ่มสมาชิกใหม่" primary><MemberForm /></MenuDialog></header>
    <section className="membership-metrics" aria-label="ภาพรวมสมาชิก">
      {metrics.map((metric) => <article key={metric.icon}><div><h2>{metric.label}</h2><span className={`membership-kpi-icon ${metric.icon}`} aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {metric.icon === "members" ? <><circle cx="9" cy="8" r="3" /><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m3 10v-3a6 6 0 0 0-2-4" /></> : null}
          {metric.icon === "points" ? <><circle cx="12" cy="12" r="9" /><path d="m12 6 2 4 4 .5-3 3 .5 4-3.5-2-3.5 2 .5-4-3-3 4-.5Z" /></> : null}
          {metric.icon === "redeemed" ? <><circle cx="12" cy="12" r="9" /><path d="M10 6v12M8 8h5a2 2 0 0 1 0 4H8h5a2 2 0 0 1 0 4H8m4-10v12" /></> : null}
        </svg></span></div><strong>{metric.value}</strong></article>)}
    </section>
    <MemberList members={members.map(m=>({...m,loyaltyEntries:m.loyaltyEntries.map(entry=>({...entry,createdAt:entry.createdAt.toISOString()})),createdAt:m.createdAt.toISOString(),points:balance.get(m.id) ?? 0}))} />
  </main></AppShell>;
}
