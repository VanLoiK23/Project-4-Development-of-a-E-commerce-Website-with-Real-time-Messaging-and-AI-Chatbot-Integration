import type {
  CustomerOrderDetail,
  CustomerOrderItem,
  CustomerOrderShippingInfo,
  CustomerOrderSummaryInfo,
  PaymentStatusType,
} from "@/types/customer-order";

export type {
  CustomerOrderDetail,
  CustomerOrderItem,
  CustomerOrderShippingInfo,
  CustomerOrderSummaryInfo,
  PaymentStatusType,
};

export type OrderTimeRange = "TODAY" | "YESTERDAY" | "THIS_WEEK" | "THIS_MONTH";

export type AdminOrderSortField =
  | "thoiGian"
  | "updatedAt"
  | "tongTien"
  | "status"
  | "codeCart"
  | "id";

export type SortDirection = "asc" | "desc";

export type AdminOrderViewMode = "active" | "archived";

export interface PagedModelMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface SpringPagedModel<T> {
  content: T[];
  page: PagedModelMetadata;
}

export interface PhieuXuatResponse {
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

export type OrderDetailResponse = CustomerOrderDetail;
export interface AdminOrderFilterParams {
  codeCart?: string;
  timeRange?: OrderTimeRange | "";
  status?: number | null;
  sortBy?: AdminOrderSortField;
  direction?: SortDirection;
  page?: number;
  size?: number;
}

export type AdminOrderStatusTone =
  | "amber"
  | "info"
  | "tech"
  | "indigo"
  | "success"
  | "danger"
  | "warning-danger"
  | "sale"
  | "neutral";

export interface AdminOrderStatusVisual {
  status: number;
  label: string;
  shortLabel: string;
  tone: AdminOrderStatusTone;
  badgeContainerClass: string;
  badgeTextClass: string;
  dotClass: string;
  iconColor: string;
  nextActionLabel?: string;
}

export const NEXT_ORDER_STATUS: Record<number, number> = {
  0: 1,
  1: 2,
  2: 3,
  3: 4,
};


export const ARCHIVABLE_ORDER_STATUSES = new Set<number>([4, -1, -3]);

export const CANCELLABLE_ORDER_STATUSES = new Set<number>([0, 1, 2, 3]);

export const ADMIN_ORDER_STATUS_MAP: Record<number, AdminOrderStatusVisual> = {
  0: {
    status: 0,
    label: "Chờ xác nhận",
    shortLabel: "Chờ duyệt",
    tone: "amber",
    badgeContainerClass: "bg-warn-soft border border-warn/35",
    badgeTextClass: "text-warn",
    dotClass: "bg-warn",
    iconColor: "#B45309",
    nextActionLabel: "Duyệt & Chuẩn bị hàng",
  },
  1: {
    status: 1,
    label: "Đang chuẩn bị hàng",
    shortLabel: "Chuẩn bị",
    tone: "info",
    badgeContainerClass: "bg-info-soft border border-info/30",
    badgeTextClass: "text-info",
    dotClass: "bg-info",
    iconColor: "#0369A1",
    nextActionLabel: "Bàn giao vận chuyển",
  },
  2: {
    status: 2,
    label: "Đang bàn giao vận chuyển",
    shortLabel: "Bàn giao VC",
    tone: "tech",
    badgeContainerClass: "bg-tech-soft border border-tech/40",
    badgeTextClass: "text-tech",
    dotClass: "bg-tech",
    iconColor: "#0284C7",
    nextActionLabel: "Chuyển đang giao hàng",
  },
  3: {
    status: 3,
    label: "Đang giao hàng",
    shortLabel: "Đang giao",
    tone: "indigo",
    badgeContainerClass: "bg-info border border-info",
    badgeTextClass: "text-ink-inverse",
    dotClass: "bg-info",
    iconColor: "#FFFFFF",
    nextActionLabel: "Xác nhận giao thành công",
  },
  4: {
    status: 4,
    label: "Giao hàng thành công",
    shortLabel: "Hoàn tất",
    tone: "success",
    badgeContainerClass: "bg-success-soft border border-success/35",
    badgeTextClass: "text-success",
    dotClass: "bg-success",
    iconColor: "#15803D",
  },
  [-2]: {
    status: -2,
    label: "Đang xử lý yêu cầu hủy",
    shortLabel: "Yêu cầu hủy",
    tone: "warning-danger",
    badgeContainerClass: "bg-warn-soft border border-danger/35",
    badgeTextClass: "text-danger",
    dotClass: "bg-danger",
    iconColor: "#B91C1C",
  },
  [-1]: {
    status: -1,
    label: "Đã hủy bởi cửa hàng",
    shortLabel: "Shop hủy",
    tone: "danger",
    badgeContainerClass: "bg-danger-soft border border-danger/35",
    badgeTextClass: "text-danger",
    dotClass: "bg-danger",
    iconColor: "#B91C1C",
  },
  [-3]: {
    status: -3,
    label: "Đã hủy đơn",
    shortLabel: "Đã hủy",
    tone: "sale",
    badgeContainerClass: "bg-sale-soft border border-sale/30",
    badgeTextClass: "text-sale",
    dotClass: "bg-sale",
    iconColor: "#BE123C",
  },
};

export function getAdminOrderStatusVisual(
  status?: number | null,
  customLabel?: string | null
): AdminOrderStatusVisual {
  if (typeof status === "number" && ADMIN_ORDER_STATUS_MAP[status]) {
    const base = ADMIN_ORDER_STATUS_MAP[status];
    return customLabel ? { ...base, label: customLabel } : base;
  }

  return {
    status: status ?? -99,
    label: customLabel || "Đang cập nhật trạng thái",
    shortLabel: "Khác",
    tone: "neutral",
    badgeContainerClass: "bg-surface-subtle border border-line",
    badgeTextClass: "text-ink-2",
    dotClass: "bg-ink-3",
    iconColor: "#5A5D68",
  };
}

export function getNextOrderStatus(status?: number | null): number | null {
  if (typeof status !== "number") return null;
  return NEXT_ORDER_STATUS[status] ?? null;
}

export function canArchiveOrder(status?: number | null): boolean {
  return typeof status === "number" && ARCHIVABLE_ORDER_STATUSES.has(status);
}

export function canStaffCancelOrder(status?: number | null): boolean {
  return typeof status === "number" && CANCELLABLE_ORDER_STATUSES.has(status);
}

export function getOrderPaymentReadinessError(
  order: Pick<PhieuXuatResponse, "status" | "payment" | "statusPayment">
): string | null {
  if (order.status !== 0) return null;

  const paymentStatus = String(order.statusPayment || "").toUpperCase();
  if (paymentStatus === "FAILED") {
    return "Đơn hàng đã hết hạn hoặc thanh toán thất bại, không thể duyệt.";
  }

  const method = (order.payment || "").trim().toUpperCase();
  const isCod = method === "" || method === "COD";
  if (!isCod && paymentStatus !== "COMPLETED") {
    return "Đơn thanh toán online chưa hoàn tất thanh toán, chưa thể duyệt.";
  }

  return null;
}

export function formatAdminOrderDateTime(dateInput?: string | null): string {
  if (!dateInput) return "—";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${hours}:${minutes} ${day}/${month}/${year}`;
}

export function safeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function toOrderSummary(detail: OrderDetailResponse): PhieuXuatResponse {
  const numericDiscount = detail.discountCode
    ? Number(detail.discountCode)
    : null;
  return {
    id: detail.id,
    thoiGian: detail.thoiGian ?? null,
    tongTien: safeNumber(detail.tongTien, 0),
    makh: detail.customer?.id ?? null,
    codeCart: detail.codeCart || `#${detail.id}`,
    status: detail.status,
    payment: detail.payment ?? null,
    cartShipping: detail.shippingInfo?.shippingId ?? null,
    discountCode:
      numericDiscount !== null && Number.isFinite(numericDiscount)
        ? numericDiscount
        : null,
    save: detail.note ?? null,
    feeTransport: safeNumber(detail.feeTransport, 0),
    feeback: detail.feeback ?? null,
    updatedAt: detail.updatedAt ?? null,
    statusPayment: detail.statusPayment ?? null,
  };
}

export const ADMIN_ORDER_STATUS_OPTIONS: {
  value: string;
  label: string;
}[] = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "0", label: "Chờ xác nhận" },
  { value: "1", label: "Đang chuẩn bị hàng" },
  { value: "2", label: "Đang bàn giao vận chuyển" },
  { value: "3", label: "Đang giao hàng" },
  { value: "4", label: "Giao hàng thành công" },
  { value: "-2", label: "Đang xử lý yêu cầu hủy" },
  { value: "-1", label: "Đã hủy bởi cửa hàng" },
  { value: "-3", label: "Đã hủy đơn" },
];

export const ADMIN_ORDER_QUICK_TABS: {
  value: string;
  label: string;
}[] = [
  { value: "", label: "Tất cả" },
  { value: "0", label: "Chờ xác nhận" },
  { value: "1", label: "Đang chuẩn bị" },
  { value: "2", label: "Bàn giao VC" },
  { value: "3", label: "Đang giao" },
  { value: "4", label: "Thành công" },
  { value: "-2", label: "Yêu cầu hủy" },
  { value: "-1", label: "Shop hủy" },
  { value: "-3", label: "Đã hủy" },
];

export const ORDER_TIME_RANGE_OPTIONS: {
  value: OrderTimeRange | "";
  label: string;
}[] = [
  { value: "", label: "Mọi thời gian" },
  { value: "TODAY", label: "Hôm nay" },
  { value: "YESTERDAY", label: "Hôm qua" },
  { value: "THIS_WEEK", label: "Tuần này" },
  { value: "THIS_MONTH", label: "Tháng này" },
];

export type AdminOrderSortValue = `${AdminOrderSortField}:${SortDirection}`;

export const ADMIN_ORDER_SORT_OPTIONS: {
  value: AdminOrderSortValue;
  label: string;
}[] = [
  { value: "thoiGian:desc", label: "Ngày đặt: Mới nhất" },
  { value: "thoiGian:asc", label: "Ngày đặt: Cũ nhất" },
  { value: "updatedAt:desc", label: "Cập nhật gần nhất" },
  { value: "tongTien:desc", label: "Tổng tiền: Cao → Thấp" },
  { value: "tongTien:asc", label: "Tổng tiền: Thấp → Cao" },
  { value: "status:asc", label: "Trạng thái tăng dần" },
  { value: "codeCart:asc", label: "Mã đơn: A → Z" },
];

export const ADMIN_CANCEL_REASON_SUGGESTIONS: string[] = [
  "Sản phẩm tạm hết hàng trong kho",
  "Không liên hệ được với khách hàng để xác nhận",
  "Thông tin địa chỉ giao hàng chưa chính xác",
  "Đơn hàng nghi ngờ trùng lặp / đặt nhầm",
  "Khách hàng yêu cầu hủy qua hotline",
];

export const ADMIN_REJECT_CANCEL_SUGGESTIONS: string[] = [
  "Đơn hàng đã được đóng gói và đang chờ bàn giao vận chuyển",
  "Cửa hàng đã liên hệ xác nhận khách vẫn tiếp tục nhận đơn",
  "Đơn hàng đang trên tuyến giao, không thể hủy ngang",
];
