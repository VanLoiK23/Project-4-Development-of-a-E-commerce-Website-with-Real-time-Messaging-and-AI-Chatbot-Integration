import axiosClient, { getApiBaseUrl } from "@/api/axiosClient";
import { getStoredAccessToken } from "@/lib/auth-token";
import type { CustomerChatError, CustomerChatMessage, CustomerChatRequest } from "@/types/customer-chat";

export async function getCustomerChatHistory(beforeId?: number, limit = 50) {
  const response = await axiosClient.get<CustomerChatMessage[]>("chat/history", {
    params: { ...(beforeId ? { beforeId } : {}), limit },
  });
  return response.data;
}

export function createCustomerChatSocketUrl(token: string) {
  const apiUrl = new URL(getApiBaseUrl());
  const protocol = apiUrl.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${apiUrl.host}/ws/chat?token=${encodeURIComponent(token)}`;
}

export async function openCustomerChatSocket() {
  const token = await getStoredAccessToken();
  if (!token) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  return new WebSocket(createCustomerChatSocketUrl(token));
}

export function createCustomerChatRequest(content: string, type: "text" | "image"): CustomerChatRequest {
  return {
    content,
    type,
    clientMessageId: `customer-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`,
  };
}

export function parseCustomerSocketPayload(raw: string): CustomerChatMessage | CustomerChatError | "pong" | null {
  if (raw === "pong") return "pong";
  try {
    const value = JSON.parse(raw) as CustomerChatMessage | CustomerChatError;
    if (value && value.type === "error" && "message" in value) return value as CustomerChatError;
    if (value && typeof value.senderId === "string" && typeof value.content === "string") return value as CustomerChatMessage;
    return null;
  } catch {
    return null;
  }
}
