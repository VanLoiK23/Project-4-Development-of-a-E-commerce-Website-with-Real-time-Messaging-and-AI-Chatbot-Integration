import axiosInstance from "@/utils/axios.customize";
import type {
  AbsaAspectResponse,
  AbsaOverviewResponse,
  AbsaPainPointResponse,
  DashboardAbsaQuery,
  DashboardAlertsResponse,
  DashboardApiResponse,
  DashboardKpisResponse,
  DashboardPeriodQuery,
  DashboardTopProductsQuery,
  DashboardTrendQuery,
  OrderStatusCountResponse,
  OrderStatusRatioResponse,
  RecentOrderResponse,
  RevenueTrendPointResponse,
  RevenueTrendResponse,
  TopProductResponse,
} from "@/types/admin-dashboard";

function toNum(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toNullableNum(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function toStr(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : value == null ? fallback : String(value);
}

function toNullableStr(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const str = String(value).trim();
  return str.length > 0 ? str : null;
}

function extractDashboardError(
  err: unknown,
  fallback: string
): { message: string; status?: number } {
  if (!err) return { message: fallback };
  if (typeof err === "string") return { message: err };

  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    const status =
      typeof obj.status === "number"
        ? obj.status
        : obj.response &&
            typeof obj.response === "object" &&
            typeof (obj.response as Record<string, unknown>).status === "number"
          ? ((obj.response as Record<string, unknown>).status as number)
          : undefined;

    if (status === 401) {
      return {
        message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
        status,
      };
    }
    if (status === 403) {
      return {
        message: "Tài khoản không có quyền Quản trị viên (ADMIN).",
        status,
      };
    }

    const rawMessage =
      obj.message ??
      (obj.data && typeof obj.data === "object"
        ? (obj.data as Record<string, unknown>).message
        : undefined) ??
      (obj.response &&
      typeof obj.response === "object" &&
      (obj.response as Record<string, unknown>).data &&
      typeof (obj.response as Record<string, unknown>).data === "object"
        ? (
            (obj.response as Record<string, unknown>).data as Record<
              string,
              unknown
            >
          ).message
        : undefined);

    if (typeof rawMessage === "string" && rawMessage.trim()) {
      return { message: rawMessage.trim(), status };
    }
    if (typeof obj.error === "string" && obj.error.trim()) {
      return { message: obj.error.trim(), status };
    }
    return { message: fallback, status };
  }

  return { message: fallback };
}

function buildPeriodParams(query: {
  period?: string;
  fromDate?: string;
  toDate?: string;
}): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (query.period) params.period = query.period;
  if (query.period === "CUSTOM") {
    if (query.fromDate) params.fromDate = query.fromDate;
    if (query.toDate) params.toDate = query.toDate;
  }
  return params;
}

function normalizeKpis(raw: unknown): DashboardKpisResponse {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    period: toStr(obj.period, "TODAY"),
    fromDate: toNullableStr(obj.fromDate),
    toDate: toNullableStr(obj.toDate),
    netRevenue: toNum(obj.netRevenue, 0),
    netRevenueGrowthPercent: toNullableNum(obj.netRevenueGrowthPercent),
    totalOrders: toNum(obj.totalOrders, 0),
    ordersGrowthPercent: toNullableNum(obj.ordersGrowthPercent),
    averageOrderValue: toNum(obj.averageOrderValue, 0),
    estimatedProfit: toNullableNum(obj.estimatedProfit),
    averageRating: toNullableNum(obj.averageRating),
    totalReviews: toNum(obj.totalReviews, 0),
  };
}

function normalizeAlerts(raw: unknown): DashboardAlertsResponse {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const unreadRaw =
    obj.unreadMessages ?? obj.unreadChats ?? obj.unreadConversations ?? null;
  return {
    pendingConfirmationOrders: toNum(obj.pendingConfirmationOrders, 0),
    cancelRequests: toNum(obj.cancelRequests, 0),
    lowStockVariants: toNum(obj.lowStockVariants, 0),
    unrepliedReviews: toNum(obj.unrepliedReviews, 0),
    lowStockThreshold: toNum(obj.lowStockThreshold, 5),
    unreadMessages: toNullableNum(unreadRaw),
  };
}

function normalizeRevenueTrend(raw: unknown): RevenueTrendResponse {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rawSeries = Array.isArray(obj.series) ? obj.series : [];
  const series: RevenueTrendPointResponse[] = rawSeries.map((item) => {
    const pt = (item && typeof item === "object" ? item : {}) as Record<
      string,
      unknown
    >;
    return {
      date: toStr(pt.date, ""),
      label: toStr(pt.label, toStr(pt.date, "")),
      revenue: toNum(pt.revenue, 0),
      orderCount: toNum(pt.orderCount, 0),
    };
  });

  const rawRatio = (
    obj.orderStatusRatio && typeof obj.orderStatusRatio === "object"
      ? obj.orderStatusRatio
      : {}
  ) as Record<string, unknown>;
  const orderStatusRatio: OrderStatusRatioResponse = {
    completed: toNum(rawRatio.completed, 0),
    shipping: toNum(rawRatio.shipping, 0),
    cancelled: toNum(rawRatio.cancelled, 0),
    other: toNum(rawRatio.other, 0),
  };

  const rawCount = (
    obj.orderStatusCount && typeof obj.orderStatusCount === "object"
      ? obj.orderStatusCount
      : {}
  ) as Record<string, unknown>;
  const orderStatusCount: OrderStatusCountResponse = {
    completed: toNum(rawCount.completed, 0),
    shipping: toNum(rawCount.shipping, 0),
    cancelled: toNum(rawCount.cancelled, 0),
    other: toNum(rawCount.other, 0),
  };

  return {
    period: toStr(obj.period, "7D"),
    fromDate: toNullableStr(obj.fromDate),
    toDate: toNullableStr(obj.toDate),
    groupBy: toStr(obj.groupBy, "DAY"),
    series,
    orderStatusRatio,
    orderStatusCount,
  };
}

function normalizeAbsaOverview(raw: unknown): AbsaOverviewResponse {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rawAspects = Array.isArray(obj.aspects) ? obj.aspects : [];
  const aspects: AbsaAspectResponse[] = rawAspects.map((item) => {
    const a = (item && typeof item === "object" ? item : {}) as Record<
      string,
      unknown
    >;
    const aspect = toStr(a.aspect, "OTHER");
    return {
      aspect,
      aspectLabel: toStr(a.aspectLabel, aspect),
      positiveRate: toNum(a.positiveRate, 0),
      neutralRate: toNum(a.neutralRate, 0),
      negativeRate: toNum(a.negativeRate, 0),
      totalCount: toNum(a.totalCount, 0),
    };
  });

  const rawPainPoints = Array.isArray(obj.topPainPoints)
    ? obj.topPainPoints
    : [];
  const topPainPoints: AbsaPainPointResponse[] = rawPainPoints.map((item) => {
    const p = (item && typeof item === "object" ? item : {}) as Record<
      string,
      unknown
    >;
    const aspect = toStr(p.aspect, "");
    const rawFilter =
      p.filter && typeof p.filter === "object"
        ? (p.filter as Record<string, unknown>)
        : null;
    return {
      aspect,
      aspectLabel: toStr(p.aspectLabel, aspect),
      negativeRate: toNum(p.negativeRate, 0),
      negativeCount: toNum(p.negativeCount, 0),
      totalCount: toNum(p.totalCount, 0),
      filter: rawFilter
        ? {
            aspect: toStr(rawFilter.aspect, aspect),
            sentiment: toStr(rawFilter.sentiment, "NEGATIVE"),
          }
        : aspect
          ? { aspect, sentiment: "NEGATIVE" }
          : null,
    };
  });

  return {
    period: toStr(obj.period, "7D"),
    fromDate: toNullableStr(obj.fromDate),
    toDate: toNullableStr(obj.toDate),
    aspects,
    topPainPoints,
  };
}

function normalizeTopProducts(raw: unknown): TopProductResponse[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const p = (item && typeof item === "object" ? item : {}) as Record<
      string,
      unknown
    >;
    return {
      id: toNum(p.id, 0),
      name: toStr(p.name, "Sản phẩm không tên"),
      thumbnail: toNullableStr(p.thumbnail),
      soldCount: toNum(p.soldCount, 0),
      revenue: toNum(p.revenue, 0),
      remainingStock: toNum(p.remainingStock, 0),
    };
  });
}

function normalizeRecentOrders(raw: unknown): RecentOrderResponse[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const o = (item && typeof item === "object" ? item : {}) as Record<
      string,
      unknown
    >;
    return {
      id: toNum(o.id, 0),
      codeCart: toNullableStr(o.codeCart),
      customerName: toStr(o.customerName, "Không rõ"),
      status: toNullableNum(o.status),
      statusLabel: toNullableStr(o.statusLabel),
      paymentMethod: toNullableStr(o.paymentMethod),
      paymentStatus: toNullableStr(o.paymentStatus),
      totalAmount: toNum(o.totalAmount, 0),
      createdAt: toNullableStr(o.createdAt),
    };
  });
}

/** GET /api/admin/dashboard/kpis */
export async function getDashboardKpisApi(
  query: DashboardPeriodQuery = {}
): Promise<DashboardApiResponse<DashboardKpisResponse>> {
  try {
    const params = buildPeriodParams({
      period: query.period ?? "TODAY",
      fromDate: query.fromDate,
      toDate: query.toDate,
    });
    const res = await axiosInstance.get<unknown>("admin/dashboard/kpis", {
      params,
    });
    return { ok: true, data: normalizeKpis(res.data) };
  } catch (err) {
    const parsed = extractDashboardError(
      err,
      "Không thể tải chỉ số KPI tổng quan."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/** GET /api/admin/dashboard/alerts */
export async function getDashboardAlertsApi(
  lowStockThreshold?: number
): Promise<DashboardApiResponse<DashboardAlertsResponse>> {
  try {
    const params: Record<string, number> = {};
    if (
      typeof lowStockThreshold === "number" &&
      Number.isFinite(lowStockThreshold)
    ) {
      params.lowStockThreshold = Math.max(
        0,
        Math.min(1000, Math.round(lowStockThreshold))
      );
    }
    const res = await axiosInstance.get<unknown>("admin/dashboard/alerts", {
      params,
    });
    return { ok: true, data: normalizeAlerts(res.data) };
  } catch (err) {
    const parsed = extractDashboardError(
      err,
      "Không thể tải danh sách cảnh báo cần xử lý."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/** GET /api/admin/dashboard/revenue-trend */
export async function getDashboardRevenueTrendApi(
  query: DashboardTrendQuery = {}
): Promise<DashboardApiResponse<RevenueTrendResponse>> {
  try {
    const params = buildPeriodParams({
      period: query.period ?? "7D",
      fromDate: query.fromDate,
      toDate: query.toDate,
    });
    params.groupBy = query.groupBy ?? "DAY";
    const res = await axiosInstance.get<unknown>(
      "admin/dashboard/revenue-trend",
      { params }
    );
    return { ok: true, data: normalizeRevenueTrend(res.data) };
  } catch (err) {
    const parsed = extractDashboardError(
      err,
      "Không thể tải xu hướng doanh thu và đơn hàng."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/** GET /api/admin/dashboard/absa-overview */
export async function getDashboardAbsaOverviewApi(
  query: DashboardAbsaQuery = {}
): Promise<DashboardApiResponse<AbsaOverviewResponse>> {
  try {
    const params = buildPeriodParams({
      period: query.period ?? "7D",
      fromDate: query.fromDate,
      toDate: query.toDate,
    });
    const res = await axiosInstance.get<unknown>(
      "admin/dashboard/absa-overview",
      { params }
    );
    return { ok: true, data: normalizeAbsaOverview(res.data) };
  } catch (err) {
    const parsed = extractDashboardError(
      err,
      "Không thể tải tổng quan cảm xúc đa khía cạnh."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/** GET /api/admin/dashboard/top-products */
export async function getDashboardTopProductsApi(
  query: DashboardTopProductsQuery = {}
): Promise<DashboardApiResponse<TopProductResponse[]>> {
  try {
    const params = buildPeriodParams({
      period: query.period ?? "7D",
      fromDate: query.fromDate,
      toDate: query.toDate,
    });
    if (typeof query.limit === "number" && Number.isFinite(query.limit)) {
      params.limit = Math.max(1, Math.min(20, Math.round(query.limit)));
    } else {
      params.limit = 5;
    }
    const res = await axiosInstance.get<unknown>(
      "admin/dashboard/top-products",
      { params }
    );
    return { ok: true, data: normalizeTopProducts(res.data) };
  } catch (err) {
    const parsed = extractDashboardError(
      err,
      "Không thể tải danh sách sản phẩm bán chạy."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/** GET /api/admin/dashboard/recent-orders */
export async function getDashboardRecentOrdersApi(
  limit = 5
): Promise<DashboardApiResponse<RecentOrderResponse[]>> {
  try {
    const safeLimit = Math.max(1, Math.min(20, Math.round(limit)));
    const res = await axiosInstance.get<unknown>(
      "admin/dashboard/recent-orders",
      { params: { limit: safeLimit } }
    );
    return { ok: true, data: normalizeRecentOrders(res.data) };
  } catch (err) {
    const parsed = extractDashboardError(
      err,
      "Không thể tải danh sách đơn hàng gần nhất."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}
