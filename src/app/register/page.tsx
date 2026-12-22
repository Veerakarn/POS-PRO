import Link from "next/link";
import Image from "next/image";
import "./register.css";
import { connection } from "next/server";

import { redirectAuthenticatedUser } from "@/app/auth-actions";
import { InitialSetupForm } from "@/components/initial-setup-form";
import { StandalonePageHeader } from "@/components/standalone-page-header";

export default async function RegisterPage() {
  await connection();
  await redirectAuthenticatedUser();

  return (
    <>
    <StandalonePageHeader title="สร้างบัญชีและร้าน" homeHref="/login" />
    <main className="setup-page register-reference">
      <section className="setup-intro">
        <Link href="/" className="register-brand"><Image src="/restaurant-logo.png" alt="โลโก้ร้าน F.A.A" width={40} height={40} /><strong>F.A.A Fun And Alcohol</strong></Link>
        <div className="register-story">
          <p className="eyebrow">เริ่มต้นร้านของคุณ</p>
          <h1>สร้างบัญชีเจ้าของ<br /><span>พร้อมเปิดร้านใหม่</span></h1>
          <p>สมัครด้วยอีเมลและ PIN พร้อมสร้างร้านและสาขาแรก<br />ข้อมูลและพนักงานของแต่ละร้านจะแยกจากกัน</p>
          <div className="register-steps-title">ขั้นตอนการเปิดร้าน</div>
          <ol className="register-steps" aria-label="ลำดับการเริ่มใช้งาน">
            <li className="current" aria-current="step"><b>01</b><div><strong>สร้างบัญชีและร้าน</strong><small>กรอกข้อมูลร้าน สาขาแรก และบัญชีเจ้าของ</small></div><span>ขั้นตอนนี้</span></li>
            <li><b>02</b><div><strong>เพิ่มเมนูและโต๊ะ</strong><small>ตั้งค่าเมนูและผังโต๊ะใน Back Office</small></div></li>
            <li><b>03</b><div><strong>เปิดรับออเดอร์</strong><small>เริ่มรับออเดอร์จากโต๊ะได้เมื่อร้านพร้อม</small></div></li>
          </ol>
        </div>
        <footer className="register-intro-footer">RESTAURANT WORKSPACE</footer>
      </section>
      <section className="setup-card">
        <div className="setup-card-heading">
          <p className="eyebrow">สำหรับเจ้าของร้านใหม่</p>
          <h2>บัญชีและรายละเอียดร้าน</h2>
          <p>เมื่อสมัครสำเร็จ คุณจะเข้าสู่ Back Office ของร้านใหม่ทันที และเพิ่มพนักงานได้ภายหลัง</p>
        </div>
        <InitialSetupForm mode="register" />
      </section>
    </main>
    </>
  );
}
