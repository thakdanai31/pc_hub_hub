import { OrderStatus, PaymentStatus, UserRole, ClaimStatus } from "../models/domain.models";

export function orderStatusLabel(status: OrderStatus): string {
  const labels: Record<OrderStatus, string> = {
    PENDING_PAYMENT: "รอชำระเงิน",
    WAITING_PAYMENT_REVIEW: "รอตรวจสอบ",
    PAYMENT_REJECTED: "ปฏิเสธ",
    CONFIRMED: "ยืนยันคำสั่งซื้อ",
    PREPARING: "กำลังจัดเตรียมสินค้า",
    SHIPPED: "จัดส่งแล้ว",
    DELIVERED: "สำเร็จ",
    CANCELLED: "ยกเลิกคำสั่งซื้อ",
  };
  return labels[status] || status;
}

export function orderStatusTone(status: OrderStatus): string {
  const tones: Record<OrderStatus, string> = {
    PENDING_PAYMENT: "badge-info",
    WAITING_PAYMENT_REVIEW: "badge-info",
    PAYMENT_REJECTED: "badge-danger",
    CONFIRMED: "badge-success",
    PREPARING: "badge-success",
    SHIPPED: "badge-success",
    DELIVERED: "badge-success",
    CANCELLED: "badge-danger",
  };
  return tones[status] || "badge-info";
}

export function paymentStatusLabel(status: PaymentStatus): string {
  const labels: Record<PaymentStatus, string> = {
    AWAITING_SLIP: "รอส่งหลักฐานการโอน",
    WAITING_REVIEW: "รอตรวจสอบ",
    APPROVED: "ชำระเงินสำเร็จ",
    REJECTED: "ชำระเงินไม่ถูกต้อง",
    COD_PENDING: "รอชำระปลายทาง",
    COD_PAID: "ชำระเงินแล้ว",
    CANCELLED: "ยกเลิกแล้ว",
  };
  return labels[status] || status;
}

export function paymentStatusTone(status: PaymentStatus): string {
  const tones: Record<PaymentStatus, string> = {
    AWAITING_SLIP: "badge-info",
    WAITING_REVIEW: "badge-info",
    APPROVED: "badge-success",
    REJECTED: "badge-danger",
    COD_PENDING: "badge-info",
    COD_PAID: "badge-success",
    CANCELLED: "badge-danger",
  };
  return tones[status] || "badge-info";
}

export function paymentMethodLabel(method: string): string {
  const labels: Record<string, string> = {
    PROMPTPAY_QR: "พร้อมเพย์ QR",
    COD: "เก็บเงินปลายทาง",
  };
  return labels[method] || method;
}

export function roleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    ADMIN: "ผู้ดูแลระบบ",
    STAFF: "เจ้าหน้าที่",
    CUSTOMER: "ลูกค้าพรีเมียม",
  };
  return labels[role] || role;
}

export function claimStatusLabel(status: ClaimStatus): string {
  const labels: Record<ClaimStatus, string> = {
    PENDING: "รอดำเนินการ",
    IN_REVIEW: "กำลังตรวจสอบ",
    SENT_TO_MANUFACTURER: "ส่งเคลมศูนย์",
    COMPLETED: "ส่งคืนลูกค้า (สำเร็จ)",
    REJECTED: "ปฏิเสธการเคลม",
  };
  return labels[status] || status;
}

export function claimStatusTone(status: ClaimStatus): string {
  const tones: Record<ClaimStatus, string> = {
    PENDING: "badge-info",
    IN_REVIEW: "badge-info",
    SENT_TO_MANUFACTURER: "badge-info",
    COMPLETED: "badge-success",
    REJECTED: "badge-danger",
  };
  return tones[status] || "badge-info";
}
