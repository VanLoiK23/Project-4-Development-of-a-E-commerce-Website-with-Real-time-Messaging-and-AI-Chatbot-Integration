export type DashboardPeriod = "TODAY" | "7D" | "30D" | "CUSTOM";
export type DashboardRangePeriod = "7D" | "30D" | "CUSTOM";
export type TrendGroupBy = "DAY" | "WEEK";

export interface DashboardPeriodQuery {
  period?: DashboardPeriod;
  fromDate?: string;
  toDate?: string;
}

export interface DashboardTrendQuery {
  period?: DashboardRangePeriod;
  fromDate?: string;
  toDate?: string;
  groupBy?: TrendGroupBy;
}

export interface DashboardAbsaQuery {
  period?: DashboardRangePeriod;
  fromDate?: string;
  toDate?: string;
}

export interface DashboardTopProductsQuery extends DashboardPeriodQuery {
  limit?: number;
}

export interface DashboardKpisResponse {
  period: DashboardPeriod | string;
  fromDate: string | null;
  toDate: string | null;
  netRevenue: number;
  netRevenueGrowthPercent: number | null;
  totalOrders: number;
  ordersGrowthPercent: number | null;
  averageOrderValue: number;
  estimatedProfit: number | null;
  averageRating: number | null;
  totalReviews: number;
}

export interface DashboardAlertsResponse {
  pendingConfirmationOrders: number;
  cancelRequests: number;
  lowStockVariants: number;
  unrepliedReviews: number;
  lowStockThreshold: number;
  unreadMessages?: number | null;
}

export interface RevenueTrendPointResponse {
  date: string;
  label: string;
  revenue: number;
  orderCount: number;
}

export interface OrderStatusRatioResponse {
  completed: number;
  shipping: number;
  cancelled: number;
  other: number;
}

export interface OrderStatusCountResponse {
  completed: number;
  shipping: number;
  cancelled: number;
  other: number;
}

export interface RevenueTrendResponse {
  period: DashboardRangePeriod | string;
  fromDate: string | null;
  toDate: string | null;
  groupBy: TrendGroupBy | string;
  series: RevenueTrendPointResponse[];
  orderStatusRatio: OrderStatusRatioResponse;
  orderStatusCount: OrderStatusCountResponse;
}

export interface AbsaAspectResponse {
  aspect: string;
  aspectLabel: string;
  positiveRate: number;
  neutralRate: number;
  negativeRate: number;
  totalCount: number;
}

export interface AbsaFilterResponse {
  aspect: string;
  sentiment: "NEGATIVE" | "NEUTRAL" | "POSITIVE" | string;
}

export interface AbsaPainPointResponse {
  aspect: string;
  aspectLabel: string;
  negativeRate: number;
  negativeCount: number;
  totalCount: number;
  filter: AbsaFilterResponse | null;
}

export interface AbsaOverviewResponse {
  period: DashboardRangePeriod | string;
  fromDate: string | null;
  toDate: string | null;
  aspects: AbsaAspectResponse[];
  topPainPoints: AbsaPainPointResponse[];
}

export interface TopProductResponse {
  id: number;
  name: string;
  thumbnail: string | null;
  soldCount: number;
  revenue: number;
  remainingStock: number;
}

export interface RecentOrderResponse {
  id: number;
  codeCart: string | null;
  customerName: string;
  status: number | null;
  statusLabel: string | null;
  paymentMethod: string | null;
  paymentStatus: string | null;
  totalAmount: number;
  createdAt: string | null;
}

export type DashboardApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };
