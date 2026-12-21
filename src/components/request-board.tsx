"use client";
import { useRef, useState } from "react";
import "./request-board.css";
import { ServiceRequestActions } from "@/components/service-request-actions";

export function GlassWaterRequestIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5.116 4.104A1 1 0 016.11 3h11.78a1 1 0 01.994 1.105L17.19 20.21A2 2 0 0115.2 22H8.8a2 2 0 01-2-1.79z" /><path d="M6 12a5 5 0 016 0 5 5 0 006 0" /></svg>;
}

export function FoodFollowUpIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v7" /><path d="M21 15V2a5 5 0 00-5 5v6c0 1.1.9 2 2 2Z" /><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2" /><path d="M7 2v20" /></svg>;
}

function RequestIcon({ done, bill, other }: { done: boolean; bill: boolean; other: boolean }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {done ? <><path d="m16 9-5.5 5.5L8 12" /><circle cx="12" cy="12" r="10" /></> : other ? <><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></> : bill ? <>
      <path d="M12 17V7" /><path d="M16 8h-6a2 2 0 000 4h4a2 2 0 010 4H8" />
      <path d="M4 3a1 1 0 011-1 1.3 1.3 0 01.7.2l.933.6a1.3 1.3 0 001.4 0l.934-.6a1.3 1.3 0 011.4 0l.933.6a1.3 1.3 0 001.4 0l.933-.6a1.3 1.3 0 011.4 0l.934.6a1.3 1.3 0 001.4 0l.933-.6A1.3 1.3 0 0119 2a1 1 0 011 1v18a1 1 0 01-1 1 1.3 1.3 0 01-.7-.2l-.933-.6a1.3 1.3 0 00-1.4 0l-.934.6a1.3 1.3 0 01-1.4 0l-.933-.6a1.3 1.3 0 00-1.4 0l-.933.6a1.3 1.3 0 01-1.4 0l-.934-.6a1.3 1.3 0 00-1.4 0l-.933.6a1.3 1.3 0 01-.7.2 1 1 0 01-1-1z" />
    </> : <><path d="M10 4h4M12 4v4M20 16a8 8 0 10-16 0" /><path d="M3 20a1 1 0 01-1-1v-1a2 2 0 012-2h16a2 2 0 012 2v1a1 1 0 01-1 1Z" /></>}
  </svg>;
}
type Request = { id: string; type: "STAFF_CALL" | "CHECK_BILL"; status: string; createdAt: string; updatedAt: string; acknowledgedAt?: string | null; table: { name: string; code: string }; branch: { name: string } };
const time = (value: string) => new Date(value).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const status = (value: string) => value === "RESOLVED" ? "เสร็จสิ้น" : value === "OPEN" ? "รอรับเรื่อง" : "กำลังดำเนินการ";
export function RequestBoard({ requests }: { requests: Request[] }) {
  const [selectedId, setSelectedId] = useState(requests[0]?.id);
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const dateInput = useRef<HTMLInputElement>(null);
  const filtered = requests.filter(request => (!query || `${request.table.name} ${request.table.code} ${request.branch.name} ${status(request.status)} ${request.type === "CHECK_BILL" ? "ขอเช็กบิล" : "เรียกพนักงาน"}`.toLowerCase().includes(query.toLowerCase())) && (!date || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(request.createdAt)) === date));
  const selected = filtered.find(request => request.id === selectedId) ?? filtered[0] ?? requests[0];
  if (!selected) return null;
  const done = selected.status === "RESOLVED";
  const started = selected.status !== "OPEN";
  return <div className="request-reference-board"><section className="request-reference-list" aria-label="คำขอจากโต๊ะ"><header className="request-list-tools"><h2>คำขอจากโต๊ะ</h2><span>{filtered.length} รายการ</span>{searchOpen ? <input className="request-search-input" aria-label="ค้นหาคำขอ" placeholder="ค้นหาโต๊ะหรือคำขอ..." value={query} onChange={event => setQuery(event.target.value)} /> : null}<button type="button" aria-label="ค้นหาคำขอ" aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button><button type="button" aria-label="เลือกวันที่" onClick={() => dateInput.current?.showPicker()}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M7 2v6m10-6v6"/></svg></button></header><div className="request-date-filter"><input ref={dateInput} aria-label="วันที่คำขอ" type="date" value={date} onChange={event => setDate(event.target.value)} /></div>{filtered.map(request => <button type="button" aria-pressed={selected.id === request.id} className={`request-select${request.status === "RESOLVED" ? " resolved" : request.status === "OPEN" ? " waiting" : " processing"}${selected.id === request.id ? " selected" : ""}`} key={request.id} onClick={() => setSelectedId(request.id)}><span className="request-state-icon" aria-hidden="true"><RequestIcon done={request.status === "RESOLVED"} bill={request.type === "CHECK_BILL"} other={!["STAFF_CALL", "CHECK_BILL"].includes(request.type)} /></span><span><strong>{request.table.name} · {request.type === "CHECK_BILL" ? "ขอเช็กบิล" : "เรียกพนักงาน"} · {status(request.status)}</strong><small>{request.branch.name} · {time(request.status === "RESOLVED" ? request.updatedAt : request.createdAt)} น.</small></span></button>)}</section>{!filtered.length ? <section className="empty-request-state request-search-empty"><span>✓</span><h2>ไม่พบคำขอตามเงื่อนไข</h2><p>ลองเปลี่ยนคำค้นหาหรือวันที่เพื่อดูคำขอ</p></section> : null}<section className={`request-detail${done ? " resolved" : ""}`} aria-label="รายละเอียดคำขอ" hidden={!filtered.length} key={selected.id}><header><h2>โต๊ะ {selected.table.name}</h2><p><span className={`request-status-badge${selected.status === "OPEN" ? " waiting" : ""}`}>{status(selected.status)}</span> เวลาเริ่ม {time(selected.createdAt)} น.{done ? ` · สำเร็จ ${time(selected.updatedAt)} น.` : ""}</p></header><ol className="request-timeline"><li className={done ? "complete" : ""}><span className="timeline-marker" aria-hidden="true">{done ? "✓" : "○"}</span><div><strong>เสร็จสิ้น</strong><p>{done ? "ดำเนินการเรียบร้อยแล้ว" : "รอดำเนินการให้เสร็จสิ้น"}</p></div>{done ? <time>{time(selected.updatedAt)} น.</time> : null}</li><li className={started ? "complete" : ""}><span className="timeline-marker" aria-hidden="true">{started ? "✓" : "○"}</span><div><strong>รับเรื่องแล้ว</strong><p>{started ? done ? "พนักงานรับเรื่องและดำเนินการแล้ว" : "พนักงานกำลังดำเนินการ" : "รอพนักงานรับเรื่อง"}</p></div>{selected.acknowledgedAt || selected.status === "ACKNOWLEDGED" ? <time>{time(selected.acknowledgedAt ?? selected.updatedAt)} น.</time> : null}</li><li className="complete"><span className="timeline-marker" aria-hidden="true">✓</span><div><strong>ส่งคำขอ</strong><p>ลูกค้าส่งคำขอ{selected.type === "CHECK_BILL" ? "เช็กบิล" : "เรียกพนักงาน"}</p></div><time>{time(selected.createdAt)} น.</time></li></ol><ServiceRequestActions key={selected.id} requestId={selected.id} requestType={selected.type} status={selected.status} /></section></div>;
}
