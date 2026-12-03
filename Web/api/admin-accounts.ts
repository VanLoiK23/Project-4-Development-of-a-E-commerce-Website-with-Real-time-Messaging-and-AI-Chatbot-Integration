import axiosInstance from "@/utils/axios.customize";
import type {
  AccountFilterParams,
  AdminAccountMessageResponse,
  PagedModelMetadata,
  SpringPagedModel,
  UserRequestPayload,
  UserResponse,
} from "@/types/admin-account";

export type AdminApiResponse<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: string;
      status?: number;
      fieldErrors?: Record<string, string>;
    };

/**
 * Normalizes Spring Data `PagedModel<T>` JSON output:
 * { content: T[], page: { size, number, totalElements, totalPages } }
 * Also gracefully handles flat `Page<T>` responses if encountered.
 */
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

/**
 * Extracts Spring `ErrorResponse<T>` errors rejected by `axios.customize.ts`.
 * `message` can be either a string or a field->error map from `MethodArgumentNotValidException`.
 */
function extractAdminApiError(
  err: unknown,
  fallback: string
): {
  message: string;
  status?: number;
  fieldErrors?: Record<string, string>;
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

    if (rawMessage && typeof rawMessage === "object" && !Array.isArray(rawMessage)) {
      const entries = Object.entries(rawMessage as Record<string, unknown>).filter(
        ([, value]) => typeof value === "string" && value.trim().length > 0
      );

      if (entries.length > 0) {
        const fieldErrors = Object.fromEntries(entries) as Record<string, string>;
        const firstMessage = entries[0][1] as string;
        return {
          message:
            entries.length > 1
              ? `Dữ liệu không hợp lệ (${entries.length} trường cần kiểm tra).`
              : firstMessage,
          status,
          fieldErrors,
        };
      }
    }

    if (typeof rawMessage === "string" && rawMessage.trim()) {
      const trimmed = rawMessage.trim();
      const fieldErrors: Record<string, string> = {};
      const lower = trimmed.toLowerCase();
      if (lower.includes("email")) {
        fieldErrors.email = trimmed;
      } else if (lower.includes("username")) {
        fieldErrors.username = trimmed;
      }
      return {
        message: trimmed,
        status,
        fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      };
    }

    if (typeof obj.error === "string" && obj.error.trim()) {
      return { message: obj.error, status };
    }

    return { message: fallback, status };
  }

  return { message: fallback };
}

/**
 * GET /api/admin/accounts
 */
export async function getAdminAccountsApi(
  filter: AccountFilterParams = {}
): Promise<AdminApiResponse<SpringPagedModel<UserResponse>>> {
  try {
    const params: Record<string, string | number> = {
      page: filter.page ?? 0,
      size: filter.size ?? 10,
      sort: filter.sort ?? "newest",
    };

    if (filter.keyword && filter.keyword.trim()) {
      params.keyword = filter.keyword.trim();
    }
    if (filter.status) {
      params.status = filter.status;
    }

    const res = await axiosInstance.get<unknown>("admin/accounts", { params });
    return {
      ok: true,
      data: normalizePagedModel<UserResponse>(res.data, params.page as number, params.size as number),
    };
  } catch (err: unknown) {
    const parsed = extractAdminApiError(
      err,
      "Không thể tải danh sách tài khoản khách hàng."
    );
    return { ok: false, error: parsed.message, status: parsed.status, fieldErrors: parsed.fieldErrors };
  }
}

/**
 * GET /api/admin/accounts/{id}
 */
export async function getAdminAccountByIdApi(
  id: number
): Promise<AdminApiResponse<UserResponse>> {
  try {
    const res = await axiosInstance.get<UserResponse>(`admin/accounts/${id}`);
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractAdminApiError(
      err,
      "Không thể tải thông tin chi tiết tài khoản."
    );
    return { ok: false, error: parsed.message, status: parsed.status, fieldErrors: parsed.fieldErrors };
  }
}

/**
 * POST /api/admin/accounts
 */
export async function createAdminAccountApi(
  payload: UserRequestPayload
): Promise<AdminApiResponse<UserResponse>> {
  try {
    const res = await axiosInstance.post<UserResponse>("admin/accounts", payload);
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractAdminApiError(
      err,
      "Không thể tạo tài khoản mới. Vui lòng kiểm tra lại dữ liệu."
    );
    return { ok: false, error: parsed.message, status: parsed.status, fieldErrors: parsed.fieldErrors };
  }
}

/**
 * PUT /api/admin/accounts/{id}
 */
export async function updateAdminAccountApi(
  id: number,
  payload: UserRequestPayload
): Promise<AdminApiResponse<UserResponse>> {
  try {
    const res = await axiosInstance.put<UserResponse>(`admin/accounts/${id}`, payload);
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractAdminApiError(
      err,
      "Không thể cập nhật thông tin tài khoản."
    );
    return { ok: false, error: parsed.message, status: parsed.status, fieldErrors: parsed.fieldErrors };
  }
}

/**
 * PATCH /api/admin/accounts/{id}/lock
 */
export async function lockAdminAccountApi(
  id: number
): Promise<AdminApiResponse<AdminAccountMessageResponse>> {
  try {
    const res = await axiosInstance.patch<AdminAccountMessageResponse>(
      `admin/accounts/${id}/lock`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractAdminApiError(err, "Không thể khóa tài khoản này.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * PATCH /api/admin/accounts/{id}/unlock
 */
export async function unlockAdminAccountApi(
  id: number
): Promise<AdminApiResponse<AdminAccountMessageResponse>> {
  try {
    const res = await axiosInstance.patch<AdminAccountMessageResponse>(
      `admin/accounts/${id}/unlock`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractAdminApiError(err, "Không thể mở khóa tài khoản này.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * DELETE /api/admin/accounts/{id}/permanent
 */
export async function deleteAdminAccountPermanentApi(
  id: number
): Promise<AdminApiResponse<AdminAccountMessageResponse>> {
  try {
    const res = await axiosInstance.delete<AdminAccountMessageResponse>(
      `admin/accounts/${id}/permanent`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractAdminApiError(err, "Không thể xóa vĩnh viễn tài khoản này.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}
