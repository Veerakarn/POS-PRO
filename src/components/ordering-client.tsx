"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";

import { requestQrService, submitQrOrder } from "@/app/q/actions";
import { demoCategories, demoMenu, formatBaht, type MenuItem } from "@/lib/demo-data";
import { CustomerOrderProgress } from "@/components/customer-order-progress";

export type OrderingMenuItem = {
  id: string;
  category: string;
  name: string;
  description: string | null;
  priceSatang: number;
  imageUrl: string | null;
};

type CatalogItem = MenuItem | (OrderingMenuItem & { accent: string; emoji: string });
type CartLine = CatalogItem & { quantity: number };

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
  menuItems?: OrderingMenuItem[];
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
  const [isPopupOpen, setPopupOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [popup, setPopup] = useState<"service" | "history" | "confirm">("service");
  const [reason, setReason] = useState("ขอเช็กบิล");
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  function openPopup(kind: typeof popup) { setOrderError(null); setPopup(kind); setPopupOpen(true); dialog.current?.showModal(); }
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartRestored, setCartRestored] = useState(false);
  const restorationStarted = useRef(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const [isSubmitting, startTransition] = useTransition();
  const [isRequestingService, startServiceTransition] = useTransition();
  const catalog = menuItems === undefined
    ? demoMenu
    : menuItems.map((item, index) => ({
      ...item,
      accent: menuAccents[index % menuAccents.length],
      emoji: "🍽️",
    }));
  const categories = menuItems === undefined
    ? demoCategories
    : ["ทั้งหมด", ...Array.from(new Set(menuItems.map((item) => item.category)))];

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
              if (!entry || typeof entry.id !== "string" || !Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 20 || restored.some((line) => line.id === entry.id)) continue;
              const item = menuItems.find((candidate) => candidate.id === entry.id);
              if (item) restored.push({ ...item, accent: menuAccents[menuItems.indexOf(item) % menuAccents.length], emoji: "🍽️", quantity: entry.quantity });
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
        items: cart.map(({ id, quantity }) => ({ id, quantity })),
        idempotencyKey,
      }));
    } catch {
      // Ordering remains usable if browser storage is disabled.
    }
  }, [cartStorageKey, cartRestored, cart, idempotencyKey]);

  const visibleItems = catalog.filter((item) => (category === "ทั้งหมด" || item.category === category) && item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));

  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.priceSatang * item.quantity, 0);

  function addItem(item: CatalogItem) {
    setNotice(null);
    setOrderError(null);
    setIdempotencyKey(createIdempotencyKey());
    setCart((current) => {
      const existing = current.find((line) => line.id === item.id);
      if ((!existing && current.length >= 30) || (existing && existing.quantity >= 20)) return current;
      if (!existing) return [...current, { ...item, quantity: 1 }];
      return current.map((line) =>
        line.id === item.id ? { ...line, quantity: line.quantity + 1 } : line,
      );
    });
  }

  function changeQuantity(id: string, amount: number) {
    setIdempotencyKey(createIdempotencyKey());
    setCart((current) =>
      current
        .map((line) => (line.id === id ? { ...line, quantity: Math.min(20, line.quantity + amount) } : line))
        .filter((line) => line.quantity > 0),
    );
  }

  function submitOrder() {
    if (!cart.length) return;
    if (!orderingContext) {
      setNotice("รับรายการแล้ว กำลังส่งเข้าครัวและบาร์");
      setCart([]);
      dialog.current?.close();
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
          })),
        });
        if (result.error) {
          setOrderError(result.error);
          return;
        }
        setNotice(`ส่งรายการ #${result.orderNumber} ไปยังร้านแล้ว`);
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

  return (
    <main className="ordering-page customer-reference">
      <header className="ordering-header">
        <div className="customer-brand"><span className="customer-logo">{(restaurantName || "F.A.A").slice(0, 3)}</span><div><p className="eyebrow">{branchName || restaurantName || "ยินดีต้อนรับ"}</p><h1>{tableName ?? `โต๊ะ ${tableCode.toUpperCase()}`}</h1></div></div>
        <label className="customer-search"><CustomerIcon kind="search" /><input aria-label="ค้นหาเมนู" placeholder="ค้นหาชื่อเมนู..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <div className="customer-header-actions"><button className="secondary-button" onClick={() => openPopup("history")} type="button"><CustomerIcon kind="receipt" />ประวัติการสั่ง</button><button className="primary-button" onClick={() => openPopup("service")} type="button"><CustomerIcon kind="bell" />เรียกพนักงาน</button></div>
      </header>
      {notice ? <p className="ordering-feedback success-notice" role="status">{notice}</p> : null}
      {orderError && !isPopupOpen ? <p className="ordering-feedback form-error" role="alert">{orderError}</p> : null}
      <section className="customer-hero" aria-label="ยินดีต้อนรับ"><div><h2>ยินดีต้อนรับสู่ {restaurantName || "F.A.A"}</h2><p>สัมผัสบรรยากาศดีๆ และเมนูอร่อยได้แล้ววันนี้</p></div></section>
      <div className="ordering-layout">
        <aside className="category-rail" aria-label="หมวดหมู่อาหาร">{categories.map((name, index) => <button className={name === category ? "category-button selected" : "category-button"} key={name} onClick={() => setCategory(name)} type="button"><CustomerIcon kind={index === 0 ? "food" : name.includes("ดื่ม") ? "drink" : "tag"} />{name}</button>)}</aside>
        <section className="catalog" aria-label="เมนูอาหาร"><div className="catalog-heading"><h2>{category}</h2><span className="customer-count">{visibleItems.length} รายการ</span></div>
          {visibleItems.length ? <div className="menu-grid">{visibleItems.map((item) => <article className="menu-card" key={item.id}><div className={`food-illustration ${item.accent}`}>
            {"imageUrl" in item && item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt={item.name} className="menu-image" src={item.imageUrl} />
            ) : <span aria-hidden="true">{item.emoji}</span>}
            </div><div className="menu-copy"><h3>{item.name}</h3><p>{item.description || ""}</p></div><div className="menu-footer"><strong>{formatBaht(item.priceSatang)}</strong><button disabled={isSubmitting} aria-label={`เพิ่ม ${item.name}`} onClick={() => addItem(item)} type="button">+</button></div></article>)}</div> : <div className="empty-cart">ไม่พบเมนูที่ค้นหา</div>}
        </section>
        <aside className="order-cart" aria-label="รายการอาหาร"><div className="cart-heading"><h2>รายการอาหาร</h2><span className="customer-count">{itemCount} รายการ</span></div>
          {cart.length ? <div className="cart-lines">{cart.map((line) => <div className="cart-line" key={line.id}><div><strong>{line.name}</strong><span>{formatBaht(line.priceSatang)}</span></div><div className="quantity-control"><button disabled={isSubmitting} aria-label={`ลด ${line.name}`} onClick={() => changeQuantity(line.id, -1)} type="button">−</button><span>{line.quantity}</span><button disabled={isSubmitting} aria-label={`เพิ่ม ${line.name}`} onClick={() => changeQuantity(line.id, 1)} type="button">+</button></div></div>)}</div> : <div className="empty-cart"><span className="customer-empty-icon"><CustomerIcon kind="receipt" /></span><strong>ยังไม่มีรายการอาหาร</strong><p>เลือกเมนูที่ต้องการ เพื่อเพิ่มลงในออเดอร์นี้</p></div>}
          <footer className="customer-cart-footer"><div className="cart-total"><span>ยอดรวม</span><strong>{formatBaht(total)}</strong></div><button className="primary-button" disabled={!cart.length || isSubmitting} onClick={() => openPopup("confirm")} type="button">{isSubmitting ? "กำลังส่งรายการ…" : "ยืนยันสั่งอาหาร"}</button></footer>
        </aside>
      </div>
      <dialog onClose={() => setPopupOpen(false)} ref={dialog} className="customer-dialog" aria-labelledby={titleId} onCancel={(event) => { if (isSubmitting || isRequestingService) event.preventDefault(); }}>
        <button className="customer-dialog-close" type="button" aria-label="ปิดหน้าต่าง" disabled={isSubmitting || isRequestingService} onClick={() => dialog.current?.close()}>×</button>
        <span className="customer-dialog-icon"><CustomerIcon kind={popup === "service" ? "bell" : "receipt"} /></span>
        <h2 id={titleId}>{popup === "service" ? "ต้องการเรียกพนักงาน?" : popup === "history" ? "ประวัติการสั่งอาหาร" : "ยืนยันรายการอาหาร"}</h2>
        <p>{tableName ?? `โต๊ะ ${tableCode.toUpperCase()}`}</p>
        {popup === "service" ? <><p className="customer-muted">ยืนยันการเรียกพนักงานมาที่โต๊ะนี้ใช่หรือไม่</p><div className="customer-reasons">{["ขอเช็กบิล", "ขอแก้ว / น้ำแข็ง", "ตามอาหาร", "อื่นๆ"].map((text) => <button type="button" key={text} aria-pressed={reason === text} onClick={() => setReason(text)}>{text}</button>)}</div>{!orderingContext ? <p className="customer-muted">โหมดตัวอย่าง: เปิดผ่าน QR ของโต๊ะเพื่อเรียกพนักงาน</p> : null}</> : popup === "history" ? orderingContext && isPopupOpen ? <CustomerOrderProgress context={{ ...orderingContext, tableCode }} refreshKey={idempotencyKey} /> : <p className="customer-muted">ยังไม่มีประวัติการสั่งอาหารในโหมดตัวอย่าง</p> : <><p className="customer-muted">กรุณาตรวจสอบรายการอาหารก่อนยืนยัน</p><div className="customer-review"><h3>รายการที่จะส่ง</h3>{cart.map((line) => <div key={line.id}><span>{line.quantity}× {line.name}</span><span>{formatBaht(line.priceSatang * line.quantity)}</span><small>เตรียมส่งเข้าครัว</small></div>)}<div className="customer-review-total"><strong>ยอดรวมทั้งหมด {itemCount} รายการ</strong><strong>{formatBaht(total)}</strong></div></div></>}
        {orderError ? <p className="form-error" role="alert">{orderError}</p> : null}
        <div className="customer-dialog-actions"><button className="secondary-button" disabled={isSubmitting || isRequestingService} type="button" onClick={() => dialog.current?.close()}>{popup === "history" ? "ปิดหน้าต่าง" : "ยกเลิก"}</button>{popup !== "history" ? <button className="primary-button" type="button" disabled={popup === "service" ? !orderingContext || isRequestingService : !cart.length || isSubmitting} onClick={() => popup === "service" ? requestService(reason === "ขอเช็กบิล" ? "CHECK_BILL" : "STAFF_CALL") : submitOrder()}>{isSubmitting || isRequestingService ? "กำลังส่ง…" : popup === "service" ? "เรียกพนักงาน" : "ยืนยัน"}</button> : null}</div>
      </dialog>
    </main>
  );
}

function CustomerIcon({ kind }: { kind: "search" | "receipt" | "bell" | "food" | "drink" | "tag" }) {
  const paths = { search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0", receipt: "M5 3l2 2 2-2 3 2 3-2 2 2 2-2v18l-2-2-2 2-3-2-3 2-2-2-2 2V3 M8 9h8 M8 13h8 M8 17h5", bell: "M4 17h16l-2-3V9a6 6 0 0 0-12 0v5l-2 3 M10 21h4 M12 1v2", food: "M4 3v7m4-7v7M4 7h4m-2 3v11M17 3v18m0-18c-5 4-5 9 0 9", drink: "M5 7h14l-2 14H7L5 7 M4 7h16 M13 7l2-5", tag: "M3 3h8l10 10-8 8L3 11V3 M7 7h.01" };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]} /></svg>;
}
