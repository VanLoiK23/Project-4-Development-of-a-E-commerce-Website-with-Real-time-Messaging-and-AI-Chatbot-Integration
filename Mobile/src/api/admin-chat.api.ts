import axiosClient from "@/api/axiosClient";
import type {
  ChatConversationResponse,
  ChatMessageResponse,
} from "@/types/admin-chat";

export type ChatApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

function parseError(error: unknown, fallback: string): { message: string; status?: number } {
  if (typeof error === "string") return { message: error };
  if (error && typeof error === "object") {
    const value = error as Record<string, unknown>;
    const status = typeof value.status === "number" ? value.status : undefined;
    if (status === 401) return { message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", status };
    if (status === 403) return { message: "Tài khoản không có quyền Quản trị viên (ADMIN).", status };
    const message = value.message ?? value.error;
    if (typeof message === "string" && message.trim()) return { message: message.trim(), status };
  }
  return { message: fallback };
}

export async function getAdminChatConversationsApi(
  limit = 100
): Promise<ChatApiResult<ChatConversationResponse[]>> {
  try {
    const response = await axiosClient.get<ChatConversationResponse[]>("admin/chat/conversations", {
      params: { limit: Math.min(Math.max(limit, 1), 200) },
    });
    return { ok: true, data: Array.isArray(response.data) ? response.data : [] };
  } catch (error) {
    const parsed = parseError(error, "Không thể tải danh sách cuộc trò chuyện.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function getAdminChatMessagesApi(
  clientId: string,
  options: { beforeId?: number; limit?: number } = {}
): Promise<ChatApiResult<ChatMessageResponse[]>> {
  try {
    const response = await axiosClient.get<ChatMessageResponse[]>(
      `admin/chat/conversations/${encodeURIComponent(clientId)}/messages`,
      {
        params: {
          limit: Math.min(Math.max(options.limit ?? 50, 1), 100),
          ...(options.beforeId != null ? { beforeId: options.beforeId } : {}),
        },
      }
    );
    return { ok: true, data: Array.isArray(response.data) ? response.data : [] };
  } catch (error) {
    const parsed = parseError(error, "Không thể tải lịch sử tin nhắn.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}

export async function deleteAdminChatConversationApi(
  clientId: string
): Promise<ChatApiResult<void>> {
  try {
    await axiosClient.delete(`admin/chat/conversations/${encodeURIComponent(clientId)}`);
    return { ok: true, data: undefined };
  } catch (error) {
    const parsed = parseError(error, "Không thể xóa cuộc trò chuyện.");
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}
