import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";

import { redirectAuthenticatedUser } from "@/app/auth-actions";
import { AccessForm } from "@/components/access-form";
import { StandalonePageHeader } from "@/components/standalone-page-header";
import { getAccessSetupStatus } from "@/lib/access-setup";

export default async function LoginPage() {
  await connection();
  await redirectAuthenticatedUser();
  const setupStatus = await getAccessSetupStatus();

  return (
    <>
    <StandalonePageHeader title="เข้าสู่ระบบร้าน" homeHref="/" />
    <main className="access-page login-page">
      <div className="login-layout">
        <section aria-label="เกี่ยวกับ F.A.A Fun And Alcohol" className="login-story">
          <Link className="login-brand" href="/"><Image src="/restaurant-logo.png" alt="โลโก้ร้าน F.A.A" width={40} height={40} /><strong>F.A.A Fun And Alcohol</strong></Link>
          <div className="login-story-content">
            <p className="eyebrow">RESTAURANT WORKSPACE</p>
            <h2>ทุกจังหวะของร้าน<br />อยู่ในหน้าจอเดียว</h2>
            <p>ตั้งแต่เปิดโต๊ะ รับออเดอร์ ไปจนถึงดูรายงาน จัดการงานหน้าร้านได้อย่างต่อเนื่อง</p>
            <div className="login-story-points">
              <span>โต๊ะและออเดอร์</span><span>ครัวและบาร์</span><span>ยอดขายและสต็อก</span>
            </div>
          </div>
        </section>
        <section className="access-card login-card">
          <p className="eyebrow">ยินดีต้อนรับกลับ</p>
          <h1>เข้าสู่ระบบร้าน</h1>
          <p>ใช้อีเมลและ PIN ของคุณเพื่อเข้าถึงหน้าจอตามสิทธิ์ที่ได้รับ</p>
          <AccessForm mode="login" />
          <Link className="access-link" href="/register">ยังไม่มีบัญชี? สร้างบัญชีและร้านใหม่</Link>
          {setupStatus === "claim" ? (
            <Link className="access-link" href="/access/claim">เพิ่งตั้งค่าร้านครั้งแรก? เปิดใช้บัญชีเจ้าของ</Link>
          ) : null}
        </section>
      </div>
    </main>
    </>
  );
}
