export const auditCategories = [
  { label: "ภาพรวม", pages: [{ value: "Organization", label: "ร้าน" }] },
  { label: "หน้าร้าน", pages: [
    { value: "TableSession", label: "การใช้โต๊ะ" }, { value: "Order", label: "รายการสั่งอาหาร" },
    { value: "OrderItem", label: "รายการอาหาร" }, { value: "ServiceRequest", label: "คำขอจากโต๊ะ" },
    { value: "CashShift", label: "กะเงินสด" }, { value: "Bill", label: "บิล" },
    { value: "Payment", label: "การชำระเงิน" }, { value: "Refund", label: "การคืนเงิน" },
  ] },
  { label: "จัดการร้าน", pages: [
    { value: "Ingredient", label: "วัตถุดิบ" }, { value: "Recipe", label: "สูตรอาหาร" },
    { value: "StockMovement", label: "ความเคลื่อนไหวสต็อก" }, { value: "RestaurantTable", label: "โต๊ะและคิวอาร์โค้ด" },
    { value: "MenuCategory", label: "หมวดหมู่เมนู" }, { value: "MenuItem", label: "เมนู" },
    { value: "MembershipSettings", label: "สมาชิกและแต้ม" },
  ] },
  { label: "การตั้งค่า", pages: [
    { value: "Branch", label: "สาขา" }, { value: "User", label: "พนักงาน" },
    { value: "Role", label: "บทบาท" }, { value: "RoleAssignment", label: "สิทธิ์พนักงาน" },
    { value: "ProductionStation", label: "จุดผลิต" }, { value: "PaymentMethodSetting", label: "ช่องทางรับเงิน" },
    { value: "PrintAgent", label: "ตัวเชื่อมเครื่องพิมพ์" }, { value: "Printer", label: "เครื่องพิมพ์" },
    { value: "MenuItemStation", label: "เส้นทางเมนูไปจุดผลิต" }, { value: "PrintJob", label: "งานพิมพ์" },
    { value: "PrintRoutingRule", label: "เส้นทางงานพิมพ์" },
  ] },
];
