import Link from "next/link";
import "./stations.css";
import { StationActionIcon } from "@/components/station-action-icon";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { AppShell } from "@/components/app-shell";
import { MenuDialog } from "@/components/menu-dialog";
import { DeleteStationResource, StationCardMenu, StationRouteManagement } from "@/components/station-route-management";
import { StationForm } from "@/components/station-forms";
import { requireOrganizationPermission } from "@/lib/auth";
import { db } from "@/lib/db";

function stationKindLabel(kind: string) {
  if (kind === "KITCHEN") return "ครัว";
  if (kind === "BAR") return "บาร์เครื่องดื่ม";
  if (kind === "SERVICE") return "จุดบริการ";
  return "อื่น ๆ";
}

export default async function StationsPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  await connection();
  const [user, { branch: requestedBranchId }] = await Promise.all([requireOrganizationPermission("menu.manage"), searchParams]);
  const organization = await db.organization.findUnique({
    where: { id: user.organizationId },
    select: {
      name: true,
      branches: {
        orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          code: true,
          stations: {
            where: { isActive: true },
            orderBy: { name: "asc" },
            select: {
              id: true,
              name: true,
              kind: true,
              menuRoutes: {
                orderBy: { menuItem: { name: "asc" } },
                select: { id: true, menuItemId: true, menuItem: { select: { name: true, category: { select: { name: true } } } } },
              },
            },
          },
        },
      },
      menuItems: {
        where: { isActive: true, category: { isActive: true } },
        orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
        select: { id: true, name: true, category: { select: { name: true } } },
      },
    },
  });
  if (!organization) redirect("/setup");
  const selectedBranch = organization.branches.find((branch) => branch.id === requestedBranchId) ?? organization.branches[0];
  if (!selectedBranch) redirect("/settings/branches");

  return (
    <AppShell branchName={selectedBranch.name} organizationName={organization.name} userName={user.displayName}>
      <main className="branch-page stations-page stations-reference">
        <header className="dashboard-header">        {organization.branches.length > 1 ? <nav className="branch-switcher" aria-label="เลือกสาขา">{organization.branches.map((branch) => <Link className={branch.id === selectedBranch.id ? "filter-button active" : "filter-button"} href={`/settings/stations?branch=${encodeURIComponent(branch.id)}`} key={branch.id}>{branch.name}</Link>)}</nav> : null}
          <div>
            <p className="eyebrow">จุดผลิตและเส้นทางเมนู</p>
            <h1>ครัว บาร์ และเส้นทางเมนู</h1>
            <p className="page-description">เพิ่มจุดผลิตได้ตามจริงของแต่ละสาขา แล้วกำหนดว่าเมนูใดต้องส่งไปจุดใด</p>
          </div>
          <div className="station-row-actions station-header-actions"><MenuDialog title="+ เพิ่มจุดผลิต" primary><p>จุดผลิตหนึ่งจุดรับหลายเมนูได้ และเมนูหนึ่งรายการส่งได้มากกว่าหนึ่งจุด</p><StationForm branches={[selectedBranch]} selectedBranchId={selectedBranch.id} /></MenuDialog></div>
        </header>



        <section className="branch-layout station-settings-layout">
          <article className="branch-panel">
            <div className="panel-heading"><div><p className="eyebrow">จุดผลิตของ {selectedBranch.name}</p><h2>{selectedBranch.stations.length} จุด</h2></div></div>
            {selectedBranch.stations.length ? <div className="station-list">
              {selectedBranch.stations.map((station) => (
                <article className="station-card" key={station.id}>
                  <div><span className={`station-card-icon ${station.kind.toLowerCase()}`} aria-hidden="true"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">{station.kind === "BAR" ? <path d="M5 7h14l-2 14H7L5 7 M4 7h16 M13 7l2-5h4" /> : <path d="M3 12h15a7.5 7.5 0 0 1-15 0 M18 12l5-4 M7 3v4 M12 2v5" />}</svg></span><span className={`station-kind ${station.kind.toLowerCase()}`}>{station.kind === "KITCHEN" ? "อาหาร" : station.kind === "BAR" ? "เครื่องดื่ม" : stationKindLabel(station.kind)}</span><h3>{station.name}</h3><small className="station-menu-count">{station.menuRoutes.length} เมนู</small></div>
                  <StationCardMenu><MenuDialog title="แก้ไขจุดผลิต" trigger={<><StationActionIcon kind="pen" />แก้ไขจุดผลิต</>}><StationForm branches={[selectedBranch]} selectedBranchId={selectedBranch.id} station={station} /></MenuDialog><DeleteStationResource id={station.id} name={station.name} station /></StationCardMenu>
                  <p>{station.menuRoutes.length ? "ตัวอย่างเมนู: " + station.menuRoutes.slice(0, 3).map((route) => route.menuItem.name).join(", ") : "ยังไม่มีเมนูส่งมาที่จุดนี้"}</p>
                </article>
              ))}
            </div> : <p className="empty-state">ยังไม่มีจุดผลิต เพิ่มครัวหรือบาร์แรกของสาขาได้ด้วยปุ่ม “เพิ่มจุดผลิต”</p>}
          </article>

        </section>

        <section className="station-routing-panel">
          <div className="panel-heading"><div><p className="eyebrow">เส้นทางเมนู</p><h2>กำหนดเมนูไปยังจุดผลิต</h2></div></div>
          <StationRouteManagement
            key={selectedBranch.id}
            stations={selectedBranch.stations}
            menuItems={organization.menuItems.map((item) => ({ id: item.id, name: item.name, category: item.category.name }))}
            routes={selectedBranch.stations.flatMap((station) => station.menuRoutes.map((route) => ({ id: route.id, stationId: station.id, menuItemId: route.menuItemId, name: route.menuItem.name, category: route.menuItem.category.name })))}
          />
        </section>
      </main>
    </AppShell>
  );
}
