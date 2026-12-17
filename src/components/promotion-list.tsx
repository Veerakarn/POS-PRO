"use client";
import { useActionState, useEffect, useState } from "react";
import { PromoForm, type PromoDefaults } from "@/components/commerce-forms";
import { MenuDialog } from "@/components/menu-dialog";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { disablePromoCode } from "@/app/settings/commerce/actions";
type Promo = PromoDefaults & { isActive: boolean; uses: number };
const money = (n: number) => (n / 100).toLocaleString("th-TH", { style: "currency", currency: "THB" });
function DeletePromo({ promo }: { promo: Promo }) {
 const [state, action, pending] = useActionState(disablePromoCode, {});
 return <form action={action}><input type="hidden" name="promoCodeId" value={promo.id} /><ConfirmSubmitButton dialogClassName="promotion-delete-dialog" icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6m0 4h.01" /></svg>} className="danger-button" disabled={pending} title="ลบโปรโมชั่น" titleText="ยืนยันลบโปรโมชั่น" message={`ยืนยันลบโปรโมชั่น “${promo.name}” ใช่หรือไม่? ประวัติการใช้งานเดิมยังคงอยู่`}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 11v6m4-6v6M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>ลบโปรโมชั่น</ConfirmSubmitButton>{state.error ? <p className="form-error">{state.error}</p> : null}</form>;
}
export function PromotionList({ promos, now }: { promos: Promo[]; now: number }) {
 useEffect(() => {
   function dismiss(event: PointerEvent) {
     if (!(event.target instanceof Node) || document.querySelector("dialog:modal")) return;
     document.querySelectorAll<HTMLDetailsElement>(".promotion-item-menu[open]").forEach(menu => {
       if (!menu.contains(event.target as Node)) menu.open = false;
     });
   }
   document.addEventListener("pointerdown", dismiss);
   return () => document.removeEventListener("pointerdown", dismiss);
 }, []);
 const [search, setSearch] = useState(""); const [filters, setFilters] = useState<string[]>([]); const [draft, setDraft] = useState<string[]>([]);
 function status(p: Promo) { return !p.isActive ? "ปิดใช้งาน" : p.endsAt && Date.parse(p.endsAt) < now ? "หมดอายุ" : p.usageLimit !== null && p.uses >= p.usageLimit ? "สิทธิ์เต็ม" : "เปิดใช้งาน"; }
 const visible = promos.filter(p => `${p.name} ${p.code}`.toLowerCase().includes(search.toLowerCase()) && (!filters.length || filters.includes(status(p))));
 return <section className="promotion-list-panel"><header><h2>รายการโปรโมชั่นทั้งหมด</h2><input aria-label="ค้นหาโปรโมชั่น" placeholder="ค้นหาชื่อโปรโมชั่น..." value={search} onChange={e=>setSearch(e.target.value)} /><MenuDialog title="ตัวกรอง"><form onSubmit={e=>{e.preventDefault();setFilters(draft);e.currentTarget.closest("dialog")?.close();}}><fieldset><label><input type="checkbox" checked={!draft.length} onChange={e=>setDraft(e.target.checked ? [] : ["none"])} />ทั้งหมด</label>{["เปิดใช้งาน","ปิดใช้งาน","หมดอายุ","สิทธิ์เต็ม"].map(value=><label key={value}><input type="checkbox" checked={!draft.length || draft.includes(value)} onChange={e=>{const current=draft.length ? draft : ["เปิดใช้งาน","ปิดใช้งาน","หมดอายุ","สิทธิ์เต็ม"];const next=e.target.checked ? [...current,value] : current.filter(item=>item!==value);setDraft(next.length ? next : ["none"]);}} />{value}</label>)}</fieldset><div className="promotion-filter-actions"><button type="button" className="secondary-button" onClick={()=>setDraft([])}>ล้างค่า</button><button className="primary-button">ใช้ตัวกรอง</button></div></form></MenuDialog></header>{visible.map(p=><article className="promotion-item" key={p.id}><span className="promotion-ticket" aria-hidden="true">%</span><div><strong>{p.code} · {p.name}</strong><p>{p.kind === "PERCENT" ? `ส่วนลด ${p.value/100}%` : `ส่วนลด ${money(p.value)}`} · ยอดขั้นต่ำ {money(p.minimumSatang)}{p.maximumDiscountSatang ? ` · ลดสูงสุด ${money(p.maximumDiscountSatang)}` : ""}</p><small>ใช้งาน {p.uses}{p.usageLimit ? ` / ${p.usageLimit} สิทธิ์` : " ครั้ง"} · {status(p)}</small><progress max={p.usageLimit ?? Math.max(1,p.uses)} value={p.uses} /><small>สิ้นสุด: {p.endsAt ? new Date(p.endsAt).toLocaleDateString("th-TH", { timeZone:"Asia/Bangkok" }) : "ไม่กำหนด"}</small></div><details className="promotion-item-menu"><summary aria-label={`จัดการโปรโมชั่น ${p.name}`}>⋯</summary><MenuDialog title="แก้ไขโปรโมชั่น" trigger={<><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21.174 6.812a1 1 0 00-3.986-3.987L3.842 16.174a2 2 0 00-.5.83l-1.321 4.352a.5.5 0 00.623.622l4.353-1.32a2 2 0 00.83-.497z" /></svg>แก้ไขโปรโมชั่น</>}><PromoForm defaults={p} /></MenuDialog><MenuDialog title="ทำซ้ำโปรโมชั่น" trigger={<><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>ทำซ้ำ</>}><p>ตรวจสอบรหัสและรายละเอียดก่อนยืนยันสร้างโปรโมชั่นใหม่</p><PromoForm defaults={p} duplicate /></MenuDialog><DeletePromo promo={p} /></details></article>)}{!visible.length ? <p className="empty-state">ไม่พบโปรโมชั่นตามเงื่อนไข</p> : null}</section>;
}
