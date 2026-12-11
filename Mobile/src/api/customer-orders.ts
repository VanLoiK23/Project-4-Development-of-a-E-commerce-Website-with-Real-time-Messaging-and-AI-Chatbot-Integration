import axiosClient from "@/api/axiosClient";
import type { ApiResponse } from "@/api/cart";
import {
  EMPTY_ORDER_STATUS_COUNTS,
  type CustomerOrderDetail,
  type CustomerOrderSummary,
  type OrderStatusCounts,
  type OrderStatusFilterKey,
  type SpringPage,
} from "@/types/customer-order";

const NOT_FINISH_STATUS_KEYS: readonly number[] = [0, 1, 2, 3, -2, -1, -3];

function extractOrderError(
  err: unknown,
  fallback: string
): { message: string; status?: number } {
  if (!err) return { message: fallback };
  if (typeof err === "string") return { message: err };
  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    const status = typeof obj.status === "number" ? obj.status : undefined;

    if (status === 401) {
      return {
        message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
        status,
      };
    }
    if (status === 403) {
      return {
        message: "Bạn không có quyền truy cập thông tin đơn hàng này.",
        status,
      };
    }

    if (typeof obj.message === "string" && obj.message.trim()) {
      return { message: obj.message, status };
    }
    if (typeof obj.error === "string" && obj.error.trim()) {
      return { message: obj.error, status };
    }
    if (
      obj.data &&
      typeof obj.data === "object" &&
      typeof (obj.data as Record<string, unknown>).message === "string"
    ) {
      return {
        message: (obj.data as Record<string, unknown>).message as string,
        status,
      };
    }
    return { message: fallback, status };
  }
  return { message: fallback };
}

export interface FetchNotFinishOrdersParams {
  status?: number | null;
  codeCart?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  direction?: "asc" | "desc";
}

export interface FetchFinishOrdersParams {
  codeCart?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  direction?: "asc" | "desc";
}

export async function getCustomerOrdersNotFinishApi(
  params: FetchNotFinishOrdersParams = {}
): Promise<ApiResponse<SpringPage<CustomerOrderSummary>>> {
  try {
    const queryParams: Record<string, string | number> = {
      page: params.page ?? 0,
      size: params.size ?? 10,
      sortBy: params.sortBy ?? "thoiGian",
      direction: params.direction ?? "desc",
    };

    if (params.status !== undefined && params.status !== null) {
      queryParams.status = params.status;
    }
    if (params.codeCart && params.codeCart.trim()) {
      queryParams.codeCart = params.codeCart.trim();
    }

    const res = await axiosClient.get<SpringPage<CustomerOrderSummary>>(
      "customer/orders/not-finish",
      { params: queryParams }
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const { message, status } = extractOrderError(
      err,
      "Không thể tải danh sách đơn hàng chưa giao."
    );
    return { ok: false, error: message, status };
  }
}

export async function getCustomerOrdersFinishApi(
  params: FetchFinishOrdersParams = {}
): Promise<ApiResponse<SpringPage<CustomerOrderSummary>>> {
  try {
    const queryParams: Record<string, string | number> = {
      page: params.page ?? 0,
      size: params.size ?? 10,
      sortBy: params.sortBy ?? "thoiGian",
      direction: params.direction ?? "desc",
    };

    if (params.codeCart && params.codeCart.trim()) {
      queryParams.codeCart = params.codeCart.trim();
    }

    const res = await axiosClient.get<SpringPage<CustomerOrderSummary>>(
      "customer/orders/finish",
      { params: queryParams }
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const { message, status } = extractOrderError(
      err,
      "Không thể tải danh sách đơn hàng đã giao."
    );
    return { ok: false, error: message, status };
  }
}

function compareOrders(
  a: CustomerOrderSummary,
  b: CustomerOrderSummary,
  sortBy: "thoiGian" | "tongTien",
  direction: "asc" | "desc"
): number {
  const dir = direction === "asc" ? 1 : -1;
  if (sortBy === "tongTien") {
    const diff = Number(a.tongTien ?? 0) - Number(b.tongTien ?? 0);
    if (diff !== 0) return diff * dir;
  }
  const timeA = a.thoiGian ? new Date(a.thoiGian).getTime() : 0;
  const timeB = b.thoiGian ? new Date(b.thoiGian).getTime() : 0;
  const safeA = Number.isNaN(timeA) ? 0 : timeA;
  const safeB = Number.isNaN(timeB) ? 0 : timeB;
  if (safeA !== safeB) return (safeA - safeB) * dir;
  return (a.id - b.id) * dir;
}

/**
 * Lấy danh sách đơn hàng cho tab "Tất cả" (gộp not-finish và finish theo thứ tự sắp xếp)
 */
export async function getAllCustomerOrdersApi(params: {
  codeCart?: string;
  sortBy?: "thoiGian" | "tongTien";
  direction?: "asc" | "desc";
  size?: number;
}): Promise<ApiResponse<{ orders: CustomerOrderSummary[]; totalElements: number }>> {
  const sortBy = params.sortBy ?? "thoiGian";
  const direction = params.direction ?? "desc";
  const pageSize = Math.min(Math.max(1, params.size ?? 50), 50);

  const [notFinishRes, finishRes] = await Promise.all([
    getCustomerOrdersNotFinishApi({
      codeCart: params.codeCart,
      page: 0,
      size: pageSize,
      sortBy,
      direction,
    }),
    getCustomerOrdersFinishApi({
      codeCart: params.codeCart,
      page: 0,
      size: pageSize,
      sortBy,
      direction,
    }),
  ]);

  if (!notFinishRes.ok && !finishRes.ok) {
    return {
      ok: false,
      error: notFinishRes.error || finishRes.error,
      status: notFinishRes.status ?? finishRes.status,
    };
  }

  if (!notFinishRes.ok) {
    return {
      ok: false,
      error: notFinishRes.error,
      status: notFinishRes.status,
    };
  }

  if (!finishRes.ok) {
    return {
      ok: false,
      error: finishRes.error,
      status: finishRes.status,
    };
  }

  const combined = [
    ...(notFinishRes.data.content || []),
    ...(finishRes.data.content || []),
  ];

  // Deduplicate by order id in case of concurrent status updates
  const uniqueMap = new Map<number, CustomerOrderSummary>();
  for (const order of combined) {
    uniqueMap.set(order.id, order);
  }

  const sorted = Array.from(uniqueMap.values()).sort((a, b) =>
    compareOrders(a, b, sortBy, direction)
  );

  const totalElements =
    Number(notFinishRes.data.totalElements ?? 0) +
    Number(finishRes.data.totalElements ?? 0);

  return {
    ok: true,
    data: {
      orders: sorted,
      totalElements,
    },
  };
}

/**
 * Lấy số lượng đơn hàng theo từng trạng thái để hiển thị badge trên thanh trạng thái
 */
export async function getCustomerOrderCountsApi(
  codeCart?: string
): Promise<ApiResponse<OrderStatusCounts>> {
  const [notFinishRes, finishRes] = await Promise.all([
    getCustomerOrdersNotFinishApi({
      codeCart,
      page: 0,
      size: 50,
      sortBy: "thoiGian",
      direction: "desc",
    }),
    getCustomerOrdersFinishApi({
      codeCart,
      page: 0,
      size: 1,
      sortBy: "thoiGian",
      direction: "desc",
    }),
  ]);

  if (!notFinishRes.ok || !finishRes.ok) {
    const failed = !notFinishRes.ok ? notFinishRes : finishRes;
    return {
      ok: false,
      error: failed.ok ? "Không thể tải thống kê đơn hàng." : failed.error,
      status: failed.ok ? undefined : failed.status,
    };
  }

  const counts: OrderStatusCounts = { ...EMPTY_ORDER_STATUS_COUNTS };
  const finishCount = Number(finishRes.data.totalElements ?? 0);
  const notFinishTotal = Number(notFinishRes.data.totalElements ?? 0);

  counts["4"] = finishCount;
  counts.all = notFinishTotal + finishCount;

  if (notFinishTotal <= 50) {
    for (const order of notFinishRes.data.content || []) {
      const key = String(order.status) as OrderStatusFilterKey;
      if (key in counts && key !== "all" && key !== "4") {
        counts[key] += 1;
      }
    }
    return { ok: true, data: counts };
  }

  // Fallback for customers with > 50 active/cancelled orders
  const statusResults = await Promise.all(
    NOT_FINISH_STATUS_KEYS.map(async (st) => {
      const res = await getCustomerOrdersNotFinishApi({
        status: st,
        codeCart,
        page: 0,
        size: 1,
      });
      return {
        key: String(st) as OrderStatusFilterKey,
        count: res.ok ? Number(res.data.totalElements ?? 0) : 0,
      };
    })
  );

  for (const item of statusResults) {
    counts[item.key] = item.count;
  }

  return { ok: true, data: counts };
}

/**
 * Xem chi tiết đơn hàng
 * GET /api/customer/orders/{id}
 */
export async function getCustomerOrderDetailApi(
  id: number
): Promise<ApiResponse<CustomerOrderDetail>> {
  try {
    const res = await axiosClient.get<CustomerOrderDetail>(
      `customer/orders/${id}`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const { message, status } = extractOrderError(
      err,
      "Không thể tải chi tiết đơn hàng."
    );
    return { ok: false, error: message, status };
  }
}

/**
 * Gửi yêu cầu hủy đơn hàng (chỉ áp dụng với đơn trạng thái 0 - Chờ xác nhận)
 * POST /api/customer/orders/{id}/cancel
 */
export async function cancelCustomerOrderApi(
  id: number,
  reason: string
): Promise<ApiResponse<CustomerOrderSummary>> {
  try {
    const res = await axiosClient.post<CustomerOrderSummary>(
      `customer/orders/${id}/cancel`,
      { reason: reason.trim() }
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const { message, status } = extractOrderError(
      err,
      "Không thể gửi yêu cầu hủy đơn hàng."
    );
    return { ok: false, error: message, status };
  }
}
