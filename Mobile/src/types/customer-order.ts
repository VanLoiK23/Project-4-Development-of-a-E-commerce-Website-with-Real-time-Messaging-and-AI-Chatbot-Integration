import type { BadgeProps } from "@/components/ui/Badge";

export type OrderStatusFilterKey =
  | "all"
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "-2"
  | "-1"
  | "-3";

export type OrderSortKey = "newest" | "oldest" | "price_desc" | "price_asc";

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

export interface NativeUploadFile {
  uri: string;
  name: string;
  type: string;
  fileSize?: number;
}

export interface SaveCustomerCommentPayload extends SaveCustomerCommentRequest {
  file?: NativeUploadFile | File | null;
}

export interface OrderStatusTabItem {
  key: OrderStatusFilterKey;
  label: string;
  shortLabel: string;
  statusValue: number | null;
}

export const ORDER_STATUS_TABS: OrderStatusTabItem[] = [
  { key: "all", label: "Tất cả", shortLabel: "Tất cả", statusValue: null },
  {
    key: "0",
    label: "Chờ xác nhận",
    shortLabel: "Chờ xác nhận",
    statusValue: 0,
  },
  {
    key: "1",
    label: "Đang chuẩn bị hàng",
    shortLabel: "Đang chuẩn bị",
    statusValue: 1,
  },
  {
    key: "2",
    label: "Đang bàn giao vận chuyển",
    shortLabel: "Bàn giao VC",
    statusValue: 2,
  },
  {
    key: "3",
    label: "Đang giao hàng",
    shortLabel: "Đang giao",
    statusValue: 3,
  },
  {
    key: "4",
    label: "Đã giao thành công",
    shortLabel: "Đã giao",
    statusValue: 4,
  },
  {
    key: "-2",
    label: "Đang xử lý yêu cầu hủy",
    shortLabel: "Yêu cầu hủy",
    statusValue: -2,
  },
  {
    key: "-1",
    label: "Đã hủy bởi cửa hàng",
    shortLabel: "Shop hủy",
    statusValue: -1,
  },
  { key: "-3", label: "Đã hủy đơn", shortLabel: "Đã hủy", statusValue: -3 },
];

export interface OrderSortOption {
  key: OrderSortKey;
  label: string;
  description: string;
  sortBy: "thoiGian" | "tongTien";
  direction: "asc" | "desc";
}

export const ORDER_SORT_OPTIONS: OrderSortOption[] = [
  {
    key: "newest",
    label: "Mới nhất",
    description: "Đơn đặt gần đây nhất",
    sortBy: "thoiGian",
    direction: "desc",
  },
  {
    key: "oldest",
    label: "Cũ nhất",
    description: "Đơn đặt lâu nhất trước",
    sortBy: "thoiGian",
    direction: "asc",
  },
  {
    key: "price_desc",
    label: "Giá giảm dần",
    description: "Tổng tiền cao đến thấp",
    sortBy: "tongTien",
    direction: "desc",
  },
  {
    key: "price_asc",
    label: "Giá tăng dần",
    description: "Tổng tiền thấp đến cao",
    sortBy: "tongTien",
    direction: "asc",
  },
];

export type OrderStatusCounts = Record<OrderStatusFilterKey, number>;

export const EMPTY_ORDER_STATUS_COUNTS: OrderStatusCounts = {
  all: 0,
  "0": 0,
  "1": 0,
  "2": 0,
  "3": 0,
  "4": 0,
  "-2": 0,
  "-1": 0,
  "-3": 0,
};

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
}

export function getOrderStatusMeta(
  status?: number | null,
  customLabel?: string | null
): OrderStatusMeta {
  switch (status) {
    case 0:
      return {
        label: customLabel || "Chờ xác nhận",
        badgeVariant: "warning",
      };
    case 1:
      return {
        label: customLabel || "Đang chuẩn bị hàng",
        badgeVariant: "info",
      };
    case 2:
      return {
        label: customLabel || "Đang bàn giao vận chuyển",
        badgeVariant: "info",
      };
    case 3:
      return {
        label: customLabel || "Đang giao hàng",
        badgeVariant: "info",
      };
    case 4:
      return {
        label: customLabel || "Đã giao thành công",
        badgeVariant: "success",
      };
    case -2:
      return {
        label: customLabel || "Đang xử lý yêu cầu hủy",
        badgeVariant: "danger",
      };
    case -1:
      return {
        label: customLabel || "Đã hủy bởi cửa hàng",
        badgeVariant: "danger",
      };
    case -3:
      return {
        label: customLabel || "Đã hủy đơn",
        badgeVariant: "default",
      };
    default:
      return {
        label: customLabel || "Đang cập nhật trạng thái",
        badgeVariant: "default",
      };
  }
}

export function getPaymentStatusMeta(
  statusPayment?: PaymentStatusType | null
): {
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
  if (Number.isNaN(date.getTime())) return String(dateInput);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

export function formatVariantLabel(
  item: Pick<CustomerOrderItem, "ram" | "rom" | "color">
): string {
  return [item.ram, item.rom, item.color].filter(Boolean).join(" • ");
}
