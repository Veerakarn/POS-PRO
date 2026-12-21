"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { submitCounterOrder } from "@/app/pos/actions";
import { PosIcon } from "@/components/pos-icon";

export type CounterAddMenuItem = {
  id: string;
  name: string;
  description: string | null;
  priceSatang: number;
  imageUrl: string | null;
  category: string;
};

type CartItem = CounterAddMenuItem & { quantity: number };

const counterMenuCategories = ["ทั้งหมด", "โปรโมชั่น", "อาหารจานเดียว", "เมนูทานเล่น", "เมนูยำ", "เมนูทอด", "เมนูผัด", "เมนูย่าง", "เมนูต้ม", "ข้าว", "เครื่องดื่ม"];

function counterMenuCategory(item: CounterAddMenuItem) {
  const category = item.category.trim();
  if (counterMenuCategories.includes(category)) return category;
  if (/โปรโม/.test(category)) return "โปรโมชั่น";
  if (/เครื่องดื่ม|^น้ำ$/.test(category)) return "เครื่องดื่ม";
  if (/ทานเล่น|ของหวาน|กับแกล้ม|อีสาน/.test(category)) return "เมนูทานเล่น";
  if (/ยำ/.test(category)) return "เมนูยำ";
  if (/ทอด/.test(category)) return "เมนูทอด";
  if (/นึ่ง|ย่าง/.test(category)) return "เมนูย่าง";
  if (/ต้ม|แกง/.test(category)) return "เมนูต้ม";
  if (/ผัด/.test(category)) return "เมนูผัด";
  return "อาหารจานเดียว";
}

function formatBaht(satang: number) {
  return new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(satang / 100);
}

function createIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function CounterAddItemsClient({
  branchId,
  branchName,
  menuItems: sourceMenuItems,
  restaurantName,
  tableId,
  tableName,
}: {
  branchId: string;
  branchName: string;
  menuItems: CounterAddMenuItem[];
  restaurantName: string;
  tableId: string;
  tableName: string;
}) {
  const router = useRouter();
  const confirmDialog = useRef<HTMLDialogElement>(null);
  const confirmTitleId = useId();
  const [confirmation, setConfirmation] = useState<{ type: "remove"; id: string; name: string } | { type: "send" } | null>(null);
  useEffect(() => {
    const dialog = confirmDialog.current;
    if (confirmation && dialog && !dialog.open) dialog.showModal();
    if (!confirmation && dialog?.open) dialog.close();
  }, [confirmation]);
  const [category, setCategory] = useState("ทั้งหมด");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [feedback, setFeedback] = useState("");
  const [idempotencyKey] = useState(createIdempotencyKey);
  const [isPending, startTransition] = useTransition();
  const menuItems = useMemo(() => sourceMenuItems.map((item) => ({ ...item, category: counterMenuCategory(item) })), [sourceMenuItems]);
  const categories = counterMenuCategories;
  const categoryNav = useRef<HTMLElement>(null);
  const [categoryIndicator, setCategoryIndicator] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  useEffect(() => {
    const nav = categoryNav.current;
    if (!nav) return;
    function updateIndicator() {
      const selected = nav!.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
      if (selected) setCategoryIndicator({ left: selected.offsetLeft, top: selected.offsetTop, width: selected.offsetWidth, height: selected.offsetHeight });
    }
    updateIndicator();
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(nav);
    nav.querySelectorAll("button").forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [category]);
  const visibleMenuItems = useMemo(() => menuItems.filter((item) => (category === "ทั้งหมด" || item.category === category) && `${item.name} ${item.description ?? ""} ${item.category}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())), [category, menuItems, search]);
  const cartTotal = cart.reduce((total, item) => total + item.priceSatang * item.quantity, 0);
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);

  function addItem(item: CounterAddMenuItem) {
    const existing = cart.find((line) => line.id === item.id);
    if (!existing && cart.length >= 30) {
      setFeedback("เลือกได้ไม่เกิน 30 เมนูต่อออเดอร์");
      return;
    }
    if (existing && existing.quantity >= 20) {
      setFeedback(`เพิ่ม ${item.name} ได้ไม่เกิน 20 รายการ`);
      return;
    }
    setFeedback("");
    setCart(existing
      ? cart.map((line) => line.id === item.id ? { ...line, quantity: line.quantity + 1 } : line)
      : [...cart, { ...item, quantity: 1 }]);
  }

  function changeQuantity(itemId: string, delta: number) {
    const item = cart.find((line) => line.id === itemId);
    if (isPending || !item || (delta > 0 && item.quantity >= 20)) return;
    if (delta < 0 && item.quantity === 1) {
      setConfirmation({ type: "remove", id: item.id, name: item.name });
      return;
    }
    setCart((current) => current
      .map((item) => item.id === itemId ? { ...item, quantity: item.quantity + delta } : item)
      .filter((item) => item.quantity > 0));
  }

  function sendOrder() {
    if (!cart.length || isPending) return;
    setFeedback("");
    startTransition(async () => {
      try {
        const result = await submitCounterOrder({
          branchId,
          tableId,
          idempotencyKey,
          items: cart.map((item) => ({ menuItemId: item.id, quantity: item.quantity })),
        });
        if (result.error) {
          setFeedback(result.error);
          return;
        }
        router.replace(`/pos/${branchId}?table=${encodeURIComponent(tableId)}`);
        router.refresh();
      } catch {
        setFeedback("ส่งออเดอร์ไม่สำเร็จ กรุณาลองอีกครั้ง");
      }
    });
  }

  return (
    <main className="counter-add-items-page counter-add-reference">
      <header className="counter-add-items-header">
        <h1>เพิ่มรายการ</h1>
        <Link className="primary-button counter-return-button" href={`/pos/${branchId}?table=${encodeURIComponent(tableId)}`}><PosIcon name="tables" /> เคาน์เตอร์</Link>
        <span className="sr-only">{restaurantName} · {branchName}</span>
      </header>
          <nav className="counter-add-category-row" aria-label="หมวดหมู่เมนู" ref={categoryNav}>
            {categoryIndicator ? <span aria-hidden="true" className="counter-category-indicator" style={{ transform: `translate(${categoryIndicator.left}px, ${categoryIndicator.top}px)`, width: categoryIndicator.width, height: categoryIndicator.height }} /> : null}
            {categories.map((name) => <button aria-pressed={category === name} className={category === name ? "filter-button active" : "filter-button"} key={name} onClick={() => setCategory(name)} type="button">{name}<span>{name === "ทั้งหมด" ? menuItems.length : menuItems.filter((item) => item.category === name).length}</span></button>)}
          </nav>
      <div className="counter-add-items-layout">
        <section className="counter-add-menu-panel" aria-label="เมนูอาหาร">
          <div className="counter-menu-toolbar"><div><h2>{category}</h2><span>{visibleMenuItems.length} รายการ</span></div><label className="pos-search"><PosIcon name="search" /><input type="search" aria-label="ค้นหาเมนู" placeholder="ค้นหาชื่อเมนู…" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>

          {visibleMenuItems.length ? <div className="counter-add-menu-grid" key={category}>
            {visibleMenuItems.map((item) => (
              <button aria-label={`เพิ่ม ${item.name}`} className={`counter-add-menu-item${cart.some((line) => line.id === item.id) ? " in-cart" : ""}`} key={item.id} onClick={() => addItem(item)} disabled={isPending} type="button">
                {item.imageUrl ? <Image alt="" height={160} src={item.imageUrl} unoptimized width={260} /> : <span className={`counter-add-menu-placeholder menu-tone-${categories.indexOf(item.category) % 4}`} aria-hidden="true"><PosIcon name="food" /><small>{item.category}</small></span>}
                {cart.some((line) => line.id === item.id) ? <span className="counter-menu-selected"><span aria-hidden="true">✓</span> {cart.find((line) => line.id === item.id)?.quantity} ในออเดอร์</span> : null}
                <span className="counter-add-menu-copy"><small>{item.category}</small><strong>{item.name}</strong>{item.description ? <span>{item.description}</span> : null}<b>{formatBaht(item.priceSatang)}</b></span>
                <span className="counter-add-menu-plus" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></span>
              </button>
            ))}
          </div> : <div className="pos-table-empty"><PosIcon name="food" /><h3>{menuItems.length ? "ไม่พบเมนูที่ค้นหา" : "ยังไม่มีเมนูที่พร้อมขาย"}</h3>{menuItems.length ? <button type="button" className="secondary-button" onClick={() => { setSearch(""); setCategory("ทั้งหมด"); }}>ดูเมนูทั้งหมด</button> : <p>เพิ่มเมนูที่พร้อมขายก่อนเริ่มรับออเดอร์</p>}</div>}
        </section>
        <aside className="counter-add-cart-panel" aria-label="สรุปออเดอร์ใหม่" aria-busy={isPending}>
          <div className="panel-heading"><div><p className="eyebrow">รายการอาหาร</p><h2><PosIcon name="receipt" />{tableName}</h2></div><span className="counter-cart-count" aria-live="polite">{itemCount} รายการ</span></div>
          {cart.length ? <div className="counter-add-cart-list">
            {cart.map((item) => <article className="counter-add-cart-item" key={item.id}>{item.imageUrl ? <Image className="counter-cart-thumbnail" src={item.imageUrl} alt="" width={56} height={56} unoptimized /> : <span className="counter-cart-thumbnail counter-cart-thumbnail-empty" aria-hidden="true"><PosIcon name="food" /></span>}<div><strong>{item.name}</strong><small>{formatBaht(item.priceSatang)}</small></div><div className="counter-add-quantity"><button aria-label={`ลดจำนวน ${item.name}`} disabled={isPending} onClick={() => changeQuantity(item.id, -1)} type="button">−</button><span>{item.quantity}</span><button aria-label={`เพิ่มจำนวน ${item.name}`} disabled={isPending || item.quantity >= 20} onClick={() => changeQuantity(item.id, 1)} type="button">+</button></div></article>)}
          </div> : <div className="counter-add-cart-empty"><PosIcon name="receipt" /><strong>เริ่มออเดอร์ใหม่</strong><p>แตะเมนูที่ต้องการ<br />รายการอาหารจะแสดงที่นี่</p></div>}
          <div className="counter-cart-footer">
          <div className="counter-add-cart-total"><span>ยอดรวม</span><strong>{formatBaht(cartTotal)}</strong></div>
          {feedback ? <p className="form-error" role="alert">{feedback}</p> : null}
          <button className="primary-button" disabled={isPending || !cart.length} onClick={() => setConfirmation({ type: "send" })} type="button">{isPending ? "กำลังส่งออเดอร์…" : <>ส่งออเดอร์</>}</button>
          <p>ตรวจรายการให้ครบก่อนส่งเข้าครัว</p>
          </div>
        </aside>
      </div>
      <dialog ref={confirmDialog} className={`counter-cart-confirm ${confirmation?.type === "remove" ? "is-danger" : "is-success"}`} aria-labelledby={confirmTitleId} onCancel={() => setConfirmation(null)}>
        <div className="counter-confirm-icon" aria-hidden="true">{confirmation?.type === "remove" ? "!" : "✓"}</div>
        <h2 id={confirmTitleId}>{confirmation?.type === "remove" ? "ยืนยันลบรายการ" : "ยืนยันส่งออเดอร์"}</h2>
        <p>{confirmation?.type === "remove" ? `ยืนยันลบรายการ “${confirmation.name}” ใช่หรือไม่?` : "ยืนยันส่งออเดอร์ทั้งหมดเข้าครัว/บาร์ ใช่หรือไม่?"}</p>
        <div className="counter-confirm-actions">
          <button className="secondary-button" type="button" autoFocus onClick={() => setConfirmation(null)}>ยกเลิก</button>
          <button className={confirmation?.type === "remove" ? "danger-button" : "primary-button"} disabled={isPending} type="button" onClick={() => {
            if (confirmation?.type === "remove") setCart((current) => current.filter((item) => item.id !== confirmation.id));
            else if (confirmation?.type === "send") sendOrder();
            setConfirmation(null);
          }}>ยืนยัน</button>
        </div>
      </dialog>
    </main>
  );
}
