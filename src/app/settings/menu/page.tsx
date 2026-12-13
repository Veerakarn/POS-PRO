import "./menu.css";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { CategoryForm, MenuItemForm } from "@/components/menu-forms";
import { MenuItemEditor } from "@/components/menu-item-editor";
import { CategoryDeleteButton } from "@/components/category-delete-button";
import { AppShell } from "@/components/app-shell";
import { MenuDialog } from "@/components/menu-dialog";
import { MenuCategoryFilter } from "@/components/menu-category-filter";
import { requireOrganizationPermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatBaht } from "@/lib/demo-data";

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ q?: string; categories?: string }> }) {
  await connection();
  const user = await requireOrganizationPermission("menu.manage");
  const organization = await db.organization.findUnique({
    where: { id: user.organizationId },
    select: {
      name: true,
      branches: {
        take: 1,
        orderBy: { createdAt: "asc" },
        select: { name: true },
      },
      categories: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          name: true,
          isActive: true,
          _count: { select: { menuItems: { where: { isActive: true } } } },
        },
      },
      menuItems: {
        where: { isActive: true, category: { isActive: true } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          categoryId: true,
          name: true,
          description: true,
          priceSatang: true,
          sku: true,
          imageUrl: true,
          category: { select: { name: true } },
        },
      },
    },
  });
  if (!organization) redirect("/setup");
  const query = await searchParams;
  const q = (query.q ?? "").trim().slice(0, 100);
  const activeCategories = organization.categories.filter((category) => category.isActive);
  const selectedCategories = query.categories ? query.categories.split(",").filter((id) => activeCategories.some((category) => category.id === id)) : [];
  const categoryQuery = query.categories ? selectedCategories.join(",") || "none" : "";
  const visibleItems = organization.menuItems.filter((item) =>
    item.name.toLowerCase().includes(q.toLowerCase()) && (!query.categories || selectedCategories.includes(item.categoryId)));

  return (
    <AppShell branchName={organization.branches[0]?.name} organizationName={organization.name} userName={user.displayName}>
      <main className="branch-page menu-page menu-reference">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">เมนูกลาง</p>
            <h1>หมวดหมู่และเมนู</h1>
            <p className="page-description">เมนูชุดเดียวใช้ได้ทุกสาขา แล้วกำหนดจุดครัวหรือบาร์รายสาขาในขั้นตอนถัดไป หมวดหมู่ที่ลบสามารถกู้คืนได้</p>
          </div>
          <MenuDialog title="+ เพิ่มเมนูใหม่" primary><MenuItemForm categories={activeCategories} /></MenuDialog>
        </header>
        <p className="menu-image-credit">ภาพตัวอย่างต้มยำสำหรับเมนูที่ยังไม่มีรูป จาก <a href="https://www.phuket.net/directory/profile/green-tamarind-kitchen/" target="_blank" rel="noreferrer">Phuket.net</a> · สามารถอัปโหลดรูปอาหารของร้านแทนได้</p>
        <section className="menu-admin-grid">
          <article className="branch-panel">
            <div className="panel-heading"><div><h2>หมวดหมู่ทั้งหมด</h2></div></div>
            <div className="category-summary-list">
              {organization.categories.length ? organization.categories.map((category) => (
                <div className={category.isActive ? "category-summary" : "category-summary is-inactive"} key={category.id}>
                  <div><strong>{category.name}</strong><span>{category._count.menuItems} เมนู{category.isActive ? "" : " · ปิดใช้งาน"}</span></div>
                  <div className="menu-category-actions">{category.isActive ? <MenuDialog title="แก้ไขหมวดหมู่" trigger={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.375 2.625a1 1 0 013 3l-9.013 9.014a2 2 0 01-.853.505l-2.873.84a.5.5 0 01-.62-.62l.84-2.873a2 2 0 01.506-.852z" /></svg>}><CategoryForm category={{ id: category.id, name: category.name }} /></MenuDialog> : null}
                  <CategoryDeleteButton categoryId={category.id} categoryName={category.name} isActive={category.isActive} /></div>
                </div>
              )) : <p className="empty-state">ยังไม่มีหมวดหมู่ เริ่มเพิ่มหมวดแรกได้ด้านล่าง</p>}
            </div>
            <MenuDialog title="+ เพิ่มหมวดหมู่" primary><CategoryForm /></MenuDialog>
          </article>

        <section className="menu-admin-list">
          <div className="panel-heading"><div><p className="eyebrow">เมนูทั้งหมด</p><h2>{visibleItems.length} รายการ</h2></div></div>
          <div className="menu-list-tools">
            <form action="/settings/menu" method="get" className="menu-search-form"><input type="hidden" name="categories" value={categoryQuery} /><label className="sr-only" htmlFor="menu-search">ค้นหาชื่อเมนู</label><input id="menu-search" name="q" defaultValue={q} placeholder="ค้นหาชื่อเมนู…" maxLength={100} /><button className="secondary-button" type="submit">ค้นหา</button></form>
            <MenuCategoryFilter categories={activeCategories} selected={categoryQuery ? selectedCategories.length ? selectedCategories : ["none"] : []} query={q} />
          </div>
          {visibleItems.length ? <div className="admin-menu-grid">
            {visibleItems.map((item) => (
              <article className="admin-menu-card" key={item.id}>
                <div className="admin-menu-art">{(item.imageUrl || (item.name.includes("ต้มยำ") ? "https://cdn.phuket.net/bucket/directory/size/600/400/2016/01/100741-003.jpg" : null)) ? (
                  // External image URLs are supplied by the restaurant as well as local uploads.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img alt={item.name} src={item.imageUrl || "https://cdn.phuket.net/bucket/directory/size/600/400/2016/01/100741-003.jpg"} loading="lazy" width={360} height={180} />
                ) : "🍽️"}</div>
                <div className="menu-card-copy"><div className="menu-card-name-price"><h3>{item.name}</h3></div><div className="menu-card-meta"><small>{item.sku || "—"}</small><span>{item.category.name}</span></div>
                <div className="menu-card-price-actions"><strong>{formatBaht(item.priceSatang)}</strong><MenuItemEditor
                  categories={organization.categories.filter((category) => category.isActive).map(({ id, name }) => ({ id, name }))}
                  item={item}
                /></div>
                </div>
              </article>
            ))}
          </div> : <p className="empty-state">ไม่พบเมนูตามเงื่อนไข หรือยังไม่มีเมนูที่เปิดใช้งาน</p>}
        </section>
        </section>
      </main>
    </AppShell>
  );
}
