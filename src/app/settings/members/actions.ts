"use server";
import { revalidatePath } from "next/cache";
import { requireOrganizationPermission } from "@/lib/auth";
import { db } from "@/lib/db";
export async function saveMember(_: { error?: string; success?: string }, data: FormData): Promise<{error?:string;success?:string}> {
 const user=await requireOrganizationPermission("organization.manage"); const id=String(data.get("id") ?? ""); const name=String(data.get("name") ?? "").trim(); const phone=String(data.get("phone") ?? "").replace(/[\s-]/g,"");
 if(!name || name.length>100 || !/^0\d{8,9}$/.test(phone)) return {error:"กรอกชื่อและเบอร์โทรศัพท์ 9–10 หลักให้ถูกต้อง"};
 try { if(id){const changed=await db.customerMember.updateMany({where:{id,organizationId:user.organizationId,isActive:true},data:{name,phone}});if(!changed.count)return {error:"ไม่พบสมาชิกที่แก้ไขได้"};}else await db.customerMember.create({data:{organizationId:user.organizationId,name,phone}});revalidatePath("/settings/members");return {success:"บันทึกข้อมูลสมาชิกแล้ว"}; }catch{return {error:"บันทึกไม่สำเร็จ กรุณาตรวจสอบเบอร์โทรศัพท์ซ้ำ"};}
}
export async function removeMember(_: {error?:string;success?:string},data:FormData):Promise<{error?:string;success?:string}>{const user=await requireOrganizationPermission("organization.manage");const id=String(data.get("id")??"");const result=await db.customerMember.updateMany({where:{id,organizationId:user.organizationId,isActive:true},data:{isActive:false}});revalidatePath("/settings/members");return result.count?{success:"ลบสมาชิกจากการใช้งานแล้ว ประวัติแต้มยังคงอยู่"}:{error:"ไม่พบสมาชิก"};}
