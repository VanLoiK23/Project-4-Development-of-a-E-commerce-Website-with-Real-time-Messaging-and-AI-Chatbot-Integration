export type CustomerChatMessageType = "text" | "image";
export interface CustomerChatMessage {
  id?: number;
  senderId: string;
  senderName?: string;
  receiverId: string;
  content: string;
  type: CustomerChatMessageType;
  timestamp: string;
  clientMessageId?: string;
  localStatus?: "sending" | "sent" | "failed";
}
export interface CustomerChatError {
  type: "error";
  clientMessageId?: string;
  message: string;
}
export interface CustomerChatRequest {
  content: string;
  type: CustomerChatMessageType;
  clientMessageId: string;
}
