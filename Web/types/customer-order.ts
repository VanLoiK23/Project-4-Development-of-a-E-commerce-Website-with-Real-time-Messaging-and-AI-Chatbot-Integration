import type { BadgeProps } from "@/components/ui/Badge";

export type OrderTabKey = "not-finish" | "finish";

export type PaymentStatusType = "PENDING" | "COMPLETED" | "FAILED" | string;

export interface CustomerOrderSummary {
  id: number;
  thoiGian: string | null;
  tongTien: number;
  makh: number | null;
  codeCart: string;
  status: number;
  payment: string | null;
  cartShipping: number | null;
  discountCode: number | null;
  save: string | null;
  feeTransport: number | null;
  feeback: string | null;
  updatedAt: string | null;
  statusPayment: PaymentStatusType | null;
}

export interface SpringPage<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface CustomerOrderSummaryInfo {
  id: number;
  fullName: string | null;
  email: string | null;
  phone: string | null;
}

export interface CustomerOrderShippingInfo {
  shippingId: number;
  recipientName: string | null;
  phone: string | null;
  addressDetail: string | null;
  district: string | null;
  province: string | null;
  fullAddress: string | null;
}

export interface CustomerOrderItem {
  itemId: number;
  productId: number | null;
  productName: string | null;
  slug: string | null;
  thumbnail: string | null;
  variantId: number | null;
  color: string | null;
  ram: string | null;
  rom: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface CustomerOrderDetail {
  id: number;
  codeCart: string;
  thoiGian: string | null;
  updatedAt: string | null;
  status: number;
  statusLabel: string;
  payment: string | null;
  statusPayment: PaymentStatusType | null;
  feeback: string | null;
  note: string | null;
  customer: CustomerOrderSummaryInfo | null;
  shippingInfo: CustomerOrderShippingInfo | null;
  subtotal: number;
  feeTransport: number;
  discountCode: string | null;
  discountAmount: number;
  tongTien: number;
  items: CustomerOrderItem[];
  totalItems: number;
}

export interface CustomerCommentResponse {
  id: number;
  externalReviewId?: string | null;
  content: string;
  rate: number;
  img: string;
  hasMedia?: number;
  helpfulCount?: number;
  variantLabel?: string | null;
  verified?: number;
  idUser?: number | null;
  idSp?: number | null;
  feedback?: number | null;
  feedbackContent?: string | null;
  nhanVien?: string | null;
  ngayPhanHoi?: string | null;
  orderId?: number | null;
  ngayDanhGia?: string | null;
}

export interface SaveCustomerCommentRequest {
  orderId: number;
  maphienbansp: number;
  rate: number;
  content: string;
  img: string;
}

export interface SaveCustomerCommentPayload extends SaveCustomerCommentRequest {
  file?: File | null;
}

export interface NotFinishStatusFilterOption {
  value: string;
  label: string;
}

export const NOT_FINISH_STATUS_FILTERS: NotFinishStatusFilterOption[] = [
  { value: "", label: "Tất cả" },
  { value: "0", label: "Chờ xác nhận" },
  { value: "1", label: "Đang chuẩn bị hàng" },
  { value: "2", label: "Đang bàn giao vận chuyển" },
  { value: "3", label: "Đang giao hàng" },
  { value: "-2", label: "Đang xử lý yêu cầu hủy" },
  { value: "-1", label: "Đã hủy bởi cửa hàng" },
  { value: "-3", label: "Đã hủy đơn" },
];

export const CANCEL_REASON_SUGGESTIONS: string[] = [
  "Tôi muốn thay đổi địa chỉ / số điện thoại nhận hàng",
  "Tôi muốn đổi sản phẩm hoặc phiên bản khác",
  "Tôi tìm thấy mức giá tốt hơn",
  "Tôi đặt nhầm đơn hàng",
  "Không còn nhu cầu mua nữa",
];

export interface OrderStatusMeta {
  label: string;
  badgeVariant: NonNullable<BadgeProps["variant"]>;
  pillClassName: string;
}

export function getOrderStatusMeta(status?: number | null, customLabel?: string | null): OrderStatusMeta {
  switch (status) {
    case 0:
      return {
        label: customLabel || "Chờ xác nhận",
        badgeVariant: "warning",
        pillClassName: "bg-warn-soft text-warn border border-warn/20",
      };
    case 1:
      return {
        label: customLabel || "Đang chuẩn bị hàng",
        badgeVariant: "info",
        pillClassName: "bg-info-soft text-info border border-info/20",
      };
    case 2:
      return {
        label: customLabel || "Đang bàn giao vận chuyển",
        badgeVariant: "info",
        pillClassName: "bg-info-soft text-info border border-info/20",
      };
    case 3:
      return {
        label: customLabel || "Đang giao hàng",
        badgeVariant: "info",
        pillClassName: "bg-info-soft text-info border border-info/20",
      };
    case 4:
      return {
        label: customLabel || "Đã giao thành công",
        badgeVariant: "success",
        pillClassName: "bg-success-soft text-success border border-success/20",
      };
    case -2:
      return {
        label: customLabel || "Đang xử lý yêu cầu hủy",
        badgeVariant: "danger",
        pillClassName: "bg-danger-soft text-danger border border-danger/20",
      };
    case -1:
      return {
        label: customLabel || "Đã hủy bởi cửa hàng",
        badgeVariant: "danger",
        pillClassName: "bg-danger-soft text-danger border border-danger/20",
      };
    case -3:
      return {
        label: customLabel || "Đã hủy đơn",
        badgeVariant: "default",
        pillClassName: "bg-surface-subtle text-ink-2 border border-line",
      };
    default:
      return {
        label: customLabel || "Đang cập nhật trạng thái",
        badgeVariant: "default",
        pillClassName: "bg-surface-subtle text-ink-2 border border-line",
      };
  }
}

export function getPaymentStatusMeta(statusPayment?: PaymentStatusType | null): {
  label: string;
  badgeVariant: NonNullable<BadgeProps["variant"]>;
} {
  const normalized = (statusPayment || "").toUpperCase();
  if (normalized === "COMPLETED") {
    return { label: "Đã thanh toán", badgeVariant: "success" };
  }
  if (normalized === "FAILED") {
    return { label: "Thanh toán thất bại", badgeVariant: "danger" };
  }
  return { label: "Chờ thanh toán", badgeVariant: "warning" };
}

export function getPaymentMethodLabel(payment?: string | null): string {
  const normalized = (payment || "").trim().toUpperCase();
  if (normalized === "MOMO") return "Ví MoMo";
  if (normalized === "VNPAY") return "VNPay";
  if (normalized === "COD") return "Thanh toán khi nhận hàng (COD)";
  return payment || "Chưa xác định";
}

export function formatOrderDateTime(dateInput?: string | null): string {
  if (!dateInput) return "—";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return dateInput;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatVariantLabel(item: Pick<CustomerOrderItem, "ram" | "rom" | "color">): string {
  return [item.ram, item.rom, item.color].filter(Boolean).join(" • ");
}
