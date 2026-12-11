import axiosInstance from "@/utils/axios.customize";
import type { ApiResponse, CommentProductRequest, CommentProductResponse, PagedModelMetadata, ReviewFilterParams, SpringPagedModel } from "@/types/admin-reviews";

function normalizePagedModel<T>(raw: unknown, fallbackPage = 0, fallbackSize = 10): SpringPagedModel<T> {
    if (!raw || typeof raw !== "object") return { content: [], page: { number: fallbackPage, size: fallbackSize, totalElements: 0, totalPages: 0 } };
    const record = raw as Record<string, unknown>;
    const content = Array.isArray(record.content) ? record.content as T[] : [];
    const meta = record.page && typeof record.page === "object" ? record.page as Record<string, unknown> : record;
    const size = typeof meta.size === "number" && meta.size > 0 ? meta.size : fallbackSize;
    const number = typeof meta.number === "number" && meta.number >= 0 ? meta.number : fallbackPage;
    const totalElements = typeof meta.totalElements === "number" && meta.totalElements >= 0 ? meta.totalElements : content.length;
    const totalPages = typeof meta.totalPages === "number" && meta.totalPages >= 0 ? meta.totalPages : Math.ceil(totalElements / size);
    const page: PagedModelMetadata = { size, number, totalElements, totalPages };
    return { content, page };
}
function parseError(error: unknown, fallback: string): { message: string; status?: number } {
    if (!error || typeof error !== "object") return { message: typeof error === "string" ? error : fallback };
    const e = error as { status?: unknown; response?: { status?: unknown; data?: unknown } };
    const status = typeof e.response?.status === "number" ? e.response.status : typeof e.status === "number" ? e.status : undefined;
    if (status === 401) return { message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", status };
    if (status === 403) return { message: "Tài khoản không có quyền Quản trị viên (ADMIN).", status };
    const data = e.response?.data;
    if (data && typeof data === "object") {
        const body = data as Record<string, unknown>;
        const message = body.message ?? body.error;
        if (typeof message === "string" && message.trim()) return { message: message.trim(), status };
        if (message && typeof message === "object" && !Array.isArray(message)) {
            const first = Object.values(message as Record<string, unknown>).find(v => typeof v === "string" && v.trim());
            if (typeof first === "string") return { message: first.trim(), status };
        }
    }
    return { message: fallback, status };
}
function buildParams(filter: ReviewFilterParams): Record<string, string | number> {
    const params: Record<string, string | number> = { page: filter.page ?? 0, size: Math.min(Math.max(filter.size ?? 10, 1), 50), sort: filter.sort ?? "ngayDanhGia,desc" };
    if (filter.keyword?.trim()) params.keyword = filter.keyword.trim();
    if (filter.rating != null) params.rating = filter.rating;
    if (filter.aspect) params.aspect = filter.aspect;
    if (filter.aspect && filter.sentiment) params.sentiment = filter.sentiment;
    if (filter.replyStatus) params.replyStatus = filter.replyStatus;
    if (filter.productId != null) params.productId = filter.productId;
    return params;
}
export async function getAdminReviewsApi(filter: ReviewFilterParams = {}): Promise<ApiResponse<SpringPagedModel<CommentProductResponse>>> {
    try {
        const params = buildParams(filter);
        const response = await axiosInstance.get<unknown>("admin/reviews", { params });
        return { ok: true, data: normalizePagedModel<CommentProductResponse>(response.data, Number(params.page), Number(params.size)) };
    } catch (error) { const p = parseError(error, "Không thể tải danh sách bình luận."); return { ok: false, error: p.message, status: p.status }; }
}
export async function getAdminReviewDetailApi(id: number): Promise<ApiResponse<CommentProductResponse>> {
    try { const r = await axiosInstance.get<CommentProductResponse>(`admin/reviews/${id}`); return { ok: true, data: r.data }; }
    catch (error) { const p = parseError(error, "Không thể tải chi tiết bình luận."); return { ok: false, error: p.message, status: p.status }; }
}
export async function replyAdminReviewApi(id: number, request: CommentProductRequest): Promise<ApiResponse<CommentProductResponse>> {
    try { const r = await axiosInstance.post<CommentProductResponse>(`admin/reviews/${id}/reply`, { feedbackContent: request.feedbackContent.trim() }); return { ok: true, data: r.data }; }
    catch (error) { const p = parseError(error, "Không thể gửi phản hồi bình luận."); return { ok: false, error: p.message, status: p.status }; }
}
export async function updateAdminReviewReplyApi(id: number, request: CommentProductRequest): Promise<ApiResponse<CommentProductResponse>> {
    try { const r = await axiosInstance.put<CommentProductResponse>(`admin/reviews/${id}/reply`, { feedbackContent: request.feedbackContent.trim() }); return { ok: true, data: r.data }; }
    catch (error) { const p = parseError(error, "Không thể cập nhật phản hồi."); return { ok: false, error: p.message, status: p.status }; }
}
export async function deleteAdminReviewApi(id: number): Promise<ApiResponse<void>> {
    try { await axiosInstance.delete(`admin/reviews/${id}`); return { ok: true, data: undefined }; }
    catch (error) { const p = parseError(error, "Không thể xóa bình luận."); return { ok: false, error: p.message, status: p.status }; }
}
