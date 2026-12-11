export type ChatMessageType = "text" | "image";

export interface ChatMessageResponse {
  id: number | null;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  type: ChatMessageType | string;
  timestamp: string;
  clientMessageId?: string | null;
}

export interface ChatConversationResponse {
  clientId: string;
  clientName: string;
  online: boolean;
  lastMessage: ChatMessageResponse | null;
}

export interface ChatMessageRequest {
  receiverId: string;
  content: string;
  type: ChatMessageType;
  clientMessageId: string;
}

export interface ChatErrorResponse {
  type: "error";
  clientMessageId?: string | null;
  message: string;
}

export type ChatSocketIncoming =
  | ChatMessageResponse
  | ChatErrorResponse
  | "pong";

export interface LocalChatMessage extends ChatMessageResponse {
  localStatus?: "sending" | "sent" | "failed";
  localError?: string;
}

export function getChatInitial(name?: string | null): string {
  const value = (name || "").trim();
  return value ? Array.from(value)[0].toLocaleUpperCase("vi-VN") : "?";
}

export function formatChatTime(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Hôm qua";
  return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

export function isImageDataUri(content?: string | null): boolean {
  return !!content && /^data:image\/(png|jpeg|gif|webp);base64,/i.test(content);
}

export function getChatPreview(message?: ChatMessageResponse | null): string {
  if (!message) return "Chưa có tin nhắn";
  if (message.type === "image" || isImageDataUri(message.content)) return "📷 Hình ảnh";
  return message.content || "Tin nhắn";
}
