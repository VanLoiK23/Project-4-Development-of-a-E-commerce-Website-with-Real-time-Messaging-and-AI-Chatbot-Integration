import axiosInstance from "@/utils/axios.customize";
import type { AdminApiResponse } from "@/api/admin-accounts";
import type {
  ImportReceiptFilter,
  PagedModelMetadata,
  PhieuNhapResponse,
  SpringPagedModel,
} from "@/types/admin-import-receipt";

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

function extractImportReceiptApiError(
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

function buildImportReceiptFilterQuery(
  filter: ImportReceiptFilter
): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: filter.page ?? 0,
    size: filter.size ?? 10,
    sortBy: filter.sortBy ?? "thoiGian",
    direction: filter.direction ?? "desc",
  };

  if (filter.timeRange) {
    params.timeRange = filter.timeRange;
  }

  return params;
}

async function fetchImportReceiptsList(
  endpoint: "admin/import-receipts" | "admin/import-receipts/archived",
  filter: ImportReceiptFilter = {},
  fallbackError: string
): Promise<AdminApiResponse<SpringPagedModel<PhieuNhapResponse>>> {
  try {
    const params = buildImportReceiptFilterQuery(filter);
    const res = await axiosInstance.get<unknown>(endpoint, { params });
    return {
      ok: true,
      data: normalizePagedModel<PhieuNhapResponse>(
        res.data,
        Number(params.page),
        Number(params.size)
      ),
    };
  } catch (err: unknown) {
    const parsed = extractImportReceiptApiError(err, fallbackError);
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function getAdminImportReceiptsApi(
  filter: ImportReceiptFilter = {}
): Promise<AdminApiResponse<SpringPagedModel<PhieuNhapResponse>>> {
  return fetchImportReceiptsList(
    "admin/import-receipts",
    filter,
    "Không thể tải danh sách phiếu nhập."
  );
}

export async function getAdminArchivedImportReceiptsApi(
  filter: ImportReceiptFilter = {}
): Promise<AdminApiResponse<SpringPagedModel<PhieuNhapResponse>>> {
  return fetchImportReceiptsList(
    "admin/import-receipts/archived",
    filter,
    "Không thể tải danh sách phiếu nhập đã lưu trữ."
  );
}

export async function getAdminImportReceiptDetailApi(
  id: number
): Promise<AdminApiResponse<PhieuNhapResponse>> {
  try {
    const res = await axiosInstance.get<PhieuNhapResponse>(
      `admin/import-receipts/${id}`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractImportReceiptApiError(
      err,
      "Không thể tải thông tin chi tiết phiếu nhập."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function archiveAdminImportReceiptApi(
  id: number
): Promise<AdminApiResponse<PhieuNhapResponse>> {
  try {
    const res = await axiosInstance.patch<PhieuNhapResponse>(
      `admin/import-receipts/${id}/archive`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractImportReceiptApiError(
      err,
      "Không thể lưu trữ phiếu nhập."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function restoreAdminImportReceiptApi(
  id: number
): Promise<AdminApiResponse<PhieuNhapResponse>> {
  try {
    const res = await axiosInstance.patch<PhieuNhapResponse>(
      `admin/import-receipts/${id}/restore`
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const parsed = extractImportReceiptApiError(
      err,
      "Không thể khôi phục phiếu nhập."
    );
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

  const utf8Match = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(headerValue);
  if (utf8Match?.[1]) {
    try {
      const decoded = decodeURIComponent(
        utf8Match[1].trim().replace(/^"|"$/g, "")
      );
      if (decoded) return decoded;
    } catch {
    }
  }

  const plainMatch = /filename\s*=\s*"?([^";]+)"?/i.exec(headerValue);
  if (plainMatch?.[1]) {
    const cleaned = plainMatch[1].trim();
    if (cleaned) return cleaned;
  }

  return fallbackFileName;
}

export async function exportAdminImportReceiptWordApi(
  id: number
): Promise<AdminApiResponse<{ fileName: string }>> {
  try {
    const res = await axiosInstance.get<Blob>(
      `admin/import-receipts/${id}/export`,
      {
        responseType: "blob",
        headers: {
          Accept: "application/msword, application/octet-stream, */*",
        },
      }
    );

    const contentDisposition =
      res.headers?.["content-disposition"] ??
      (typeof res.headers?.get === "function"
        ? res.headers.get("content-disposition")
        : undefined);

    const fallbackName = `phieu-nhap-${id}.doc`;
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
        const parsed = extractImportReceiptApiError(
          parsedJson,
          "Không thể xuất file Word cho phiếu nhập này."
        );
        return { ok: false, error: parsed.message, status: parsed.status };
      } catch {
        return {
          ok: false,
          error: "Không thể xuất file Word cho phiếu nhập này.",
        };
      }
    }

    const parsed = extractImportReceiptApiError(
      err,
      "Không thể xuất file Word cho phiếu nhập này."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}
