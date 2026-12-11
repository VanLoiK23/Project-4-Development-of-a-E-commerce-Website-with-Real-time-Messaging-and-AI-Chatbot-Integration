import axiosInstance from "@/utils/axios.customize";
import type { CustomerChatMessageResponse } from "@/types/customer-chat";

export type CustomerChatApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

function extractChatApiError(
  err: unknown,
  fallback: string
): { message: string; status?: number } {
  if (!err) return { message: fallback };
  if (typeof err === "string") return { message: err };

  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    const status = typeof obj.status === "number" ? obj.status : undefined;
    const message =
      typeof obj.message === "string"
        ? obj.message
        : typeof obj.error === "string"
          ? obj.error
          : undefined;
    return { message: message?.trim() || fallback, status };
  }

  return { message: fallback };
}

export async function getCustomerChatHistoryApi(
  options: { beforeId?: number; limit?: number } = {}
): Promise<CustomerChatApiResponse<CustomerChatMessageResponse[]>> {
  try {
    const res = await axiosInstance.get<CustomerChatMessageResponse[]>(
      "chat/history",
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
      "Không thể tải lịch sử trò chuyện."
    );
    return { ok: false, error: parsed.message, status: parsed.status };
  }
}
