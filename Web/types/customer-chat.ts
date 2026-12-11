export type CustomerChatMessageType = "text" | "image";

export interface CustomerChatMessageResponse {
  id?: number | null;
  senderId: string;
  senderName?: string;
  receiverId?: string;
  content: string;
  type?: CustomerChatMessageType | string;
  timestamp?: string;
  clientMessageId?: string;
}

export interface CustomerChatSocketError {
  type: "error";
  clientMessageId?: string;
  message?: string;
}

export interface CustomerChatMessageRequest {
  content: string;
  type: CustomerChatMessageType;
  clientMessageId: string;
}

export type CustomerChatSender = "me" | "admin";
export type CustomerChatDeliveryStatus = "sending" | "sent" | "failed";

export interface CustomerChatMessage {
  key: string;
  serverId?: number;
  clientMessageId?: string;
  sender: CustomerChatSender;
  content: string;
  type: CustomerChatMessageType;
  timestamp?: string;
  localTime: number;
  status: CustomerChatDeliveryStatus;
  error?: string;
}
