"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";

import { requestQrService, submitQrOrder } from "@/app/q/actions";
import { formatBaht } from "@/lib/demo-data";
import { CustomerOrderProgress } from "@/components/customer-order-progress";
import { OrderItemOptions } from "@/components/order-item-options";
import type { OptionGroup, OptionSelections } from "@/lib/menu-options";

export type OrderingMenuItem = {
  id: string;
  category: string;
  name: string;
  description: string | null;
  priceSatang: number;
  imageUrl: string | null;
  optionGroups: OptionGroup[];
};

type CatalogItem = OrderingMenuItem & { accent: string; emoji: string };
type CartLine = CatalogItem & { lineKey: string; quantity: number; selections: OptionSelections; note: string };

const menuAccents = ["coral", "orange", "red", "green", "lime", "brown", "amber", "pink", "yellow"];

export type OrderingContext = {
  branchSlug: string;
  branchCode: string;
  qrSecret: string;
  sessionNonce: string;
};

function createIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

type OrderingClientProps = {
  tableCode: string;
  tableName?: string;
  restaurantName?: string;
  branchName?: string;
  menuItems: OrderingMenuItem[];
  orderingContext?: OrderingContext;
};

export function OrderingClient(props: OrderingClientProps) {
  const context = props.orderingContext;
  const scope = context
    ? JSON.stringify([context.branchSlug, context.branchCode, props.tableCode, context.sessionNonce])
    : "demo";
  return <OrderingClientContent key={scope} {...props} cartStorageKey={context ? `qr-cart:v1:${scope}` : null} />;
}

function OrderingClientContent({
  tableCode,
  tableName,
  restaurantName,
  branchName,
  menuItems,
  orderingContext,
  cartStorageKey,
}: OrderingClientProps & { cartStorageKey: string | null }) {
  const [category, setCategory] = useState("ทั้งหมด");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileSearchInput = useRef<HTMLInputElement>(null);
  const [isPopupOpen, setPopupOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [popup, setPopup] = useState<"service" | "history" | "confirm">("service");
  const [reason, setReason] = useState("ขอเช็กบิล");
  const dialog = useRef<HTMLDialogElement>(null);
  const cartDialog = useRef<HTMLDialogElement>(null);
  const removeDialog = useRef<HTMLDialogElement>(null);
  const returnToCart = useRef(false);
  const cartTitleId = useId();
  const removeTitleId = useId();
  const titleId = useId();
  function openPopup(kind: typeof popup) { setOrderError(null); setPopup(kind); setPopupOpen(true); dialog.current?.showModal(); }
  function dismissPopup() {
    dialog.current?.close();
    if (popup === "confirm" && returnToCart.current) {
      returnToCart.current = false;
      cartDialog.current?.showModal();
    }
  }
  const [cart, setCart] = useState<CartLine[]>([]);
  const [pendingRemoval, setPendingRemoval] = useState<CartLine | null>(null);
  const [editingItem, setEditingItem] = useState<{ item: CatalogItem; line?: CartLine } | null>(null);
  const [cartRestored, setCartRestored] = useState(false);
  const restorationStarted = useRef(false);
  const [notice, setNotice] = useState<string | null>(null);
  const successDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (notice && !successDialog.current?.open) successDialog.current?.showModal();
  }, [notice]);
  const categoryRail = useRef<HTMLElement>(null);
  const [categoryHighlight, setCategoryHighlight] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const [isSubmitting, startTransition] = useTransition();
  const [isRequestingService, startServiceTransition] = useTransition();
  const catalog = menuItems.map((item, index) => ({
      ...item,
      accent: menuAccents[index % menuAccents.length],
      emoji: "🍽️",
    }));
  const categories = useMemo(() => ["ทั้งหมด", ...Array.from(new Set(menuItems.map((item) => item.category)))], [menuItems]);
  useEffect(() => {
    const rail = categoryRail.current;
    if (!rail) return;
    function measure() {
      const active = rail!.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
      if (active) setCategoryHighlight({ left: active.offsetLeft, top: active.offsetTop, width: active.offsetWidth, height: active.offsetHeight });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    rail.querySelectorAll("button").forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [category, categories]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || restorationStarted.current) return;
      restorationStarted.current = true;
      if (cartStorageKey && menuItems) {
        try {
          const saved = JSON.parse(sessionStorage.getItem(cartStorageKey) ?? "null");
          if (saved && Array.isArray(saved.items) && typeof saved.idempotencyKey === "string" && saved.idempotencyKey.length <= 100 && saved.idempotencyKey.length > 0) {
            const restored: CartLine[] = [];
            for (const entry of saved.items.slice(0, 30)) {
              if (!entry || typeof entry.id !== "string" || !Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 20) continue;
              const item = menuItems.find((candidate) => candidate.id === entry.id);
              if (item) restored.push({
                ...item, accent: menuAccents[menuItems.indexOf(item) % menuAccents.length], emoji: "🍽️",
                quantity: entry.quantity, lineKey: typeof entry.lineKey === "string" ? entry.lineKey : createIdempotencyKey(),
                selections: entry.selections && typeof entry.selections === "object" ? entry.selections : {},
                note: typeof entry.note === "string" ? entry.note.slice(0, 200) : "",
              });
            }
            setCart(restored);
            if (restored.length === saved.items.length) setIdempotencyKey(saved.idempotencyKey);
          }
        } catch {
          // Storage may be unavailable or contain an invalid draft.
        }
      }
      setCartRestored(true);
    });
    return () => { cancelled = true; };
  }, [cartStorageKey, menuItems]);

  useEffect(() => {
    if (!cartStorageKey || !cartRestored) return;
    try {
      if (!cart.length) sessionStorage.removeItem(cartStorageKey);
      else sessionStorage.setItem(cartStorageKey, JSON.stringify({
        items: cart.map(({ id, quantity, lineKey, selections, note }) => ({ id, quantity, lineKey, selections, note })),
        idempotencyKey,
      }));
    } catch {
      // Ordering remains usable if browser storage is disabled.
    }
  }, [cartStorageKey, cartRestored, cart, idempotencyKey]);

  const visibleItems = catalog.filter((item) => (category === "ทั้งหมด" || item.category === category) && item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));

  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.priceSatang * item.quantity, 0);

  function saveItem(item: CatalogItem, selections: OptionSelections, note: string, lineKey?: string) {
    setNotice(null);
    setOrderError(null);
    setIdempotencyKey(createIdempotencyKey());
    setCart((current) => {
      if (lineKey) return current.map((line) => line.lineKey === lineKey ? { ...line, selections, note } : line);
      const existing = current.find((line) => line.id === item.id && line.note === note && JSON.stringify(line.selections) === JSON.stringify(selections) && line.quantity < 20);
      if (existing) return current.map((line) => line.lineKey === existing.lineKey ? { ...line, quantity: line.quantity + 1 } : line);
      if (current.length >= 30) return current;
      return [...current, { ...item, lineKey: createIdempotencyKey(), quantity: 1, selections, note }];
    });
    setEditingItem(null);
  }

  function changeQuantity(lineKey: string, amount: number) {
    setIdempotencyKey(createIdempotencyKey());
    setCart((current) =>
      current
        .map((line) => (line.lineKey === lineKey ? { ...line, quantity: Math.min(20, line.quantity + amount) } : line))
        .filter((line) => line.quantity > 0),
    );
  }

  function submitOrder() {
    if (!cart.length) return;
    if (!orderingContext) {
      setOrderError("กรุณาเปิดผ่าน QR ของโต๊ะเพื่อส่งรายการอาหาร");
      return;
    }

    setNotice(null);
    setOrderError(null);
    startTransition(async () => {
      try {
        const result = await submitQrOrder({
          ...orderingContext,
          tableCode,
          idempotencyKey,
          items: cart.map((line) => ({
            menuItemId: line.id,
            quantity: line.quantity,
            selections: line.selections,
            note: line.note,
          })),
        });
        if (result.error) {
          setOrderError(result.error);
          return;
        }
        setNotice("ส่งรายการอาหารเรียบร้อยแล้ว");
        setCart([]);
        dialog.current?.close();
        setIdempotencyKey(createIdempotencyKey());
      } catch {
        setOrderError("ส่งรายการไม่สำเร็จ กรุณาลองอีกครั้ง");
      }
    });
  }

  function requestService(type: "STAFF_CALL" | "CHECK_BILL") {
    if (!orderingContext) return;

    setNotice(null);
    setOrderError(null);
    startServiceTransition(async () => {
      try {
        const result = await requestQrService({
          ...orderingContext,
          tableCode,
          type,
          note: reason,
        });
        if (result.error) {
          setOrderError(result.error);
          return;
        }
        setNotice(result.success ?? "ส่งคำขอแล้ว");
        dialog.current?.close();
      } catch {
        setOrderError("ส่งคำขอไม่สำเร็จ กรุณาลองอีกครั้ง");
      }
    });
  }

  const cartContents = (
        <div className="order-cart" aria-label="รายการอาหาร">
          {cart.length ? (
            <div className="cart-lines">
              {cart.map((line) => (
                <div className="cart-line" key={line.lineKey}>
                  <div className="cart-line-image">
                    {line.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={line.imageUrl} alt="" />
                    ) : <CustomerIcon kind="food" />}
                  </div>
                  <div className="cart-line-details">
                    <button className="cart-edit-options" disabled={isSubmitting} type="button" aria-label={`แก้ไขตัวเลือก ${line.name}`} onClick={() => setEditingItem({ item: line, line })}><strong>{line.name}</strong></button>
                    {line.optionGroups.map((group) => line.selections[group.name] ? <span key={group.name}>{group.name}: {line.selections[group.name]}</span> : null)}
                    {line.note ? <span>หมายเหตุ: {line.note}</span> : null}
                  </div>
                  <div className="cart-line-controls">
                    <div className="cart-line-price">{formatBaht(line.priceSatang * line.quantity)}</div>
                    <div className="quantity-control">
                      <button disabled={isSubmitting || line.quantity <= 1} aria-label={`ลด ${line.name}`} onClick={() => changeQuantity(line.lineKey, -1)} type="button">−</button>
                      <span>{line.quantity}</span>
                      <button disabled={isSubmitting} aria-label={`เพิ่ม ${line.name}`} onClick={() => changeQuantity(line.lineKey, 1)} type="button">+</button>
                      <button className="cart-remove" disabled={isSubmitting} aria-label={`ลบ ${line.name}`} onClick={() => { setPendingRemoval(line); removeDialog.current?.showModal(); }} type="button"><CustomerIcon kind="trash" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : <div className="empty-cart"><span className="customer-empty-icon"><CustomerIcon kind="receipt" /></span><strong>ยังไม่มีรายการอาหาร</strong><p>เลือกเมนูที่ต้องการ เพื่อเพิ่มลงในออเดอร์นี้</p></div>}
          <footer className="customer-cart-footer"><div className="cart-total"><span>ยอดรวม</span><strong>{formatBaht(total)}</strong></div><button className="primary-button" disabled={!cart.length || isSubmitting} onClick={() => { returnToCart.current = !!cartDialog.current?.open; cartDialog.current?.close(); openPopup("confirm"); }} type="button">{isSubmitting ? "กำลังส่งรายการ…" : "ยืนยันสั่งอาหาร"}</button></footer>
        </div>
  );

  return (
    <main className="ordering-page customer-reference">
      <header className="ordering-header">
        <div className="customer-brand"><span className="customer-logo"><Image src="/restaurant-logo.png" width={38} height={38} alt="" /></span><div><p className="eyebrow">{branchName || restaurantName || "ยินดีต้อนรับ"}</p><h1>{tableName ?? `โต๊ะ ${tableCode.toUpperCase()}`}</h1></div></div>
        <label className="customer-search"><CustomerIcon kind="search" /><input aria-label="ค้นหาเมนู" placeholder="ค้นหาชื่อเมนู..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <div className="customer-header-actions"><button className="secondary-button mobile-search-trigger" aria-label="ค้นหาเมนู" type="button" aria-expanded={mobileSearchOpen} aria-controls="mobile-menu-search" onClick={() => { setMobileSearchOpen(!mobileSearchOpen); if (!mobileSearchOpen) requestAnimationFrame(() => mobileSearchInput.current?.focus()); }}><CustomerIcon kind="search" /></button><button className="secondary-button" aria-label="ประวัติการสั่งอาหาร" onClick={() => openPopup("history")} type="button"><CustomerIcon kind="receipt" /><span className="customer-history-text">ประวัติการสั่ง</span></button><button className="primary-button" onClick={() => openPopup("service")} type="button"><CustomerIcon kind="bell" />เรียกพนักงาน</button></div>
      </header>
      <dialog ref={successDialog} className="customer-success-dialog" aria-label="ส่งรายการสำเร็จ" onClose={() => setNotice(null)}><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m7 12 3 3 7-7" /></svg><h2>{notice}</h2><button className="primary-button" type="button" onClick={() => successDialog.current?.close()}>ตกลง</button></dialog>
      {orderError && !isPopupOpen ? <p className="ordering-feedback form-error" role="alert">{orderError}</p> : null}
      <div className="ordering-layout">
        <section className="customer-hero" aria-label="ยินดีต้อนรับ"><div><h2>ยินดีต้อนรับสู่ F.A.A</h2><p>สัมผัสบรรยากาศดีๆ และเมนูอร่อยได้แล้ววันนี้</p></div></section>
        <nav className="category-rail" aria-label="หมวดหมู่อาหาร" ref={categoryRail}>{categoryHighlight ? <span className="customer-category-highlight" aria-hidden="true" style={{ transform: `translate(${categoryHighlight.left}px, ${categoryHighlight.top}px)`, width: categoryHighlight.width, height: categoryHighlight.height }} /> : null}{categories.map((name) => <button className={name === category ? "category-button selected" : "category-button"} key={name} onClick={() => setCategory(name)} aria-pressed={name === category} type="button">{name}</button>)}</nav>
        <div id="mobile-menu-search" className={`customer-inline-search${mobileSearchOpen ? " is-open" : ""}`} inert={!mobileSearchOpen} aria-hidden={!mobileSearchOpen}><div><CustomerIcon kind="search" /><input ref={mobileSearchInput} type="search" placeholder="ค้นหาชื่อเมนู..." aria-label="ค้นหาเมนู" value={search} onChange={(event) => setSearch(event.target.value)} /><button type="button" aria-label="ปิดการค้นหา" onClick={() => setMobileSearchOpen(false)}>×</button></div></div>
        <section className="catalog" aria-label="เมนูอาหาร"><div className="catalog-heading"><h2>{category}</h2><span className="customer-count">{visibleItems.length} รายการ</span></div>
          {visibleItems.length ? <div className="menu-grid" key={category}>{visibleItems.map((item) => <article className="menu-card" key={item.id}><div className={`food-illustration ${item.accent}`}>
            {"imageUrl" in item && item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt={item.name} className="menu-image" src={item.imageUrl} />
            ) : <span aria-hidden="true">{item.emoji}</span>}
            </div><div className="menu-copy"><h3>{item.name}</h3><p>{item.description || ""}</p></div><div className="menu-footer"><strong>{formatBaht(item.priceSatang)}</strong><button disabled={isSubmitting} aria-label={`เพิ่ม ${item.name}`} onClick={() => setEditingItem({ item })} type="button">+</button></div></article>)}</div> : <div className="empty-cart">ไม่พบเมนูที่ค้นหา</div>}
        </section>
        <aside className="customer-cart-panel" aria-label="รายการอาหารในตะกร้า">
          <div className="cart-heading"><h2>รายการอาหาร</h2><span className="customer-count">{itemCount} รายการ</span></div>
          {cartContents}
        </aside>
      </div>
      <div className="floating-cart-bar">
        <button type="button" className="floating-cart-button" onClick={() => cartDialog.current?.showModal()} aria-haspopup="dialog">
          <span className="floating-cart-icon"><CustomerIcon kind="receipt" /></span>
          <span className="floating-cart-label"><strong>{itemCount} รายการ</strong><small>{formatBaht(total)}</small></span>
          <span className="floating-cart-price mobile-cart-view">ดูรายการอาหาร</span>
          
        </button>
      </div>
      <dialog ref={cartDialog} className="customer-dialog cart-popup" aria-labelledby={cartTitleId} onCancel={(event) => { if (isSubmitting) event.preventDefault(); }}>
        <div className="cart-popup-heading"><h2 id={cartTitleId}>ดูรายการอาหาร</h2><button type="button" className="cart-popup-close" aria-label="ปิดตะกร้า" disabled={isSubmitting} onClick={() => cartDialog.current?.close()}>×</button></div>
        {cartContents}
      </dialog>
      <dialog ref={removeDialog} className="customer-dialog cart-remove-dialog" aria-labelledby={removeTitleId} onClose={() => setPendingRemoval(null)}>
        <h2 id={removeTitleId}>ยืนยันการยกเลิกรายการ?</h2>
        <p>ต้องการลบ {pendingRemoval?.name} จำนวน {pendingRemoval?.quantity} ออกจากตะกร้าหรือไม่</p>
        <div className="customer-dialog-actions">
          <button className="secondary-button" type="button" onClick={() => removeDialog.current?.close()}>กลับ</button>
          <button className="cart-confirm-remove" type="button" disabled={!pendingRemoval || isSubmitting} onClick={() => {
            if (!pendingRemoval) return;
            changeQuantity(pendingRemoval.lineKey, -pendingRemoval.quantity);
            removeDialog.current?.close();
          }}>ยืนยันการลบ</button>
        </div>
      </dialog>
      {editingItem ? <OrderItemOptions name={editingItem.item.name} groups={editingItem.item.optionGroups} initialSelections={editingItem.line?.selections} initialNote={editingItem.line?.note} onClose={() => setEditingItem(null)} onSave={(selections, note) => saveItem(editingItem.item, selections, note, editingItem.line?.lineKey)} /> : null}
      <dialog onClose={() => setPopupOpen(false)} ref={dialog} className={`customer-dialog customer-${popup}-dialog`} aria-labelledby={titleId} onCancel={(event) => { if (isSubmitting || isRequestingService) event.preventDefault(); else if (popup === "confirm") { event.preventDefault(); dismissPopup(); } }}>
        <button className="customer-dialog-close" type="button" aria-label="ปิดหน้าต่าง" disabled={isSubmitting || isRequestingService} onClick={dismissPopup}>×</button>
        <span className="customer-dialog-icon"><CustomerIcon kind={popup === "service" ? "bell" : "receipt"} /></span>
        <h2 id={titleId}>{popup === "service" ? "ต้องการเรียกพนักงาน?" : popup === "history" ? "ประวัติการสั่งอาหาร" : "ดูรายการอาหาร"}</h2>
        <p>{tableName ?? `โต๊ะ ${tableCode.toUpperCase()}`}</p>
        {popup === "service" ? <><p className="customer-muted">ยืนยันการเรียกพนักงานมาที่โต๊ะนี้ใช่หรือไม่</p><div className="customer-reasons">{["ขอเช็กบิล", "ขอแก้ว / น้ำแข็ง", "ตามอาหาร", "อื่นๆ"].map((text) => <button type="button" key={text} aria-pressed={reason === text} onClick={() => setReason(text)}>{text}</button>)}</div>{!orderingContext ? <p className="customer-muted">เปิดผ่าน QR ของโต๊ะเพื่อเรียกพนักงาน</p> : null}</> : popup === "history" ? orderingContext && isPopupOpen ? <CustomerOrderProgress context={{ ...orderingContext, tableCode }} refreshKey={idempotencyKey} /> : <p className="customer-muted">เปิดผ่าน QR ของโต๊ะเพื่อดูประวัติการสั่งอาหาร</p> : <><p className="customer-muted">กรุณาตรวจสอบรายการอาหารก่อนยืนยัน</p><div className="customer-review"><h3>รายการที่จะส่ง</h3>{cart.map((line) => <div key={line.lineKey}><span>{line.quantity}× {line.name}{line.note ? ` · ${line.note}` : ""}</span><span>{formatBaht(line.priceSatang * line.quantity)}</span><small>เตรียมส่งเข้าครัว</small></div>)}<div className="customer-review-total"><strong>ยอดรวมทั้งหมด {itemCount} รายการ</strong><strong>{formatBaht(total)}</strong></div></div></>}
        {orderError ? <p className="form-error" role="alert">{orderError}</p> : null}
        <div className="customer-dialog-actions"><button className="secondary-button" disabled={isSubmitting || isRequestingService} type="button" onClick={dismissPopup}>{popup === "history" ? "ปิดหน้าต่าง" : "ยกเลิก"}</button>{popup !== "history" ? <button className="primary-button" type="button" disabled={popup === "service" ? !orderingContext || isRequestingService : !cart.length || isSubmitting} onClick={() => popup === "service" ? requestService(reason === "ขอเช็กบิล" ? "CHECK_BILL" : "STAFF_CALL") : submitOrder()}>{isSubmitting || isRequestingService ? "กำลังส่ง…" : popup === "service" ? "เรียกพนักงาน" : "ยืนยัน"}</button> : null}</div>
      </dialog>
    </main>
  );
}

function CustomerIcon({ kind }: { kind: "search" | "receipt" | "bell" | "food" | "drink" | "tag" | "trash" }) {
  const paths = { search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0", receipt: "M5 3l2 2 2-2 3 2 3-2 2 2 2-2v18l-2-2-2 2-3-2-3 2-2-2-2 2V3 M8 9h8 M8 13h8 M8 17h5", bell: "M4 17h16l-2-3V9a6 6 0 0 0-12 0v5l-2 3 M10 21h4 M12 1v2", food: "M4 3v7m4-7v7M4 7h4m-2 3v11M17 3v18m0-18c-5 4-5 9 0 9", drink: "M5 7h14l-2 14H7L5 7 M4 7h16 M13 7l2-5", tag: "M3 3h8l10 10-8 8L3 11V3 M7 7h.01", trash: "M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7" };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]} /></svg>;
}
