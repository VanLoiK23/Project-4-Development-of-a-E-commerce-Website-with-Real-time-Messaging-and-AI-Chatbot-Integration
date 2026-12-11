"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getCustomerChatHistoryApi } from "@/api/customer-chat";
import {
  openChatSocket,
  type ChatSocketController,
  type ChatSocketStatus,
} from "@/lib/chat-socket";
import { playTingTingSound } from "@/lib/notification-sound";
import type {
  CustomerChatMessage,
  CustomerChatMessageRequest,
  CustomerChatMessageResponse,
  CustomerChatMessageType,
  CustomerChatSocketError,
} from "@/types/customer-chat";

const API_LIMIT = 50;
export const CHAT_MAX_TEXT_LENGTH = 2000;
const ADMIN_ALIAS = "admin";

function newClientMessageId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function mapServerMessage(msg: CustomerChatMessageResponse): CustomerChatMessage {
  const serverId = typeof msg.id === "number" ? msg.id : undefined;
  const clientMessageId = msg.clientMessageId || undefined;
  return {
    key: clientMessageId
      ? `c-${clientMessageId}`
      : serverId != null
        ? `s-${serverId}`
        : `l-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    serverId,
    clientMessageId,
    sender: msg.senderId?.toLowerCase() === ADMIN_ALIAS ? "admin" : "me",
    content: msg.content,
    type: msg.type === "image" ? "image" : "text",
    timestamp: typeof msg.timestamp === "string" ? msg.timestamp : undefined,
    localTime: Date.now(),
    status: "sent",
  };
}

/** Gộp tin realtime vào danh sách (khớp tin tạm theo clientMessageId). */
function upsertLive(
  prev: CustomerChatMessage[],
  incoming: CustomerChatMessage
): CustomerChatMessage[] {
  if (incoming.clientMessageId) {
    const index = prev.findIndex(
      (item) => item.clientMessageId === incoming.clientMessageId
    );
    if (index >= 0) {
      const current = prev[index];
      const next = prev.slice();
      next[index] = {
        ...current,
        serverId: incoming.serverId ?? current.serverId,
        timestamp: incoming.timestamp ?? current.timestamp,
        content: incoming.content,
        status: "sent",
        error: undefined,
      };
      return next;
    }
  }
  if (
    incoming.serverId != null &&
    prev.some((item) => item.serverId === incoming.serverId)
  ) {
    return prev;
  }
  return [...prev, incoming];
}

/** Gộp trang tin mới nhất từ REST vào danh sách hiện có (không trùng lặp). */
function mergeLatest(
  current: CustomerChatMessage[],
  incoming: CustomerChatMessage[]
): CustomerChatMessage[] {
  const result = current.slice();
  const known = new Set<number>();
  for (const item of result) {
    if (item.serverId != null) known.add(item.serverId);
  }

  for (const row of incoming) {
    if (row.serverId != null && known.has(row.serverId)) continue;

    // Tin admin nhận realtime chưa có id: khớp với bản đã lưu (cùng nội dung + giây).
    const liveIndex = result.findIndex(
      (item) =>
        item.sender === "admin" &&
        item.serverId == null &&
        item.type === row.type &&
        item.content === row.content &&
        (!item.timestamp ||
          !row.timestamp ||
          item.timestamp.slice(0, 19) === row.timestamp.slice(0, 19))
    );
    if (liveIndex >= 0) {
      result[liveIndex] = {
        ...result[liveIndex],
        serverId: row.serverId,
        timestamp: row.timestamp ?? result[liveIndex].timestamp,
      };
      if (row.serverId != null) known.add(row.serverId);
      continue;
    }

    const position = result.findIndex(
      (item) =>
        item.timestamp != null &&
        row.timestamp != null &&
        item.timestamp > row.timestamp
    );
    if (position >= 0) {
      result.splice(position, 0, row);
    } else {
      let end = result.length;
      while (end > 0 && result[end - 1].status === "sending") end -= 1;
      result.splice(end, 0, row);
    }
    if (row.serverId != null) known.add(row.serverId);
  }
  return result;
}

export interface UseCustomerChatOptions {
  /** Kết nối ngay khi đã đăng nhập bằng tài khoản khách hàng. */
  enabled: boolean;
  /** Dùng để reset khi đổi tài khoản. */
  userId: string | null;
  /** Người dùng đang xem khung chat quản trị viên (để tính tin chưa đọc). */
  viewing: boolean;
}

export function useCustomerChat({
  enabled,
  userId,
  viewing,
}: UseCustomerChatOptions) {
  const [messages, setMessages] = useState<CustomerChatMessage[]>([]);
  const [status, setStatus] = useState<ChatSocketStatus>("idle");
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [unread, setUnread] = useState(0);

  const controllerRef = useRef<ChatSocketController | null>(null);
  const viewingRef = useRef(viewing);
  const messagesRef = useRef<CustomerChatMessage[]>([]);
  const firstPageLoadedRef = useRef(false);
  const loadingOlderRef = useRef(false);

  useEffect(() => {
    viewingRef.current = viewing;
    if (viewing) setUnread(0);
  }, [viewing]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const loadLatest = useCallback(async () => {
    setLoadingHistory(true);
    const res = await getCustomerChatHistoryApi({ limit: API_LIMIT });
    if (res.ok) {
      const rows = res.data.map(mapServerMessage);
      setMessages((prev) => mergeLatest(prev, rows));
      if (!firstPageLoadedRef.current) {
        firstPageLoadedRef.current = true;
        setHasMore(res.data.length >= API_LIMIT);
      }
    } else {
      setNotice(res.error);
    }
    setHistoryLoaded(true);
    setLoadingHistory(false);
  }, []);

  const loadOlder = useCallback(async () => {
    if (loadingOlderRef.current) return;
    const first = messagesRef.current.find((item) => item.serverId != null);
    if (first?.serverId == null) return;

    loadingOlderRef.current = true;
    setLoadingHistory(true);
    const res = await getCustomerChatHistoryApi({
      beforeId: first.serverId,
      limit: API_LIMIT,
    });
    if (res.ok) {
      const rows = res.data.map(mapServerMessage);
      setMessages((prev) => {
        const known = new Set(
          prev.map((item) => item.serverId).filter((id) => id != null)
        );
        return [
          ...rows.filter((row) => row.serverId == null || !known.has(row.serverId)),
          ...prev,
        ];
      });
      setHasMore(res.data.length >= API_LIMIT);
    } else {
      setNotice(res.error);
    }
    setLoadingHistory(false);
    loadingOlderRef.current = false;
  }, []);

  const handleSocketMessage = useCallback((raw: string) => {
    let parsed: CustomerChatMessageResponse | CustomerChatSocketError;
    try {
      parsed = JSON.parse(raw) as
        | CustomerChatMessageResponse
        | CustomerChatSocketError;
    } catch {
      return;
    }
    if (!parsed || typeof parsed !== "object") return;

    if ("type" in parsed && parsed.type === "error") {
      const socketError = parsed as CustomerChatSocketError;
      const text = socketError.message || "Không gửi được tin nhắn.";
      const clientId = socketError.clientMessageId;
      if (clientId) {
        setMessages((prev) =>
          prev.map((item) =>
            item.clientMessageId === clientId && item.status === "sending"
              ? { ...item, status: "failed", error: text }
              : item
          )
        );
      }
      setNotice(text);
      return;
    }

    const message = parsed as CustomerChatMessageResponse;
    if (!message.senderId || typeof message.content !== "string") return;

    const incoming = mapServerMessage(message);
    setMessages((prev) => upsertLive(prev, incoming));

    if (incoming.sender === "admin") {
      playTingTingSound();
      if (!viewingRef.current) {
        setUnread((count) => count + 1);
      }
    }
  }, []);

  useEffect(() => {
    // Reset khi bật/tắt hoặc đổi tài khoản.
    setMessages([]);
    setHasMore(false);
    setHistoryLoaded(false);
    setUnread(0);
    setNotice(null);
    setAttempt(0);
    firstPageLoadedRef.current = false;
    loadingOlderRef.current = false;

    if (!enabled) {
      setStatus("idle");
      return;
    }

    void loadLatest();

    const controller = openChatSocket({
      onStatus: (nextStatus, info) => {
        setStatus(nextStatus);
        setAttempt(info.attempt);
        if (nextStatus === "connected") {
          setNotice(null);
        } else if (info.message) {
          setNotice(info.message);
        }
        if (nextStatus === "offline") {
          setMessages((prev) =>
            prev.some((item) => item.status === "sending")
              ? prev.map((item) =>
                  item.status === "sending"
                    ? {
                        ...item,
                        status: "failed",
                        error: "Mất kết nối, tin nhắn chưa được gửi.",
                      }
                    : item
                )
              : prev
          );
        }
      },
      onMessage: handleSocketMessage,
      // Kết nối lại: tải bù tin đã bỏ lỡ trong lúc offline.
      onOpen: ({ reconnect }) => {
        if (reconnect) void loadLatest();
      },
    });
    controllerRef.current = controller;

    return () => {
      controller.close();
      if (controllerRef.current === controller) controllerRef.current = null;
    };
  }, [enabled, userId, handleSocketMessage, loadLatest]);

  const send = useCallback(
    (content: string, type: CustomerChatMessageType): boolean => {
      const text = content.trim();
      if (!text) return false;

      if (type === "text" && text.length > CHAT_MAX_TEXT_LENGTH) {
        setNotice(`Tin nhắn quá dài (tối đa ${CHAT_MAX_TEXT_LENGTH} ký tự).`);
        return false;
      }

      const clientMessageId = newClientMessageId();
      const payload: CustomerChatMessageRequest = {
        content: text,
        type,
        clientMessageId,
      };

      const sent = controllerRef.current?.send(JSON.stringify(payload)) ?? false;
      if (!sent) {
        setNotice("Chat đang mất kết nối. Vui lòng chờ kết nối lại.");
        return false;
      }

      const optimistic: CustomerChatMessage = {
        key: `c-${clientMessageId}`,
        clientMessageId,
        sender: "me",
        content: text,
        type,
        localTime: Date.now(),
        status: "sending",
      };
      setMessages((prev) => [...prev, optimistic]);
      setNotice(null);
      return true;
    },
    []
  );

  const retry = useCallback(
    (key: string) => {
      const failed = messagesRef.current.find(
        (item) => item.key === key && item.status === "failed"
      );
      if (!failed) return;
      if (send(failed.content, failed.type)) {
        setMessages((prev) => prev.filter((item) => item.key !== key));
      }
    },
    [send]
  );

  const reconnect = useCallback(() => {
    controllerRef.current?.reconnectNow();
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  return {
    messages,
    status,
    attempt,
    notice,
    clearNotice,
    hasMore,
    loadingHistory,
    historyLoaded,
    unread,
    send,
    retry,
    loadOlder,
    reconnect,
  };
}

export type UseCustomerChatResult = ReturnType<typeof useCustomerChat>;