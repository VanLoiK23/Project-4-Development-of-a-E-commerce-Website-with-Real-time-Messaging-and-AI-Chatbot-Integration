import type {
  DashboardPeriod,
  DashboardRangePeriod,
} from "@/types/admin-dashboard";

export const DASHBOARD_PERIOD_OPTIONS: {
  value: DashboardPeriod;
  label: string;
}[] = [
  { value: "TODAY", label: "Hôm nay" },
  { value: "7D", label: "7 ngày" },
  { value: "30D", label: "30 ngày" },
  { value: "CUSTOM", label: "Tùy chỉnh" },
];

export const DASHBOARD_RANGE_PERIOD_OPTIONS: {
  value: DashboardRangePeriod;
  label: string;
}[] = [
  { value: "7D", label: "7 ngày" },
  { value: "30D", label: "30 ngày" },
  { value: "CUSTOM", label: "Tùy chỉnh" },
];

export function formatIsoDateLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTodayIso(): string {
  return formatIsoDateLocal(new Date());
}

export function getDaysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return formatIsoDateLocal(d);
}

export function validateCustomDateRange(
  fromDate: string,
  toDate: string
): string | null {
  if (!fromDate || !toDate) {
    return "Vui lòng chọn đầy đủ Từ ngày và Đến ngày.";
  }
  const from = new Date(`${fromDate}T00:00:00`);
  const to = new Date(`${toDate}T00:00:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return "Định dạng ngày không hợp lệ.";
  }
  if (from.getTime() > to.getTime()) {
    return "Từ ngày không được lớn hơn Đến ngày.";
  }
  const diffDays = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;
  if (diffDays > 366) {
    return "Khoảng thời gian tùy chỉnh tối đa 366 ngày.";
  }
  return null;
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateRangeDisplay(
  fromDate?: string | null,
  toDate?: string | null
): string {
  if (!fromDate && !toDate) return "";
  if (fromDate && toDate) {
    if (fromDate === toDate) return formatShortDate(fromDate);
    return `${formatShortDate(fromDate)} – ${formatShortDate(toDate)}`;
  }
  return formatShortDate(fromDate || toDate);
}

export function formatCompactVND(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    const val = abs / 1_000_000_000;
    return `${sign}${val >= 10 ? val.toFixed(0) : val.toFixed(1).replace(".", ",")} tỷ`;
  }
  if (abs >= 1_000_000) {
    const val = abs / 1_000_000;
    return `${sign}${val >= 10 ? val.toFixed(0) : val.toFixed(1).replace(".", ",")} tr`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}${val}k`;
  }
  return `${sign}${Math.round(abs)} ₫`;
}

export function formatPercent(value: number, fractionDigits = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(fractionDigits).replace(".", ",")}%`;
}

export function formatGrowthPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const prefix = safe > 0 ? "+" : "";
  return `${prefix}${safe.toFixed(1).replace(".", ",")}%`;
}

export function getPeriodLabel(period: string): string {
  switch (period) {
    case "TODAY":
      return "Hôm nay";
    case "7D":
      return "7 ngày qua";
    case "30D":
      return "30 ngày qua";
    case "CUSTOM":
      return "Tùy chỉnh";
    default:
      return period;
  }
}

export const DASHBOARD_LIMIT_OPTIONS = [5, 10, 20] as const;
export const DASHBOARD_LOW_STOCK_THRESHOLDS = [5, 10, 20] as const;

/** Chuẩn hóa số an toàn cho null/undefined/NaN. */
export function safeNumber(value: number | null | undefined, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** 1234567 → "1.234.567" (vi-VN). */
export function formatInt(value: number | null | undefined): string {
  return new Intl.NumberFormat("vi-VN").format(safeNumber(value));
}

/** Parse "yyyy-MM-dd" thành Date (giờ local); trả null nếu sai định dạng. */
export function parseIsoDate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Nhãn trục X gọn cho điện thoại: ưu tiên dd/MM từ date, nếu không thì dùng label gốc. */
export function formatAxisLabel(date: string, label: string): string {
  const d = parseIsoDate(date);
  if (!d) return label || date || "";
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export interface CustomRange {
  fromDate: string;
  toDate: string;
}

export function defaultCustomRange(): CustomRange {
  return { fromDate: getDaysAgoIso(6), toDate: getTodayIso() };
}

/**
 * Thêm tham số `ts` để màn hình đích (đã mount sẵn trong tab) luôn nhận ra
 * lần điều hướng mới, kể cả khi filter giống lần trước.
 */
export function withNavStamp(
  params?: Record<string, string>
): Record<string, string> {
  return { ...(params ?? {}), ts: String(Date.now()) };
}

/**
 * Đường dẫn tuyệt đối có kèm group `(admin)` để không đụng route cùng tên
 * của nhóm `(tabs)` phía khách hàng (ví dụ `/products`).
 */
export const ADMIN_ROUTES = {
  orders: "/(admin)/admin-orders",
  orderDetail: "/(admin)/admin-orders/[id]",
  products: "/(admin)/products",
  comments: "/(admin)/comments",
  chat: "/(admin)/admin-chat",
} as const;
