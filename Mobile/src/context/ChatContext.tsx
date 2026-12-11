import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState, type AppStateStatus } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { getApiBaseUrl } from "@/api/axiosClient";
import { getStoredAccessToken } from "@/lib/auth-token";
import { useTingSound } from "@/hooks/useTingSound";

export interface GlobalChatMessage {
  id?: number | null;
  senderId: string;
  senderName?: string;
  receiverId: string;
  content: string;
  type: "text" | "image";
  timestamp: string;
  clientMessageId?: string;
}

interface ChatContextValue {
  connected: boolean;
  unreadCount: number;
  /** Lưu ID cuộc trò chuyện đang mở (customer dùng "admin", admin dùng clientId) để không cộng unread */
  setActiveConversationId: (id: string | null) => void;
  resetUnread: () => void;
  sendRaw: (payload: object) => boolean;
  /** Đăng ký nhận tin nhắn realtime tại màn hình chi tiết */
  subscribeMessages: (listener: (msg: GlobalChatMessage) => void) => () => void;
  /** Đăng ký nhận lỗi gửi tin từ server */
  subscribeErrors: (
    listener: (err: { clientMessageId?: string; message: string }) => void
  ) => () => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

function buildSocketUrl(token: string): string {
  const apiBase = getApiBaseUrl().replace(/\/+$/, "");
  const serverBase = apiBase.replace(/\/api$/i, "");
  const wsBase = serverBase.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:");
  return `${wsBase}/ws/chat?token=${encodeURIComponent(token)}`;
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { auth } = useAuth();
  const playTing = useTingSound();

  const isLoggedIn = Boolean(auth.isAuthenticated);
  const role = auth.user?.role?.toLowerCase();
  const isAdmin = role === "admin";

  const [connected, setConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const socketRef = useRef<WebSocket | null>(null);
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);
  const manuallyClosedRef = useRef(false);

  const activeConversationIdRef = useRef<string | null>(null);
  const messageListenersRef = useRef(new Set<(msg: GlobalChatMessage) => void>());
  const errorListenersRef = useRef(
    new Set<(err: { clientMessageId?: string; message: string }) => void>()
  );

  const setActiveConversationId = useCallback((id: string | null) => {
    activeConversationIdRef.current = id;
    if (id) {
      setUnreadCount(0);
    }
  }, []);

  const resetUnread = useCallback(() => setUnreadCount(0), []);

  const subscribeMessages = useCallback(
    (listener: (msg: GlobalChatMessage) => void) => {
      messageListenersRef.current.add(listener);
      return () => {
        messageListenersRef.current.delete(listener);
      };
    },
    []
  );

  const subscribeErrors = useCallback(
    (listener: (err: { clientMessageId?: string; message: string }) => void) => {
      errorListenersRef.current.add(listener);
      return () => {
        errorListenersRef.current.delete(listener);
      };
    },
    []
  );

  const sendRaw = useCallback((payload: object): boolean => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(payload));
    return true;
  }, []);

  const connect = useCallback(async () => {
    if (!isLoggedIn || manuallyClosedRef.current) return;
    if (
      socketRef.current?.readyState === WebSocket.OPEN ||
      socketRef.current?.readyState === WebSocket.CONNECTING
    ) {
      return;
    }

    try {
      const token = await getStoredAccessToken();
      if (!token || manuallyClosedRef.current) return;

      const socket = new WebSocket(buildSocketUrl(token));
      socketRef.current = socket;

      socket.onopen = () => {
        retryCountRef.current = 0;
        setConnected(true);
        if (pingRef.current) clearInterval(pingRef.current);
        pingRef.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) socket.send("ping");
        }, 30_000);
      };

      socket.onmessage = (event) => {
        const raw = String(event.data);
        if (raw === "pong") return;

        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          return;
        }
        if (!parsed || typeof parsed !== "object") return;

        // Xử lý lỗi từ server
        if ("type" in parsed && (parsed as { type?: string }).type === "error") {
          const errObj = parsed as { clientMessageId?: string; message?: string };
          errorListenersRef.current.forEach((fn) =>
            fn({
              clientMessageId: errObj.clientMessageId,
              message: errObj.message || "Không gửi được tin nhắn.",
            })
          );
          return;
        }

        const msg = parsed as GlobalChatMessage;
        if (typeof msg.senderId !== "string" || typeof msg.content !== "string") {
          return;
        }

        // Phát cho màn hình chat chi tiết (nếu đang mở) cập nhật danh sách tin nhắn
        messageListenersRef.current.forEach((fn) => fn(msg));

        // Xác định tin nhắn đến từ đối phương để kêu ting ting & tăng unread
        const isIncoming = isAdmin
          ? msg.senderId.toLowerCase() !== "admin"
          : msg.senderId.toLowerCase() === "admin";

        if (isIncoming) {
          playTing();

          const conversationKey = isAdmin ? msg.senderId : "admin";
          if (activeConversationIdRef.current !== conversationKey) {
            setUnreadCount((c) => c + 1);
          }
        }
      };

      socket.onerror = () => {
        setConnected(false);
      };

      socket.onclose = () => {
        setConnected(false);
        if (pingRef.current) {
          clearInterval(pingRef.current);
          pingRef.current = null;
        }
        socketRef.current = null;

        if (!manuallyClosedRef.current) {
          const delay = Math.min(1000 * 2 ** retryCountRef.current, 15_000);
          retryCountRef.current += 1;
          reconnectRef.current = setTimeout(() => void connect(), delay);
        }
      };
    } catch {
      setConnected(false);
    }
  }, [isLoggedIn, isAdmin, playTing]);

  // Kết nối khi đăng nhập, ngắt khi đăng xuất
  useEffect(() => {
    if (!isLoggedIn) {
      manuallyClosedRef.current = true;
      setUnreadCount(0);
      setConnected(false);
      if (pingRef.current) clearInterval(pingRef.current);
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      socketRef.current?.close();
      socketRef.current = null;
      return;
    }

    manuallyClosedRef.current = false;
    void connect();

    return () => {
      manuallyClosedRef.current = true;
      if (pingRef.current) clearInterval(pingRef.current);
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [isLoggedIn, connect]);

  // Tự động kết nối lại ngay khi người dùng mở lại app từ chế độ chạy nền
  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      (nextState: AppStateStatus) => {
        if (nextState === "active" && isLoggedIn) {
          void connect();
        }
      }
    );
    return () => subscription.remove();
  }, [isLoggedIn, connect]);

  return (
    <ChatContext.Provider
      value={{
        connected,
        unreadCount,
        setActiveConversationId,
        resetUnread,
        sendRaw,
        subscribeMessages,
        subscribeErrors,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useGlobalChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error("useGlobalChat phải được dùng bên trong ChatProvider");
  }
  return ctx;
}