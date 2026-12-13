import Image from "next/image";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PosIcon } from "@/components/pos-icon";
import "./home-page.css";

const modules = [
  { href: "/pos", title: "Counter", description: "เปิดโต๊ะ รับออเดอร์ เช็กบิล และรับชำระเงิน", action: "เปิดหน้าเคาน์เตอร์", icon: "tables" as const },
  { href: "/q/demo/a01", title: "QR Ordering", description: "ระบบสั่งอาหารบนสมาร์ตโฟนและแท็บเล็ต", action: "เปิดหน้ารายการ", icon: "qr" as const },
  { href: "/dashboard", title: "Back Office", description: "ภาพรวมสาขา เมนู จุดผลิต และความพร้อมของระบบ", action: "เปิดภาพรวมร้าน", icon: "receipt" as const },
];
const shortcuts = [
  { href: "/settings/menu", title: "จัดการเมนูและราคา", icon: "food" as const },
  { href: "/settings/tables", title: "จัดการโต๊ะและ QR", icon: "qr" as const },
  { href: "/settings/staff", title: "พนักงานและสิทธิ์", icon: "guests" as const },
  { href: "/reports", title: "รายงานยอดขาย", icon: "receipt" as const },
];

export default function HomePage() {
  return <AppShell><main className="home-reference">
    <section className="home-welcome">
      <Image src="/restaurant-welcome.webp" alt="บรรยากาศภายในร้าน" fill priority sizes="(max-width: 760px) 100vw, 1400px" />
      <div><h1>ยินดีต้อนรับสู่ F.A.A</h1><p>ทุกจังหวะของร้านอยู่ในระบบเดียว</p></div>
    </section>
    <section className="home-modules" aria-label="เลือกส่วนการทำงาน">{modules.map(module => <article className="home-module" key={module.href}>
      <div className="home-module-title"><span className="home-icon"><PosIcon name={module.icon} /></span><h2>{module.title}</h2></div>
      <p>{module.description}</p><Link href={module.href}>{module.action}<PosIcon name="arrow" /></Link>
    </article>)}</section>
    <div className="home-bottom-grid">
      <section className="home-summary"><h2>ภาพรวมร้านวันนี้</h2><div className="home-summary-grid">
        <Link href="/reports"><PosIcon name="receipt" /><span>ยอดขายวันนี้</span><strong>—</strong></Link>
        <Link href="/requests"><PosIcon name="food" /><span>คำขอจากโต๊ะ</span><strong>— <small>รายการ</small></strong></Link>
        <Link href="/settings/printers"><PosIcon name="qr" /><span>Print Agent</span><strong>— <small>เครื่อง</small></strong></Link>
      </div><p className="home-summary-note">เข้าสู่ระบบเพื่อดูข้อมูลล่าสุดของร้าน</p></section>
      <section className="home-shortcuts"><h2>ตั้งค่าด่วน</h2><div>{shortcuts.map(item => <Link href={item.href} key={item.title}><PosIcon name={item.icon} /><span>{item.title}</span><b aria-hidden="true">›</b></Link>)}</div></section>
    </div>
  </main></AppShell>;
}
