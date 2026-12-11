import axiosClient from "@/api/axiosClient";
import type {
  AdminProductFilterParams,
  AdminProductResponse,
  NhaCungCapResponse,
  PagedModelMetadata,
  ProductImportRequestPayload,
  ProductImportResponse,
  ProductStatusActionResponse,
  SpringPagedModel,
} from "@/types/admin-product";


export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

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

function extractProductApiError(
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
      const entries = Object.entries(rawMessage as Record<string, unknown>).filter(
        ([, value]) => typeof value === "string" && value.trim().length > 0
      );
      if (entries.length > 0) {
        const firstMessage = String(entries[0][1]).trim();
        return {
          message:
            entries.length > 1
              ? `${firstMessage} (+${entries.length - 1} lỗi khác)`
              : firstMessage,
          status,
        };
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

function buildProductFilterParams(
  filter: AdminProductFilterParams
): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {
    trash: filter.trash ?? "active",
    sort: filter.sort ?? "newest",
    page: filter.page ?? 0,
    size: filter.size ?? 10,
  };

  if (filter.keyword && filter.keyword.trim()) {
    params.keyword = filter.keyword.trim();
  }
  if (filter.status === 0 || filter.status === 1) {
    params.status = filter.status;
  }
  if (typeof filter.inStock === "boolean") {
    params.inStock = filter.inStock;
  }

  return params;
}

export async function getAdminProductsApi(
  filter: AdminProductFilterParams = {}
): Promise<ApiResponse<SpringPagedModel<AdminProductResponse>>> {
  try {
    const params = buildProductFilterParams(filter);
    const res = await axiosClient.get<unknown>("admin/products", { params });
    return {
      ok: true,
      data: normalizePagedModel<AdminProductResponse>(
        res.data,
        Number(params.page),
        Number(params.size)
      ),
    };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể tải danh sách sản phẩm."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function getAdminProductDetailApi(
  id: number
): Promise<ApiResponse<AdminProductResponse>> {
  try {
    const res = await axiosClient.get<AdminProductResponse>(
      `admin/products/${id}`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể tải thông tin chi tiết sản phẩm."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function updateAdminProductStatusApi(
  id: number,
  status: 0 | 1
): Promise<ApiResponse<ProductStatusActionResponse>> {
  try {
    const res = await axiosClient.patch<ProductStatusActionResponse>(
      `admin/products/${id}/status`,
      null,
      { params: { status } }
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể cập nhật trạng thái bán của sản phẩm."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function getAdminSuppliersApi(): Promise<
  ApiResponse<NhaCungCapResponse[]>
> {
  try {
    const res = await axiosClient.get<NhaCungCapResponse[]>("admin/suppliers");
    return {
      ok: true,
      data: Array.isArray(res.data) ? res.data : [],
    };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể tải danh sách nhà cung cấp."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function importAdminProductApi(
  request: ProductImportRequestPayload
): Promise<ApiResponse<ProductImportResponse>> {
  try {
    const res = await axiosClient.post<ProductImportResponse>(
      "admin/products/import",
      request
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể lập phiếu nhập hàng."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}
