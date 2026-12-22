"use client";
import { SuccessNotice } from "@/components/success-notice";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { PrinterIcon } from "@/components/printer-icon";
import { MenuDialog } from "@/components/menu-dialog";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

import {
  createPrintAgent,
  createPrintRoute,
  deletePrintRoute,
  deletePrinter,
  queueTestPrint,
  reprintJob,
  retryPrintJob,
  rotatePrintAgentToken,
  savePrinter,
  togglePrintAgent,
  togglePrinter,
  type PrinterActionState,
} from "@/app/settings/printers/actions";

const initialState: PrinterActionState = {};

function PrinterMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => { if (!document.querySelector("dialog:modal") && !ref.current?.contains(event.target as Node)) ref.current?.removeAttribute("open"); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return <details className="printer-device-menu" ref={ref}><summary aria-label="จัดการเครื่องพิมพ์">⋯</summary><div>{children}</div></details>;
}

type Agent = { id: string; name: string; isActive: boolean; lastSeenAt: string | null; lastError: string | null; version: string | null };
type Printer = { id: string; name: string; connection: string; endpoint: string | null; paperWidth: number; codePage: string; isActive: boolean; printAgentId: string | null; printAgentName: string | null };
type Station = { id: string; name: string; kind: string };
type Route = { id: string; printerId: string; stationId: string | null; documentType: string; copies: number; printerName: string; stationName: string | null };
type Job = { id: string; documentType: string; status: string; attempts: number; error: string | null; createdAt: string; printedAt: string | null; printerName: string };

function Feedback({ state }: { state: PrinterActionState }) {
  return <div className="printer-feedback" aria-live="polite">{state.error ? <p className="form-error">{state.error}</p> : null}{state.success ? <SuccessNotice message={state.success} event={state} /> : null}{state.agentToken ? <div className="agent-token"><strong>Token แสดงครั้งเดียว</strong><textarea aria-label="Print Agent token" readOnly value={state.agentToken} /><small>คัดลอกไปใส่ในไฟล์ .env ของเครื่องที่รัน Print Agent หากหายให้ออก Token ใหม่</small></div> : null}</div>;
}

function CreateAgentForm({ branchId }: { branchId: string }) {
  const [state, action, pending] = useActionState(createPrintAgent, initialState);
  return <form action={action} className="printer-form printer-agent-create-form"><input name="branchId" type="hidden" value={branchId} /><label><span>ชื่อ Agent</span><input maxLength={60} name="name" placeholder="เช่น เครื่องแคชเชียร์หลัก" required /></label><Feedback state={state} /><button className="primary-button" disabled={pending} type="submit"><PrinterIcon kind="plus" />{pending ? "กำลังสร้าง…" : "สร้าง Print Agent"}</button></form>;
}

function AgentControls({ agent, branchId }: { agent: Agent; branchId: string }) {
  const [rotateState, rotateAction, rotating] = useActionState(rotatePrintAgentToken, initialState);
  const [toggleState, toggleAction, toggling] = useActionState(togglePrintAgent, initialState);
  return <div className="printer-card-controls">
    <form action={rotateAction} className="printer-inline-form"><input name="branchId" type="hidden" value={branchId} /><input name="agentId" type="hidden" value={agent.id} /><ConfirmSubmitButton className="secondary-button token-rotate-button" dialogClassName="printer-token-dialog" icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="4.5" /><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14 9l3 3" /></svg>} disabled={rotating || !agent.isActive} title="ออก Token ใหม่" titleText="ยืนยันการออก Token ใหม่" tone="success" message={`ต้องการออก Token ใหม่สำหรับ “${agent.name}” ใช่หรือไม่? Token เดิมจะถูกยกเลิกทันที\nPrint Agent จะไม่สามารถรับงานพิมพ์ได้จนกว่าจะนำ Token ใหม่ไปเชื่อมต่อ`}>
<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="7.5" cy="15.5" r="4.5" /><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14 9l3 3" strokeLinecap="round" strokeLinejoin="round" /></svg>{rotating ? "กำลังออก…" : "ออก Token ใหม่"}
</ConfirmSubmitButton><Feedback state={rotateState} /></form>
    <form action={toggleAction} className="printer-inline-form agent-toggle-form"><input name="branchId" type="hidden" value={branchId} /><input name="agentId" type="hidden" value={agent.id} /><input name="isActive" type="hidden" value={String(!agent.isActive)} /><button className={`agent-toggle ${agent.isActive ? "is-on" : ""}`} role="switch" aria-checked={agent.isActive} aria-label={`${agent.isActive ? "ปิด" : "เปิด"} ${agent.name}`} disabled={toggling} aria-busy={toggling} type="submit">{agent.isActive ? "เปิด" : "ปิด"}</button><Feedback state={{ error: toggleState.error }} /></form>
  </div>;
}

function PrinterEditor({ agents, branchId, printer }: { agents: Agent[]; branchId: string; printer?: Printer }) {
  const [state, action, pending] = useActionState(savePrinter, initialState);
  const [connection, setConnection] = useState(printer?.connection ?? "NETWORK");
  return <form action={action} className={`printer-form${printer ? " printer-edit-form" : " printer-create-form"}`}>
    <input name="branchId" type="hidden" value={branchId} />{printer ? <input name="printerId" type="hidden" value={printer.id} /> : null}
    <label><span>ชื่อเครื่องพิมพ์</span><input defaultValue={printer?.name} maxLength={60} name="name" placeholder="เช่น เครื่องที่ 1" required /></label>
    <div className="printer-field-grid"><label><span>การเชื่อมต่อ</span><select name="connection" onChange={(event) => setConnection(event.target.value)} value={connection}><option value="NETWORK">LAN / Network</option><option value="WINDOWS">USB ผ่าน Windows</option></select></label><label><span>ขนาดกระดาษ</span><select defaultValue={printer?.paperWidth ?? 80} name="paperWidth"><option value="80">80 มม.</option><option value="58">58 มม.</option></select></label></div>
    <label><span>{connection === "NETWORK" ? "IP หรือ host:port" : "ชื่อ Printer Queue ใน Windows"}</span><input defaultValue={printer?.endpoint ?? ""} maxLength={200} name="endpoint" placeholder={connection === "NETWORK" ? "XXX.XXX.X.XX:XXXX" : "EPSON TM-T82"} required /></label>
    <div className="printer-field-grid"><label><span>Print Agent</span><select defaultValue={printer?.printAgentId ?? ""} name="printAgentId"><option value="">ยังไม่ผูก Agent</option>{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}{agent.isActive ? "" : " (ปิดอยู่)"}</option>)}</select></label><label><span>Code Page</span><select defaultValue={printer?.codePage ?? "UTF-8"} name="codePage"><option value="UTF-8">UTF-8</option><option value="TIS-620">TIS-620 / Thai</option><option value="CP874">CP874 / Thai</option></select></label></div>
    <Feedback state={state} /><button className="primary-button" disabled={pending} type="submit">{printer ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7" /></svg> : <PrinterIcon kind="plus" />}{pending ? "กำลังบันทึก…" : printer ? "บันทึก" : "เพิ่มเครื่องพิมพ์"}</button>
  </form>;
}

function PrinterControls({ branchId, printer, agents }: { branchId: string; printer: Printer; agents: Agent[] }) {
  const [toggleState, toggleAction, toggling] = useActionState(togglePrinter, initialState);
  const [deleteState, deleteAction, deleting] = useActionState(deletePrinter, initialState);
  const [testState, testAction, testing] = useActionState(queueTestPrint, initialState);
  return <div className="printer-card-controls device-controls">
    <form action={testAction} className="printer-inline-form"><input name="branchId" type="hidden" value={branchId} /><input name="printerId" type="hidden" value={printer.id} /><button className="secondary-button" disabled={testing || !printer.isActive} type="submit"><PrinterIcon />{testing ? "กำลังเข้าคิว…" : "ทดสอบพิมพ์"}</button><Feedback state={testState} /></form>
    <PrinterMenu>
      <MenuDialog title="แก้ไขเครื่องพิมพ์" trigger={<><PrinterIcon kind="pen" />แก้ไขเครื่องพิมพ์</>}><PrinterEditor agents={agents} branchId={branchId} printer={printer} /></MenuDialog>
      <form action={toggleAction}><input name="branchId" type="hidden" value={branchId} /><input name="printerId" type="hidden" value={printer.id} /><input name="isActive" type="hidden" value={String(!printer.isActive)} /><ConfirmSubmitButton className={printer.isActive ? "danger-button" : "secondary-button"} disabled={toggling} dialogClassName={`printer-toggle-dialog ${printer.isActive ? "printer-disable-dialog" : "printer-enable-dialog"}`} icon={printer.isActive ? <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg> : undefined} title={printer.isActive ? "ปิดใช้งานเครื่องพิมพ์" : "เปิดใช้งานเครื่องพิมพ์"} titleText={printer.isActive ? "ยืนยันปิดใช้งานเครื่องพิมพ์" : "ยืนยันเปิดใช้งานเครื่องพิมพ์"} tone={printer.isActive ? "danger" : "success"} message={`ยืนยัน${printer.isActive ? "ปิด" : "เปิด"}ใช้งาน “${printer.name}” ใช่หรือไม่?\n${printer.isActive ? "พนักงานจะไม่สามารถพิมพ์ผ่านช่องทางนี้ได้ แต่ประวัติเดิมยังคงอยู่" : "พนักงานจะสามารถพิมพ์ผ่านช่องทางนี้ได้"}`}><PrinterIcon kind="power" />{printer.isActive ? "ปิดใช้งาน" : "เปิดใช้งาน"}</ConfirmSubmitButton><Feedback state={toggleState} /></form>
      <form action={deleteAction}><input name="branchId" type="hidden" value={branchId} /><input name="printerId" type="hidden" value={printer.id} /><ConfirmSubmitButton className="danger-button" disabled={deleting} dialogClassName="printer-delete-dialog" icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg>} title="ลบเครื่องพิมพ์" titleText="ยืนยันลบเครื่องพิมพ์" message={`ยืนยันลบเครื่องพิมพ์ “${printer.name}” ใช่หรือไม่?`}><PrinterIcon kind="delete" />ลบเครื่องพิมพ์</ConfirmSubmitButton><Feedback state={deleteState} /></form>
    </PrinterMenu>
  </div>;
}
function RouteCreator({ branchId, printers, stations, route }: { branchId: string; printers: Printer[]; stations: Station[]; route?: Route }) {
  const [state, action, pending] = useActionState(createPrintRoute, initialState);
  const [type, setType] = useState(route?.documentType ?? "ORDER_TICKET");
  if (!printers.length) return <p className="empty-state">เพิ่มเครื่องพิมพ์ก่อนกำหนดเส้นทาง</p>;
  return <form action={action} className={`printer-form route-form${route ? " printer-route-edit-form" : " printer-route-create-form"}`}>{route ? <input name="routeId" type="hidden" value={route.id} /> : null}<input name="branchId" type="hidden" value={branchId} /><label><span>ประเภทเอกสาร</span><select name="documentType" onChange={(event) => setType(event.target.value)} value={type}><option value="ORDER_TICKET">ใบสั่งอาหารไปครัว/บาร์</option><option value="RECEIPT">ใบเสร็จหลังรับชำระ</option><option value="TABLE_QR">QR สั่งอาหารประจำโต๊ะ</option></select></label>{type === "ORDER_TICKET" ? <label><span>จุดผลิต</span><select name="stationId" defaultValue={route?.stationId ?? ""} required><option value="">เลือกครัวหรือบาร์</option>{stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}</select></label> : <input name="stationId" type="hidden" value="" />}<label><span>ส่งไปที่เครื่องพิมพ์</span><select name="printerId" defaultValue={route?.printerId} required>{printers.map((printer) => <option key={printer.id} value={printer.id}>{printer.name}</option>)}</select></label><label><span>จำนวนชุด</span><select defaultValue={route?.copies ?? 1} name="copies">{[1,2,3,4,5].map((copies) => <option key={copies} value={copies}>{copies} ชุด</option>)}</select></label><Feedback state={state} /><button className="primary-button" disabled={pending || (type === "ORDER_TICKET" && !stations.length)} type="submit">{!route ? <PrinterIcon kind="plus" /> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7" /></svg>}{pending ? "กำลังบันทึก…" : route ? "บันทึกเส้นทางงานพิมพ์" : "เพิ่มเส้นทางงานพิมพ์"}</button></form>;
}

function DeleteRouteForm({ branchId, routeId, name }: { branchId: string; routeId: string; name: string }) {
  const [state, action, pending] = useActionState(deletePrintRoute, initialState);
  return <form action={action} className="printer-inline-form"><input name="branchId" type="hidden" value={branchId} /><input name="routeId" type="hidden" value={routeId} /><ConfirmSubmitButton className="danger-button" disabled={pending} dialogClassName="printer-delete-dialog printer-route-delete-dialog" icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg>} title="ลบเส้นทางงานพิมพ์" titleText="ยืนยันลบเส้นทางงานพิมพ์" message={`ยืนยันลบเส้นทางงานพิมพ์ “${name}” ใช่หรือไม่?`}><PrinterIcon kind="delete" /><span className="sr-only">ลบเส้นทางงานพิมพ์</span></ConfirmSubmitButton><Feedback state={state} /></form>;
}

function JobControls({ branchId, job }: { branchId: string; job: Job }) {
  const [retryState, retryAction, retrying] = useActionState(retryPrintJob, initialState);
  const [reprintState, reprintAction, reprinting] = useActionState(reprintJob, initialState);
  if (job.status === "FAILED") return <form action={retryAction} className="printer-job-action"><input name="branchId" type="hidden" value={branchId} /><input name="jobId" type="hidden" value={job.id} /><button className="secondary-button" disabled={retrying} type="submit"><PrinterIcon kind="refresh" />{retrying ? "กำลังเข้าคิว…" : "ลองใหม่"}</button><Feedback state={retryState} /></form>;
  if (job.status === "PRINTED") return <MenuDialog title="พิมพ์ซ้ำ" trigger={<><PrinterIcon kind="refresh" />พิมพ์ซ้ำ</>}><form action={reprintAction} className="printer-form"><input name="branchId" type="hidden" value={branchId} /><input name="jobId" type="hidden" value={job.id} /><label><span>เหตุผลพิมพ์ซ้ำ</span><input maxLength={200} minLength={3} name="reason" placeholder="ระบุเหตุผลพิมพ์ซ้ำ" required /></label><ConfirmSubmitButton className="primary-button" disabled={reprinting} dialogClassName="printer-reprint-dialog" icon={<PrinterIcon />} title="พิมพ์ซ้ำ" titleText="ยืนยันพิมพ์ซ้ำ" tone="success" message={`ยืนยันพิมพ์ซ้ำ “${job.documentType === "RECEIPT" ? "ใบเสร็จ" : job.documentType === "ORDER_TICKET" ? "ใบสั่งอาหาร" : job.documentType === "TABLE_QR" ? "QR ประจำโต๊ะ" : "ทดสอบ"}” ใช่หรือไม่?`}>{reprinting ? "กำลังสร้าง…" : "พิมพ์ซ้ำ"}</ConfirmSubmitButton><Feedback state={reprintState} /></form></MenuDialog>;  return null;
}

function formatTime(value: string | null) {
  if (!value) return "ยังไม่เคยเชื่อมต่อ";
  return new Intl.DateTimeFormat("th-TH", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(new Date(value));
}

const statusLabels: Record<string, string> = { QUEUED: "รอพิมพ์", CLAIMED: "Agent รับแล้ว", PRINTED: "พิมพ์แล้ว", FAILED: "ผิดพลาด" };

export function PrinterManagement({ agents, branchId, jobs, printers, routes, stations }: { agents: Agent[]; branchId: string; jobs: Job[]; printers: Printer[]; routes: Route[]; stations: Station[] }) {
  const documentName = (type: string) => type === "ORDER_TICKET" ? "ใบสั่งอาหารไปครัว/บาร์" : type === "RECEIPT" ? "ใบเสร็จหลังรับชำระ" : type === "TABLE_QR" ? "QR สั่งอาหารประจำโต๊ะ" : "ทดสอบ";
  return <div className="printer-management">
    <section className="printer-section agents-section">
      <div className="printer-section-heading"><h2>Print Agent</h2><Link className="secondary-button printer-mobile-stations" href="/settings/stations" aria-label="จัดการจุดผลิต" title="จัดการจุดผลิต"><PrinterIcon kind="external" /></Link><MenuDialog title="สร้าง Print Agent" primary trigger={<><PrinterIcon kind="plus" />สร้าง Print Agent</>}><CreateAgentForm branchId={branchId} /></MenuDialog></div>
      <div className="printer-card-list">{agents.length ? agents.map(agent => <article className={`printer-card agent-card ${agent.isActive ? "" : "is-inactive"}`} key={agent.id}>
        <header><span className={`printer-status ${agent.isActive ? "active" : "inactive"}`}>{agent.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}</span><small>{agent.lastSeenAt ? `เชื่อมต่อล่าสุด ${formatTime(agent.lastSeenAt)}` : "รอติดตั้ง Agent"}{agent.version ? ` · v${agent.version}` : ""}</small></header>
        <h3>{agent.name}</h3>{agent.lastError ? <p className="printer-error">{agent.lastError}</p> : null}<AgentControls agent={agent} branchId={branchId} />
      </article>) : <p className="empty-state">ยังไม่มี Print Agent ในสาขานี้</p>}</div>
    </section>
    <section className="printer-section devices-section">
      <div className="printer-section-heading"><h2>อุปกรณ์เครื่องพิมพ์</h2><MenuDialog title="เพิ่มเครื่องพิมพ์ใหม่" primary trigger={<><PrinterIcon kind="plus" />เพิ่มเครื่องพิมพ์</>}><PrinterEditor agents={agents} branchId={branchId} /></MenuDialog></div>
      <div className="printer-card-list">{printers.length ? printers.map(printer => <article className={`printer-card device-card ${printer.isActive ? "" : "is-inactive"}`} key={printer.id}>
        <span className="printer-device-icon"><PrinterIcon /></span><span className={`printer-status ${printer.isActive ? "active" : "inactive"}`}>{printer.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}</span>
        <h3>{printer.name}</h3><p className="printer-device-paper"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 12h10M7 16h6M7 8h8" /><rect x="3" y="3" width="18" height="18" rx="2" /></svg>{printer.paperWidth} มม.</p><p className="printer-endpoint">{printer.connection === "NETWORK" ? "IP: " : "USB: "}{printer.endpoint ?? "ยังไม่ระบุ"}</p>
        <p className="printer-agent-name">Agent: {printer.printAgentName ?? "ยังไม่ผูก"}</p><PrinterControls agents={agents} branchId={branchId} printer={printer} />
      </article>) : <p className="empty-state">ยังไม่มีเครื่องพิมพ์ในสาขานี้</p>}</div>
    </section>
    <section className="printer-section routes-section">
      <div className="printer-section-heading"><h2>เส้นทางงานพิมพ์</h2><MenuDialog title="เพิ่มเส้นทางงานพิมพ์ใหม่" primary trigger={<><PrinterIcon kind="plus" />เพิ่มเส้นทางงานพิมพ์</>}><RouteCreator branchId={branchId} printers={printers.filter(printer => printer.isActive)} stations={stations} /></MenuDialog></div>
      <div className="printer-route-table-wrap"><table className="printer-route-table"><thead><tr><th>ประเภทเอกสาร</th><th>จุดผลิต</th><th>ส่งไปที่เครื่องพิมพ์</th><th>จำนวนชุด</th><th><span className="sr-only">จัดการ</span></th></tr></thead><tbody>
        {routes.length ? routes.map(route => <tr key={route.id}><td data-label="ประเภทเอกสาร"><span className="printer-table-label"><span className="printer-table-icon"><PrinterIcon kind="document" /></span>{documentName(route.documentType)}</span></td><td data-label="จุดผลิต">{route.stationName ?? "เคาน์เตอร์"}</td><td data-label="ส่งไปที่เครื่องพิมพ์"><span className="printer-table-label"><span className="printer-table-icon"><PrinterIcon /></span>{route.printerName}</span></td><td data-label="จำนวนชุด"><span className="printer-copy-count">{route.copies} ชุด</span></td><td className="printer-mobile-actions"><div className="printer-route-actions">
          <MenuDialog title="แก้ไขเส้นทางงานพิมพ์" trigger={<PrinterIcon kind="edit" />}><RouteCreator key={`${route.id}:${route.printerId}:${route.stationId}:${route.documentType}:${route.copies}`} branchId={branchId} printers={printers.filter(printer => printer.isActive || printer.id === route.printerId)} stations={stations} route={route} /></MenuDialog><DeleteRouteForm branchId={branchId} routeId={route.id} name={documentName(route.documentType)} />
        </div></td></tr>) : <tr><td colSpan={5} className="empty-state">ยังไม่ได้กำหนดเส้นทางงานพิมพ์</td></tr>}
      </tbody></table></div>
    </section>
    <section className="printer-section jobs-section"><div className="printer-section-heading"><h2>งานพิมพ์ล่าสุด</h2></div><div className="printer-job-table-wrap"><table className="printer-job-table"><thead><tr><th>รหัสงาน</th><th>เอกสาร</th><th>เครื่องพิมพ์</th><th>สถานะ</th><th>เวลา</th><th><span className="sr-only">จัดการ</span></th></tr></thead><tbody>
      {jobs.length ? jobs.map(job => <tr key={job.id}><td data-label="รหัสงาน"><code>{job.id.slice(-8)}</code><small>ลอง {job.attempts} ครั้ง</small></td><td data-label="เอกสาร">{documentName(job.documentType)}</td><td data-label="เครื่องพิมพ์">{job.printerName}</td><td data-label="สถานะ"><span className={`job-status ${job.status.toLowerCase()}`}>{statusLabels[job.status] ?? job.status}</span>{job.error ? <small className="job-error">{job.error}</small> : null}</td><td data-label="เวลา">{formatTime(job.printedAt ?? job.createdAt)}</td><td className="printer-mobile-actions"><JobControls branchId={branchId} job={job} /></td></tr>) : <tr><td className="empty-state" colSpan={6}>ยังไม่มีงานพิมพ์</td></tr>}
    </tbody></table></div></section>
  </div>;
}
