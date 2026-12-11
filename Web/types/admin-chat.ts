export type AdminChatMessageType = "text" | "image";

export interface AdminChatMessageResponse {
  id?: number | null;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  type: AdminChatMessageType | string;
  timestamp: string;
  clientMessageId?: string;
}

export interface AdminChatConversationResponse {
  clientId: string;
  clientName: string;
  online: boolean;
  lastMessage: AdminChatMessageResponse | null;
}

export interface AdminChatMessageRequest {
  receiverId: string;
  content: string;
  type: AdminChatMessageType;
  clientMessageId: string;
}

export interface AdminChatErrorResponse {
  type?: "error";
  clientMessageId?: string;
  message: string;
}
