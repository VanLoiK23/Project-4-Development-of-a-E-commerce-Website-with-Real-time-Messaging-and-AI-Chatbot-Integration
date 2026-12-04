import axiosInstance from "@/utils/axios.customize";
import type { AdminApiResponse } from "@/api/admin-accounts";
import type {
  AdminOrderFilterParams,
  OrderDetailResponse,
  PagedModelMetadata,
  PhieuXuatResponse,
  SpringPagedModel,
} from "@/types/admin-order";

export type { AdminApiResponse };

function normalizePagedModel<T>(
  raw: unknown,
  fallbackPage = 0,
  fallbackSize = 10
): SpringPagedModel<T> {
  if (!raw || typeof raw !== "object") {
    return {
      content: [],
      page: {
        number: fallbackPage,
        size: fallbackSize,
        totalElements: 0,
        totalPages: 0,
      },
    };
  }

  const record = raw as Record<string, unknown>;
  const content = Array.isArray(record.content) ? (record.content as T[]) : [];

  const pageMeta =
    record.page && typeof record.page === "object"
      ? (record.page as Record<string, unknown>)
      : record;

  const size =
    typeof pageMeta.size === "number" && pageMeta.size > 0
      ? pageMeta.size
      : fallbackSize;
  const number =
    typeof pageMeta.number === "number" && pageMeta.number >= 0
      ? pageMeta.number
      : fallbackPage;
  const totalElements =
    typeof pageMeta.totalElements === "number" && pageMeta.totalElements >= 0
      ? pageMeta.totalElements
      : content.length;
  const totalPages =
    typeof pageMeta.totalPages === "number" && pageMeta.totalPages >= 0
      ? pageMeta.totalPages
      : size > 0
        ? Math.ceil(totalElements / size)
        : 0;

  const page: PagedModelMetadata = {
    size,
    number,
    totalElements,
    totalPages,
  };

  return { content, page };
}

function extractOrderApiError(
  err: unknown,
  fallback: string
): {
  message: string;
  status?: number;
} {
  if (!err) return { message: fallback };
  if (typeof err === "string") return { message: err };

  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    const status = typeof obj.status === "number" ? obj.status : undefined;

    const rawMessage =
      obj.message !== undefined
        ? obj.message
        : obj.data && typeof obj.data === "object"
          ? (obj.data as Record<string, unknown>).message
          : undefined;

    if (
      rawMessage &&
      typeof rawMessage === "object" &&
      !Array.isArray(rawMessage)
    ) {
      const firstMsg = Object.values(rawMessage as Record<string, unknown>).find(
        (value) => typeof value === "string" && value.trim().length > 0
      );
      if (typeof firstMsg === "string") {
        return { message: firstMsg.trim(), status };
      }
    }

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

function buildOrderFilterQuery(
  filter: AdminOrderFilterParams
): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: filter.page ?? 0,
    size: filter.size ?? 10,
    sortBy: filter.sortBy ?? "thoiGian",
    direction: filter.direction ?? "desc",
  };

  if (filter.codeCart && filter.codeCart.trim()) {
    params.codeCart = filter.codeCart.trim();
  }
  if (filter.timeRange) {
    params.timeRange = filter.timeRange;
  }
  if (filter.status !== undefined && filter.status !== null) {
    params.status = filter.status;
  }

  return params;
}

async function fetchOrdersList(
  endpoint: "admin/orders" | "admin/orders/archived",
  filter: AdminOrderFilterParams = {},
  fallbackError: string
): Promise<AdminApiResponse<SpringPagedModel<PhieuXuatResponse>>> {
  try {
    const params = buildOrderFilterQuery(filter);
    const res = await axiosInstance.get<unknown>(endpoint, { params });
    return {
      ok: true,
      data: normalizePagedModel<PhieuXuatResponse>(
        res.data,
        Number(params.page),
        Number(params.size)
      ),
    };
  } catch (err: unknown) {
    const parsed = extractOrderApiError(err, fallbackError);
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * GET /api/admin/orders
 */
export async function getAdminOrdersApi(
  filter: AdminOrderFilterParams = {}
): Promise<AdminApiResponse<SpringPagedModel<PhieuXuatResponse>>> {
  return fetchOrdersList(
    "admin/orders",
    filter,
    "Không thể tải danh sách đơn hàng."
  );
}

/**
 * GET /api/admin/orders/archived
 */
export async function getAdminArchivedOrdersApi(
  filter: AdminOrderFilterParams = {}
): Promise<AdminApiResponse<SpringPagedModel<PhieuXuatResponse>>> {
  return fetchOrdersList(
    "admin/orders/archived",
    filter,
    "Không thể tải danh sách đơn hàng đã lưu trữ."
  );
}

/**
 * GET /api/admin/orders/{id}
 */
export async function getAdminOrderDetailApi(
  id: number
): Promise<AdminApiResponse<OrderDetailResponse>> {
  try {
    const res = await axiosInstance.get<OrderDetailResponse>(
      `admin/orders/${id}`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractOrderApiError(
      err,
      "Không thể tải thông tin chi tiết đơn hàng."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * PATCH /api/admin/orders/{id}/status
 */
export async function updateAdminOrderStatusApi(
  id: number,
  status: number
): Promise<AdminApiResponse<PhieuXuatResponse>> {
  try {
    const res = await axiosInstance.patch<PhieuXuatResponse>(
      `admin/orders/${id}/status`,
      { status }
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractOrderApiError(
      err,
      "Không thể cập nhật trạng thái đơn hàng."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * POST /api/admin/orders/{id}/cancel
 */
export async function cancelAdminOrderApi(
  id: number,
  reason?: string
): Promise<AdminApiResponse<PhieuXuatResponse>> {
  try {
    const trimmed = reason?.trim();
    const res = await axiosInstance.post<PhieuXuatResponse>(
      `admin/orders/${id}/cancel`,
      trimmed ? { reason: trimmed } : {}
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractOrderApiError(err, "Không thể hủy đơn hàng.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * POST /api/admin/orders/{id}/cancel-request/approve
 */
export async function approveAdminCancelRequestApi(
  id: number
): Promise<AdminApiResponse<PhieuXuatResponse>> {
  try {
    const res = await axiosInstance.post<PhieuXuatResponse>(
      `admin/orders/${id}/cancel-request/approve`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractOrderApiError(
      err,
      "Không thể duyệt yêu cầu hủy đơn hàng."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * POST /api/admin/orders/{id}/cancel-request/reject
 */
export async function rejectAdminCancelRequestApi(
  id: number,
  reason?: string
): Promise<AdminApiResponse<PhieuXuatResponse>> {
  try {
    const trimmed = reason?.trim();
    const res = await axiosInstance.post<PhieuXuatResponse>(
      `admin/orders/${id}/cancel-request/reject`,
      trimmed ? { reason: trimmed } : {}
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractOrderApiError(
      err,
      "Không thể từ chối yêu cầu hủy đơn hàng."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * PATCH /api/admin/orders/{id}/archive
 */
export async function archiveAdminOrderApi(
  id: number
): Promise<AdminApiResponse<PhieuXuatResponse>> {
  try {
    const res = await axiosInstance.patch<PhieuXuatResponse>(
      `admin/orders/${id}/archive`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractOrderApiError(err, "Không thể lưu trữ đơn hàng.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * PATCH /api/admin/orders/{id}/restore
 */
export async function restoreAdminOrderApi(
  id: number
): Promise<AdminApiResponse<PhieuXuatResponse>> {
  try {
    const res = await axiosInstance.patch<PhieuXuatResponse>(
      `admin/orders/${id}/restore`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractOrderApiError(err, "Không thể khôi phục đơn hàng.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

function parseContentDispositionFileName(
  headerValue: unknown,
  fallbackFileName: string
): string {
  if (typeof headerValue !== "string" || !headerValue.trim()) {
    return fallbackFileName;
  }

  // RFC 5987 `filename*=UTF-8''...`
  const utf8Match = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(headerValue);
  if (utf8Match?.[1]) {
    try {
      const decoded = decodeURIComponent(utf8Match[1].trim().replace(/^"|"$/g, ""));
      if (decoded) return decoded;
    } catch {
      // fall through to standard filename parsing
    }
  }

  const plainMatch = /filename\s*=\s*"?([^";]+)"?/i.exec(headerValue);
  if (plainMatch?.[1]) {
    const cleaned = plainMatch[1].trim();
    if (cleaned) return cleaned;
  }

  return fallbackFileName;
}

/**
 * GET /api/admin/orders/{id}/export
 * Downloads the exported `.doc` file from binary response and extracts filename from `Content-Disposition`.
 */
export async function exportAdminOrderWordApi(
  id: number,
  fallbackCodeCart?: string
): Promise<AdminApiResponse<{ fileName: string }>> {
  try {
    const res = await axiosInstance.get<Blob>(`admin/orders/${id}/export`, {
      responseType: "blob",
      headers: {
        Accept: "application/msword, application/octet-stream, */*",
      },
    });

    const contentDisposition =
      res.headers?.["content-disposition"] ??
      (typeof res.headers?.get === "function"
        ? res.headers.get("content-disposition")
        : undefined);

    const safeCode = fallbackCodeCart
      ? fallbackCodeCart.replace(/[^a-zA-Z0-9_-]/g, "_")
      : String(id);
    const fallbackName = `Phieu_Xuat_${safeCode}.doc`;
    const fileName = parseContentDispositionFileName(
      contentDisposition,
      fallbackName
    );

    const blob =
      res.data instanceof Blob
        ? res.data
        : new Blob([res.data], { type: "application/msword" });

    if (typeof window !== "undefined") {
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
    }

    return { ok: true, data: { fileName } };
  } catch (err: unknown) {
    if (err instanceof Blob) {
      try {
        const text = await err.text();
        const parsedJson = JSON.parse(text) as unknown;
        const parsed = extractOrderApiError(
          parsedJson,
          "Không thể xuất file Word cho đơn hàng này."
        );
        return { ok: false, error: parsed.message, status: parsed.status };
      } catch {
        return {
          ok: false,
          error: "Không thể xuất file Word cho đơn hàng này.",
        };
      }
    }

    const parsed = extractOrderApiError(
      err,
      "Không thể xuất file Word cho đơn hàng này."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}
