import type {
  CustomerOrderDetail,
  CustomerOrderItem,
  CustomerOrderShippingInfo,
  CustomerOrderSummaryInfo,
  PaymentStatusType,
} from "@/types/customer-order";
import type { PagedModelMetadata, SpringPagedModel } from "@/types/admin-account";

export type {
  CustomerOrderDetail,
  CustomerOrderItem,
  CustomerOrderShippingInfo,
  CustomerOrderSummaryInfo,
  PagedModelMetadata,
  PaymentStatusType,
  SpringPagedModel,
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

/**
 * Mirrors Backend `PhieuXuatResponse` returned by
 * `GET /api/admin/orders` and `GET /api/admin/orders/archived`.
 */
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

/**
 * Mirrors Backend `OrderDetailResponse` returned by `GET /api/admin/orders/{id}`.
 */
export type OrderDetailResponse = CustomerOrderDetail;

/**
 * Mirrors Backend `OrderFilter` query params for `GET /api/admin/orders` and `/archived`.
 */
export interface AdminOrderFilterParams {
  codeCart?: string;
  timeRange?: OrderTimeRange | "";
  status?: number | null;
  sortBy?: AdminOrderSortField;
  direction?: SortDirection;
  page?: number;
  size?: number;
}

export interface UpdateOrderStatusRequest {
  status: number;
}

export interface CancelOrderRequest {
  reason?: string;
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
  badgeClassName: string;
  dotClassName: string;
  nextActionLabel?: string;
}

/**
 * Mirrors `AdminOrderServiceImpl.NEXT_STATUS`: 0 -> 1 -> 2 -> 3 -> 4.
 */
export const NEXT_ORDER_STATUS: Record<number, number> = {
  0: 1,
  1: 2,
  2: 3,
  3: 4,
};

/**
 * Mirrors `AdminOrderServiceImpl.ARCHIVABLE`: { 4, -1, -3 }.
 */
export const ARCHIVABLE_ORDER_STATUSES = new Set<number>([4, -1, -3]);

/**
 * Mirrors `AdminOrderServiceImpl.cancelByStaff`: status in NEXT_STATUS keys (0, 1, 2, 3).
 */
export const CANCELLABLE_ORDER_STATUSES = new Set<number>([0, 1, 2, 3]);

export const ADMIN_ORDER_STATUS_MAP: Record<number, AdminOrderStatusVisual> = {
  0: {
    status: 0,
    label: "Chờ xác nhận",
    shortLabel: "Chờ duyệt",
    tone: "amber",
    badgeClassName: "bg-warn-soft text-warn border border-warn/35",
    dotClassName: "bg-warn",
    nextActionLabel: "Duyệt & Chuẩn bị hàng",
  },
  1: {
    status: 1,
    label: "Đang chuẩn bị hàng",
    shortLabel: "Chuẩn bị",
    tone: "info",
    badgeClassName: "bg-info-soft text-info border border-info/30",
    dotClassName: "bg-info",
    nextActionLabel: "Bàn giao vận chuyển",
  },
  2: {
    status: 2,
    label: "Đang bàn giao vận chuyển",
    shortLabel: "Bàn giao VC",
    tone: "tech",
    badgeClassName: "bg-tech-soft text-tech border border-tech/40",
    dotClassName: "bg-tech",
    nextActionLabel: "Chuyển đang giao hàng",
  },
  3: {
    status: 3,
    label: "Đang giao hàng",
    shortLabel: "Đang giao",
    tone: "indigo",
    badgeClassName: "bg-info text-ink-inverse border border-info",
    dotClassName: "bg-ink-inverse",
    nextActionLabel: "Xác nhận giao thành công",
  },
  4: {
    status: 4,
    label: "Giao hàng thành công",
    shortLabel: "Hoàn tất",
    tone: "success",
    badgeClassName: "bg-success-soft text-success border border-success/35",
    dotClassName: "bg-success",
  },
  [-2]: {
    status: -2,
    label: "Đang xử lý yêu cầu hủy",
    shortLabel: "Yêu cầu hủy",
    tone: "warning-danger",
    badgeClassName: "bg-warn-soft text-danger border border-danger/35",
    dotClassName: "bg-danger",
  },
  [-1]: {
    status: -1,
    label: "Đã hủy bởi cửa hàng",
    shortLabel: "Shop hủy",
    tone: "danger",
    badgeClassName: "bg-danger-soft text-danger border border-danger/35",
    dotClassName: "bg-danger",
  },
  [-3]: {
    status: -3,
    label: "Đã hủy đơn",
    shortLabel: "Đã hủy",
    tone: "sale",
    badgeClassName: "bg-sale-soft text-sale border border-sale/30",
    dotClassName: "bg-sale",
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
    badgeClassName: "bg-surface-subtle text-ink-2 border border-line",
    dotClassName: "bg-ink-3",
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

/**
 * Mirrors `AdminOrderServiceImpl.ensurePaymentReady` for status 0 -> 1.
 */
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

export const ADMIN_ORDER_STATUS_OPTIONS: Array<{
  value: string;
  label: string;
}> = [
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

export const ADMIN_ORDER_QUICK_TABS: Array<{
  value: string;
  label: string;
}> = [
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

export const ORDER_TIME_RANGE_OPTIONS: Array<{
  value: OrderTimeRange | "";
  label: string;
}> = [
  { value: "", label: "Mọi thời gian" },
  { value: "TODAY", label: "Hôm nay" },
  { value: "YESTERDAY", label: "Hôm qua" },
  { value: "THIS_WEEK", label: "Tuần này" },
  { value: "THIS_MONTH", label: "Tháng này" },
];

export const ADMIN_ORDER_SORT_OPTIONS: Array<{
  value: `${AdminOrderSortField}:${SortDirection}`;
  label: string;
}> = [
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
