import axiosInstance from "@/utils/axios.customize";
import type { AdminApiResponse } from "@/api/admin-accounts";
import type {
  AdminProductFilterParams,
  AdminProductLookupData,
  AdminProductResponse,
  CategoryResponse,
  ColorResponse,
  KhuVucKhoResponse,
  NhaCungCapResponse,
  PagedModelMetadata,
  ProductImportRequestPayload,
  ProductImportResponse,
  ProductRequestPayload,
  ProductStatusActionResponse,
  RamResponse,
  RomResponse,
  SpringPagedModel,
  XuatXuResponse,
} from "@/types/admin-product";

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

function extractProductApiError(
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
              ? `${firstMessage} (+${entries.length - 1} lỗi khác)`
              : firstMessage,
          status,
          fieldErrors,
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

function buildProductFormData(
  product: ProductRequestPayload,
  images: File[]
): FormData {
  const formData = new FormData();
  formData.append(
    "product",
    new Blob([JSON.stringify(product)], { type: "application/json" })
  );
  images.forEach((file) => {
    formData.append("img", file);
  });
  return formData;
}

/**
 * GET /api/admin/products
 */
export async function getAdminProductsApi(
  filter: AdminProductFilterParams = {}
): Promise<AdminApiResponse<SpringPagedModel<AdminProductResponse>>> {
  try {
    const params = buildProductFilterParams(filter);
    const res = await axiosInstance.get<unknown>("admin/products", { params });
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

/**
 * GET /api/admin/products/{id}
 */
export async function getAdminProductDetailApi(
  id: number
): Promise<AdminApiResponse<AdminProductResponse>> {
  try {
    const res = await axiosInstance.get<AdminProductResponse>(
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

/**
 * POST /api/admin/products (multipart/form-data: product JSON part + img files)
 */
export async function createAdminProductApi(
  product: ProductRequestPayload,
  images: File[]
): Promise<AdminApiResponse<AdminProductResponse>> {
  try {
    const formData = buildProductFormData(product, images);
    const res = await axiosInstance.post<AdminProductResponse>(
      "admin/products",
      formData
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể tạo sản phẩm mới. Vui lòng kiểm tra lại dữ liệu."
    );
    return {
      ok: false,
      error: parsed.message,
      status: parsed.status,
      fieldErrors: parsed.fieldErrors,
    };
  }
}

/**
 * PUT /api/admin/products/{id} (multipart/form-data: product JSON part + optional img files)
 */
export async function updateAdminProductApi(
  id: number,
  product: ProductRequestPayload,
  images: File[] = []
): Promise<AdminApiResponse<AdminProductResponse>> {
  try {
    const formData = buildProductFormData(product, images);
    const res = await axiosInstance.put<AdminProductResponse>(
      `admin/products/${id}`,
      formData
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể cập nhật thông tin sản phẩm."
    );
    return {
      ok: false,
      error: parsed.message,
      status: parsed.status,
      fieldErrors: parsed.fieldErrors,
    };
  }
}

/**
 * PATCH /api/admin/products/{id}/status?status={0|1}
 */
export async function updateAdminProductStatusApi(
  id: number,
  status: 0 | 1
): Promise<AdminApiResponse<ProductStatusActionResponse>> {
  try {
    const res = await axiosInstance.patch<ProductStatusActionResponse>(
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

/**
 * DELETE /api/admin/products/{id} (soft delete -> move to trash)
 */
export async function softDeleteAdminProductApi(
  id: number
): Promise<AdminApiResponse<ProductStatusActionResponse>> {
  try {
    const res = await axiosInstance.delete<ProductStatusActionResponse>(
      `admin/products/${id}`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể chuyển sản phẩm vào thùng rác."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * PATCH /api/admin/products/{id}/restore
 */
export async function restoreAdminProductApi(
  id: number
): Promise<AdminApiResponse<ProductStatusActionResponse>> {
  try {
    const res = await axiosInstance.patch<ProductStatusActionResponse>(
      `admin/products/${id}/restore`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể khôi phục sản phẩm từ thùng rác."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * POST /api/admin/products/import
 */
export async function importAdminProductApi(
  request: ProductImportRequestPayload
): Promise<AdminApiResponse<ProductImportResponse>> {
  try {
    const res = await axiosInstance.post<ProductImportResponse>(
      "admin/products/import",
      request
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể lập phiếu nhập hàng."
    );
    return {
      ok: false,
      error: parsed.message,
      status: parsed.status,
      fieldErrors: parsed.fieldErrors,
    };
  }
}

/**
 * GET /api/admin/suppliers
 */
export async function getAdminSuppliersApi(): Promise<
  AdminApiResponse<NhaCungCapResponse[]>
> {
  try {
    const res = await axiosInstance.get<NhaCungCapResponse[]>("admin/suppliers");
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

export type AdminAttributeType =
  | "thuonghieu"
  | "xuatxu"
  | "mausac"
  | "ram"
  | "rom";

/**
 * GET /api/admin/attributes?type={type}
 */
export async function getAdminAttributesApi<T>(
  type: AdminAttributeType
): Promise<AdminApiResponse<T[]>> {
  try {
    const res = await axiosInstance.get<T[]>("admin/attributes", {
      params: { type },
    });
    return {
      ok: true,
      data: Array.isArray(res.data) ? res.data : [],
    };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      `Không thể tải danh sách thuộc tính (${type}).`
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/**
 * GET /api/admin/warehouses
 */
export async function getAdminWarehousesApi(): Promise<
  AdminApiResponse<KhuVucKhoResponse[]>
> {
  try {
    const res = await axiosInstance.get<KhuVucKhoResponse[]>("admin/warehouses");
    return {
      ok: true,
      data: Array.isArray(res.data) ? res.data : [],
    };
  } catch (err: unknown) {
    const parsed = extractProductApiError(
      err,
      "Không thể tải danh sách khu vực kho."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

function filterUsable<T extends { status?: number | null; trash?: string | null }>(
  list: T[]
): T[] {
  return list.filter(
    (item) =>
      (item.trash === undefined ||
        item.trash === null ||
        item.trash.toLowerCase() === "active") &&
      (item.status === undefined || item.status === null || item.status === 1)
  );
}

/**
 * Loads all attribute & warehouse dropdown options in parallel.
 * Tolerates partial failures (e.g. if an endpoint is pending implementation) without blocking the form.
 */
export async function getAdminProductLookupsApi(): Promise<AdminProductLookupData> {
  const [brandsRes, originsRes, colorsRes, ramsRes, romsRes, warehousesRes] =
    await Promise.all([
      getAdminAttributesApi<CategoryResponse>("thuonghieu"),
      getAdminAttributesApi<XuatXuResponse>("xuatxu"),
      getAdminAttributesApi<ColorResponse>("mausac"),
      getAdminAttributesApi<RamResponse>("ram"),
      getAdminAttributesApi<RomResponse>("rom"),
      getAdminWarehousesApi(),
    ]);

  const failedSources: string[] = [];
  if (!brandsRes.ok) failedSources.push("Thương hiệu");
  if (!originsRes.ok) failedSources.push("Xuất xứ");
  if (!colorsRes.ok) failedSources.push("Màu sắc");
  if (!ramsRes.ok) failedSources.push("RAM");
  if (!romsRes.ok) failedSources.push("ROM");
  if (!warehousesRes.ok) failedSources.push("Khu vực kho");

  return {
    brands: brandsRes.ok ? filterUsable(brandsRes.data) : [],
    origins: originsRes.ok ? filterUsable(originsRes.data) : [],
    colors: colorsRes.ok ? filterUsable(colorsRes.data) : [],
    rams: ramsRes.ok ? filterUsable(ramsRes.data) : [],
    roms: romsRes.ok ? filterUsable(romsRes.data) : [],
    warehouses: warehousesRes.ok ? filterUsable(warehousesRes.data) : [],
    failedSources,
  };
}
