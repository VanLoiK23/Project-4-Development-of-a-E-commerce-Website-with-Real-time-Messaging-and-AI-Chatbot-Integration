import axiosClient from "@/api/axiosClient";
import type {
  ApiResponse,
  CommentProductRequest,
  CommentProductResponse,
  PagedModelMetadata,
  ReviewFilterParams,
  SpringPagedModel,
} from "@/types/admin-review";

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
      : Math.ceil(totalElements / size);

  const page: PagedModelMetadata = {
    size,
    number,
    totalElements,
    totalPages,
  };
  return { content, page };
}

function extractReviewApiError(
  error: unknown,
  fallback: string
): { message: string; status?: number } {
  if (!error || typeof error !== "object") {
    return { message: typeof error === "string" ? error : fallback };
  }

  const err = error as {
    message?: unknown;
    status?: unknown;
    response?: { status?: unknown; data?: unknown };
  };
  const status =
    typeof err.response?.status === "number"
      ? err.response.status
      : typeof err.status === "number"
        ? err.status
        : undefined;

  if (status === 401) {
    return { message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", status };
  }
  if (status === 403) {
    return { message: "Tài khoản không có quyền Quản trị viên (ADMIN).", status };
  }

  const data = err.response?.data;
  if (data && typeof data === "object") {
    const body = data as Record<string, unknown>;
    const rawMessage = body.message ?? body.error;
    if (typeof rawMessage === "string" && rawMessage.trim()) {
      return { message: rawMessage.trim(), status };
    }
    if (rawMessage && typeof rawMessage === "object" && !Array.isArray(rawMessage)) {
      const first = Object.values(rawMessage as Record<string, unknown>).find(
        (item) => typeof item === "string" && item.trim()
      );
      if (typeof first === "string") return { message: first.trim(), status };
    }
  }

  return { message: fallback, status };
}

function buildReviewParams(filter: ReviewFilterParams): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: filter.page ?? 0,
    size: Math.min(Math.max(filter.size ?? 10, 1), 50),
    sort: filter.sort ?? "ngayDanhGia,desc",
  };

  if (filter.keyword?.trim()) params.keyword = filter.keyword.trim();
  if (filter.rating != null) params.rating = filter.rating;
  if (filter.aspect) params.aspect = filter.aspect;
  // Spring enum binding nhận tên enum, không phải code 1/2/3 hoặc dbValue 0/1.
  if (filter.sentiment) params.sentiment = filter.sentiment;
  if (filter.replyStatus) params.replyStatus = filter.replyStatus;
  if (filter.productId != null) params.productId = filter.productId;

  return params;
}

export async function getAdminReviewsApi(
  filter: ReviewFilterParams = {}
): Promise<ApiResponse<SpringPagedModel<CommentProductResponse>>> {
  try {
    const params = buildReviewParams(filter);
    const response = await axiosClient.get<unknown>("admin/reviews", { params });
    return {
      ok: true,
      data: normalizePagedModel<CommentProductResponse>(
        response.data,
        Number(params.page),
        Number(params.size)
      ),
    };
  } catch (error: unknown) {
    const parsed = extractReviewApiError(error, "Không thể tải danh sách bình luận.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function getAdminReviewDetailApi(
  id: number
): Promise<ApiResponse<CommentProductResponse>> {
  try {
    const response = await axiosClient.get<CommentProductResponse>(`admin/reviews/${id}`);
    return { ok: true, data: response.data };
  } catch (error: unknown) {
    const parsed = extractReviewApiError(error, "Không thể tải chi tiết bình luận.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function replyAdminReviewApi(
  id: number,
  request: CommentProductRequest
): Promise<ApiResponse<CommentProductResponse>> {
  try {
    const response = await axiosClient.post<CommentProductResponse>(
      `admin/reviews/${id}/reply`,
      { feedbackContent: request.feedbackContent.trim() }
    );
    return { ok: true, data: response.data };
  } catch (error: unknown) {
    const parsed = extractReviewApiError(error, "Không thể gửi phản hồi bình luận.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function updateAdminReviewReplyApi(
  id: number,
  request: CommentProductRequest
): Promise<ApiResponse<CommentProductResponse>> {
  try {
    const response = await axiosClient.put<CommentProductResponse>(
      `admin/reviews/${id}/reply`,
      { feedbackContent: request.feedbackContent.trim() }
    );
    return { ok: true, data: response.data };
  } catch (error: unknown) {
    const parsed = extractReviewApiError(error, "Không thể cập nhật phản hồi.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function deleteAdminReviewApi(
  id: number
): Promise<ApiResponse<void>> {
  try {
    await axiosClient.delete(`admin/reviews/${id}`);
    return { ok: true, data: undefined };
  } catch (error: unknown) {
    const parsed = extractReviewApiError(error, "Không thể xóa bình luận.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}
