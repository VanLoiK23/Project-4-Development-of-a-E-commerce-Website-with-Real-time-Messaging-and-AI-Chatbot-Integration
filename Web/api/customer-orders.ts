import axiosInstance from "@/utils/axios.customize";
import type { ApiResponse } from "@/api/cart";
import type {
  CustomerOrderDetail,
  CustomerOrderSummary,
  SpringPage,
} from "@/types/customer-order";

function extractOrderError(err: unknown, fallback: string): { message: string; status?: number } {
  if (!err) return { message: fallback };
  if (typeof err === "string") return { message: err };
  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    const status = typeof obj.status === "number" ? obj.status : undefined;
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

/**
 * Lấy danh sách đơn hàng chưa giao (bao gồm chờ xác nhận, đang xử lý/giao, yêu cầu hủy, đã hủy)
 * GET /api/customer/orders/not-finish
 */
export async function getCustomerOrdersNotFinishApi(
  params: FetchNotFinishOrdersParams = {}
): Promise<ApiResponse<SpringPage<CustomerOrderSummary>>> {
  try {
    const queryParams: Record<string, string | number> = {
      page: params.page ?? 0,
      size: params.size ?? 8,
      sortBy: params.sortBy ?? "thoiGian",
      direction: params.direction ?? "desc",
    };

    if (params.status !== undefined && params.status !== null) {
      queryParams.status = params.status;
    }
    if (params.codeCart && params.codeCart.trim()) {
      queryParams.codeCart = params.codeCart.trim();
    }

    const res = await axiosInstance.get<SpringPage<CustomerOrderSummary>>(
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

/**
 * Lấy danh sách đơn hàng đã giao thành công (status = 4)
 * GET /api/customer/orders/finish
 */
export async function getCustomerOrdersFinishApi(
  params: FetchFinishOrdersParams = {}
): Promise<ApiResponse<SpringPage<CustomerOrderSummary>>> {
  try {
    const queryParams: Record<string, string | number> = {
      page: params.page ?? 0,
      size: params.size ?? 8,
      sortBy: params.sortBy ?? "thoiGian",
      direction: params.direction ?? "desc",
    };

    if (params.codeCart && params.codeCart.trim()) {
      queryParams.codeCart = params.codeCart.trim();
    }

    const res = await axiosInstance.get<SpringPage<CustomerOrderSummary>>(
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

/**
 * Xem chi tiết đơn hàng
 * GET /api/customer/orders/{id}
 */
export async function getCustomerOrderDetailApi(
  id: number
): Promise<ApiResponse<CustomerOrderDetail>> {
  try {
    const res = await axiosInstance.get<CustomerOrderDetail>(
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
    const res = await axiosInstance.post<CustomerOrderSummary>(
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
