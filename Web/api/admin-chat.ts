import axiosInstance from "@/utils/axios.customize";
import type {
  AdminChatConversationResponse,
  AdminChatMessageResponse,
} from "@/types/admin-chat";

export type AdminChatApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

function extractChatApiError(err: unknown, fallback: string): {
  message: string;
  status?: number;
} {
  if (!err) return { message: fallback };
  if (typeof err === "string") return { message: err };

  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    const status = typeof obj.status === "number" ? obj.status : undefined;
    const response =
      obj.response && typeof obj.response === "object"
        ? (obj.response as Record<string, unknown>)
        : undefined;
    const responseData =
      response?.data && typeof response.data === "object"
        ? (response.data as Record<string, unknown>)
        : undefined;

    const message =
      typeof responseData?.message === "string"
        ? responseData.message
        : typeof obj.message === "string"
          ? obj.message
          : typeof responseData?.error === "string"
            ? responseData.error
            : typeof obj.error === "string"
              ? obj.error
              : undefined;

    return { message: message?.trim() || fallback, status };
  }

  return { message: fallback };
}

/** GET /api/admin/chat/conversations?limit=100 */
export async function getAdminChatConversationsApi(
  limit = 100
): Promise<AdminChatApiResponse<AdminChatConversationResponse[]>> {
  try {
    const res = await axiosInstance.get<AdminChatConversationResponse[]>(
      "admin/chat/conversations",
      { params: { limit } }
    );
    return { ok: true, data: Array.isArray(res.data) ? res.data : [] };
  } catch (err: unknown) {
    const parsed = extractChatApiError(
      err,
      "Không thể tải danh sách hội thoại khách hàng."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/** GET /api/admin/chat/conversations/{clientId}/messages */
export async function getAdminChatMessagesApi(
  clientId: string,
  options: { beforeId?: number; limit?: number } = {}
): Promise<AdminChatApiResponse<AdminChatMessageResponse[]>> {
  try {
    const res = await axiosInstance.get<AdminChatMessageResponse[]>(
      `admin/chat/conversations/${encodeURIComponent(clientId)}/messages`,
      {
        params: {
          limit: options.limit ?? 50,
          ...(options.beforeId ? { beforeId: options.beforeId } : {}),
        },
      }
    );
    return { ok: true, data: Array.isArray(res.data) ? res.data : [] };
  } catch (err: unknown) {
    const parsed = extractChatApiError(
      err,
      "Không thể tải lịch sử tin nhắn."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

/** DELETE /api/admin/chat/conversations/{clientId} */
export async function deleteAdminChatConversationApi(
  clientId: string
): Promise<AdminChatApiResponse<void>> {
  try {
    await axiosInstance.delete(
      `admin/chat/conversations/${encodeURIComponent(clientId)}`
    );
    return { ok: true, data: undefined };
  } catch (err: unknown) {
    const parsed = extractChatApiError(
      err,
      "Không thể xóa cuộc trò chuyện này."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}
