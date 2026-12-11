"use client";

import { playTingTingSound } from "@/lib/notification-sound";
import React, {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ImagePlus,
  Loader2,
  Maximize2,
  MessageSquare,
  Minus,
  Send,
  Trash2,
  UserRound,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import axiosInstance, { getApiBaseUrl } from "@/utils/axios.customize";
import { getStoredAccessToken } from "@/lib/auth-token";
import { getAccount } from "@/api/auth";

type ChatMessageType = "text" | "image";
type MessageSender = "customer" | "admin";
type ChatMode = "widget" | "page";

interface BackendChatMessage {
  id?: number;
  senderId: string;
  senderName?: string;
  receiverId: string;
  content: string;
  type?: ChatMessageType | string;
  timestamp?: string;
  clientMessageId?: string;
}

interface BackendConversation {
  clientId: string;
  clientName?: string;
  online?: boolean;
  lastMessage?: BackendChatMessage | null;
}

interface BackendErrorMessage {
  type: "error";
  clientMessageId?: string;
  message?: string;
}

interface ChatMessage {
  id: string;
  serverId?: number;
  clientMessageId?: string;
  sender: MessageSender;
  content: string;
  type: ChatMessageType;
  time: string;
  timestamp?: string;
  sending?: boolean;
  failed?: boolean;
  error?: string;
}

interface Conversation {
  customerId: string;
  customerName: string;
  online: boolean;
  unreadCount: number;
  lastMessage: ChatMessage | null;
  messages: ChatMessage[];
  hasMore: boolean;
  loadingMessages: boolean;
}

const API_LIMIT = 50;
const MAX_IMAGE_BYTES = 1024 * 1024;
const ADMIN_ALIAS = "admin";

function getBackendRoot(): string {
  // Dùng đúng base URL đang được axios.customize sử dụng.
  return getApiBaseUrl().trim().replace(/\/api\/?$/i, "").replace(/\/+$/, "");
}

function getChatApiPath(path = ""): string {
  // axiosInstance có baseURL .../api/, nên chỉ truyền phần path phía sau /api/.
  return `admin/chat${path}`;
}

async function readAccessToken(): Promise<string | null> {
  const token = await getStoredAccessToken();
  if (typeof token !== "string" || !token.trim()) return null;
  return token.replace(/^Bearer\s+/i, "").trim();
}

/** Đọc `exp` (ms) trong payload JWT; trả null nếu không đọc được. */
function getTokenExpiryMs(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const exp = (JSON.parse(atob(padded)) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

async function ensureFreshAccessToken(force: boolean): Promise<string | null> {
  let token = await readAccessToken();
  const exp = token ? getTokenExpiryMs(token) : null;
  const expiringSoon = exp != null && exp - Date.now() < 30_000;

  if (!token || expiringSoon || force) {
    await getAccount(); // lỗi đã được bắt bên trong, trả về { ok: false }
    token = await readAccessToken();
  }
  return token;
}

function buildChatSocketUrls(token: string): string[] {
  const toWs = (root: string) =>
    root
      .trim()
      .replace(/^https:/i, "wss:")
      .replace(/^http:/i, "ws:")
      .replace(/\/+$/, "");
  const stripChatPath = (root: string) => root.replace(/\/ws\/chat$/i, "");
  const query = `?token=${encodeURIComponent(token)}`;
  const urls: string[] = [];

  const explicit = process.env.NEXT_PUBLIC_WS_URL;
  if (explicit?.trim()) {
    urls.push(`${stripChatPath(toWs(explicit))}/ws/chat${query}`);
  }

  urls.push(`${toWs(getBackendRoot())}/ws/chat${query}`);

  const backend = process.env.NEXT_PUBLIC_BACKEND_URL;
  if (backend?.trim()) {
    urls.push(`${toWs(backend.replace(/\/api\/?$/i, ""))}/ws/chat${query}`);
  }

  if (
    typeof window !== "undefined" &&
    /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)
  ) {
    const scheme = window.location.protocol === "https:" ? "wss:" : "ws:";
    urls.push(`${scheme}//${window.location.hostname}:8080/ws/chat${query}`);
  }

  return Array.from(new Set(urls));
}

function getRows<T>(responseData: unknown): T[] {
  if (Array.isArray(responseData)) return responseData as T[];

  if (responseData && typeof responseData === "object") {
    const data = (responseData as { data?: unknown }).data;
    if (Array.isArray(data)) return data as T[];
  }

  return [];
}

function formatTime(value?: string): string {
  if (!value) {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(11, 16) || value;

  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
}

function isAdminMessage(message: BackendChatMessage, adminId: string): boolean {
  return (
    message.senderId?.toLowerCase() === ADMIN_ALIAS ||
    message.senderId === adminId
  );
}

function mapMessage(
  message: BackendChatMessage,
  sender: MessageSender
): ChatMessage {
  return {
    id:
      message.id != null
        ? String(message.id)
        : message.clientMessageId || `message-${Date.now()}-${Math.random()}`,
    serverId: message.id,
    clientMessageId: message.clientMessageId,
    sender,
    content: message.content,
    type: message.type === "image" ? "image" : "text",
    time: formatTime(message.timestamp),
    timestamp: message.timestamp,
  };
}

function errorText(error: unknown): string {
  const value = error as {
    message?: string;
    response?: { data?: { message?: string; error?: string } };
  };

  return (
    value?.response?.data?.message ||
    value?.response?.data?.error ||
    value?.message ||
    "Đã xảy ra lỗi. Vui lòng thử lại."
  );
}

function messagePreview(message: ChatMessage | null): string {
  if (!message) return "Chưa có tin nhắn";
  return message.type === "image" ? "Đã gửi một hình ảnh" : message.content;
}

function AdminChatShell({ mode }: { mode: ChatMode }) {
  const isPage = mode === "page";
  const pathname = usePathname();
  const isChatRoute = pathname?.replace(/\/+$/, "") === "/admin/chat";
  const { auth, isAppLoading } = useAuth();

  const isAdmin =
    Boolean(auth.isAuthenticated) &&
    auth.user?.role?.toLowerCase() === "admin";
  const adminId = auth.user?.id ? String(auth.user.id) : ADMIN_ALIAS;

  const [isOpen, setIsOpen] = useState(false);
  const isVisible = isPage || isOpen;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeCustomerId, setActiveCustomerId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [wsStatus, setWsStatus] = useState<
    "idle" | "connecting" | "connected" | "offline"
  >("idle");

  const [wsAttempt, setWsAttempt] = useState(0);

  const connectionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [conversationError, setConversationError] = useState<string | null>(
    null
  );
  const [chatError, setChatError] = useState<string | null>(null);
  const [isSendingImage, setIsSendingImage] = useState(false);
  const [deletingCustomerId, setDeletingCustomerId] = useState<string | null>(
    null
  );
  const [previewImage, setPreviewImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectCountRef = useRef(0);
  const shouldReconnectRef = useRef(false);
  const activeCustomerIdRef = useRef<string | null>(activeCustomerId);
  const messageEndRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    activeCustomerIdRef.current = activeCustomerId;
  }, [activeCustomerId]);

  const activeConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation.customerId === activeCustomerId
      ) ?? null,
    [conversations, activeCustomerId]
  );

  const totalUnread = useMemo(
    () => conversations.reduce((total, item) => total + item.unreadCount, 0),
    [conversations]
  );

  const visibleConversations = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("vi");
    if (!keyword) return conversations;

    return conversations.filter(
      (conversation) =>
        conversation.customerName.toLocaleLowerCase("vi").includes(keyword) ||
        conversation.customerId.toLowerCase().includes(keyword)
    );
  }, [conversations, search]);

  const loadConversations = useCallback(async () => {
    setIsLoadingConversations(true);
    setConversationError(null);

    try {
      const response = await axiosInstance.get<unknown>(
        getChatApiPath("/conversations?limit=100")
      );
      const rows = getRows<BackendConversation>(response.data);

      setConversations((previous) =>
        rows
          .filter((row) => Boolean(row.clientId))
          .map((row) => {
            const old = previous.find(
              (item) => item.customerId === row.clientId
            );
            const lastMessage = row.lastMessage
              ? mapMessage(
                row.lastMessage,
                isAdminMessage(row.lastMessage, adminId) ? "admin" : "customer"
              )
              : old?.lastMessage ?? null;

            return {
              customerId: row.clientId,
              customerName:
                row.clientName?.trim() || `Khách hàng #${row.clientId}`,
              online: Boolean(row.online),
              unreadCount: old?.unreadCount ?? 0,
              lastMessage,
              messages: old?.messages ?? [],
              hasMore: old?.hasMore ?? true,
              loadingMessages: false,
            };
          })
      );
    } catch (error) {
      setConversationError(errorText(error));
    } finally {
      setIsLoadingConversations(false);
    }
  }, [adminId]);

  const loadMessages = useCallback(
    async (customerId: string, beforeId?: number) => {
      setConversations((previous) =>
        previous.map((item) =>
          item.customerId === customerId
            ? { ...item, loadingMessages: true }
            : item
        )
      );

      try {
        const query = new URLSearchParams({ limit: String(API_LIMIT) });
        if (beforeId != null) query.set("beforeId", String(beforeId));

        const response = await axiosInstance.get<unknown>(
          getChatApiPath(
            `/conversations/${encodeURIComponent(customerId)}/messages?${query.toString()}`
          )
        );
        const rows = getRows<BackendChatMessage>(response.data);
        const messages = rows.map((message) =>
          mapMessage(
            message,
            isAdminMessage(message, adminId) ? "admin" : "customer"
          )
        );

        setConversations((previous) =>
          previous.map((item) => {
            if (item.customerId !== customerId) return item;

            const merged = beforeId
              ? [...messages, ...item.messages]
              : messages;
            const unique = Array.from(
              new Map(merged.map((message) => [message.id, message])).values()
            );

            return {
              ...item,
              messages: unique,
              lastMessage: unique[unique.length - 1] ?? item.lastMessage,
              hasMore: rows.length === API_LIMIT,
              loadingMessages: false,
            };
          })
        );
      } catch (error) {
        setConversations((previous) =>
          previous.map((item) =>
            item.customerId === customerId
              ? { ...item, loadingMessages: false }
              : item
          )
        );
        setChatError(errorText(error));
      }
    },
    [adminId]
  );

  useEffect(() => {
    if (!isPage || typeof window === "undefined") return;
    const clientId = new URLSearchParams(window.location.search).get("clientId");
    if (clientId) setActiveCustomerId(clientId);
  }, [isPage]);

  useEffect(() => {
    if (!isPage || !activeCustomerId) return;
    const selected = conversations.find(
      (item) => item.customerId === activeCustomerId
    );
    if (selected && !selected.messages.length && !selected.loadingMessages) {
      void loadMessages(activeCustomerId);
    }
  }, [isPage, activeCustomerId, conversations.length, loadMessages]);

  const handleSocketMessage = useCallback(
    (raw: string) => {
      let parsed: BackendChatMessage | BackendErrorMessage;

      try {
        parsed = JSON.parse(raw) as BackendChatMessage | BackendErrorMessage;
      } catch {
        return;
      }

      if ("type" in parsed && parsed.type === "error") {
        const socketError = parsed as BackendErrorMessage;

        if (socketError.clientMessageId) {
          setConversations((previous) =>
            previous.map((conversation) => ({
              ...conversation,
              messages: conversation.messages.map((message) =>
                message.clientMessageId === socketError.clientMessageId
                  ? {
                    ...message,
                    sending: false,
                    failed: true,
                    error: socketError.message || "Không gửi được tin nhắn.",
                  }
                  : message
              ),
            }))
          );
        }

        setChatError(socketError.message || "Backend từ chối tin nhắn.");
        return;
      }

      const message = parsed as BackendChatMessage;
      if (!message.senderId || !message.receiverId) return;

      const fromAdmin = isAdminMessage(message, adminId);
      const customerId = fromAdmin ? message.receiverId : message.senderId;
      if (!customerId || customerId.toLowerCase() === ADMIN_ALIAS) return;

      const incoming = mapMessage(message, fromAdmin ? "admin" : "customer");

      if (!fromAdmin) {
        playTingTingSound();
      }
      setConversations((previous) => {
        const current = previous.find(
          (item) => item.customerId === customerId
        );

        if (!current) {
          return [
            {
              customerId,
              customerName:
                message.senderName?.trim() || `Khách hàng #${customerId}`,
              online: !fromAdmin,
              unreadCount:
                !fromAdmin && activeCustomerIdRef.current !== customerId
                  ? 1
                  : 0,
              lastMessage: incoming,
              messages: [incoming],
              hasMore: true,
              loadingMessages: false,
            },
            ...previous,
          ];
        }

        let messages = current.messages;
        const optimisticIndex = message.clientMessageId
          ? messages.findIndex(
            (item) => item.clientMessageId === message.clientMessageId
          )
          : -1;

        if (optimisticIndex >= 0) {
          messages = messages.map((item, index) =>
            index === optimisticIndex
              ? { ...incoming, sending: false, failed: false }
              : item
          );
        } else if (
          incoming.serverId == null ||
          !messages.some((item) => item.serverId === incoming.serverId)
        ) {
          // Vẫn thêm vào cache khi hội thoại chưa được mở, để không mất tin mới
          // khi admin chuyển sang hội thoại đó sau này.
          messages = [...messages, incoming];
        }

        return [
          {
            ...current,
            online: fromAdmin ? current.online : true,
            unreadCount:
              !fromAdmin && activeCustomerIdRef.current !== customerId
                ? current.unreadCount + 1
                : 0,
            lastMessage: incoming,
            messages,
          },
          ...previous.filter((item) => item.customerId !== customerId),
        ];
      });
    },
    [adminId]
  );

  useEffect(() => {
    if (!isVisible || isAppLoading || !isAdmin) return;

    let cancelled = false;
    let failures = 0; // số lần thất bại liên tiếp (reset khi mở được kết nối)
    let forceRefresh = false; // lần kết nối tới phải refresh token trước

    shouldReconnectRef.current = true;
    setWsStatus("connecting");
    setWsAttempt(0);

    const clearConnectionTimeout = () => {
      if (connectionTimeoutRef.current) {
        clearTimeout(connectionTimeoutRef.current);
        connectionTimeoutRef.current = null;
      }
    };

    const scheduleReconnect = () => {
      if (cancelled || !shouldReconnectRef.current) return;

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }

      // 1s, 1s, 2s, 4s, 8s, tối đa 15s
      const delay = Math.min(1000 * 2 ** Math.max(failures - 1, 0), 15000);

      reconnectTimerRef.current = setTimeout(() => {
        reconnectTimerRef.current = null;
        void connect();
      }, delay);
    };

    const registerFailure = (message: string | null) => {
      failures += 1;
      // Handshake bị từ chối (401/403...) không có mã lỗi riêng ở trình duyệt,
      // nên 2 lần đầu thất bại luôn refresh token trước khi thử lại.
      forceRefresh = failures <= 2;
      setWsAttempt(failures);
      setWsStatus("offline");
      if (message) setChatError(message);
      scheduleReconnect();
    };

    const connect = async () => {
      if (cancelled || !shouldReconnectRef.current) return;

      clearConnectionTimeout();
      setWsStatus("connecting");

      // Luôn đọc lại token mới nhất, KHÔNG dùng lại token cũ đã bị từ chối.
      let token: string | null = null;
      try {
        token = await Promise.race([
          ensureFreshAccessToken(forceRefresh),
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(new Error("Lấy access token quá thời gian chờ.")),
              10000
            )
          ),
        ]);
      } catch (error) {
        console.error("[AdminChat] Token error:", error);
      }
      forceRefresh = false;

      if (cancelled || !shouldReconnectRef.current) return;

      if (!token) {
        registerFailure(
          "Không lấy được access token để kết nối chat. Hãy đăng nhập lại."
        );
        return;
      }

      const urls = buildChatSocketUrls(token);
      const url = urls[failures % urls.length];
      let opened = false;
      let socket: WebSocket;

      try {
        // Không log token.
        console.info(
          "[AdminChat] Connecting:",
          url.replace(/token=[^&]*/, "token=***"),
          `(lần ${failures + 1})`
        );
        socket = new WebSocket(url);
      } catch (error) {
        console.error("[AdminChat] Cannot create WebSocket:", error);
        registerFailure("Không thể khởi tạo WebSocket. Đang thử kết nối lại...");
        return;
      }

      socketRef.current = socket;

      // Handshake treo (proxy không chuyển tiếp Upgrade...) thì đóng để thử lại.
      connectionTimeoutRef.current = setTimeout(() => {
        if (!cancelled && socket.readyState === WebSocket.CONNECTING) {
          console.error("[AdminChat] WebSocket handshake timeout.");
          socket.close();
        }
      }, 8000);

      socket.onopen = () => {
        if (cancelled) {
          socket.close();
          return;
        }

        opened = true;
        failures = 0;
        forceRefresh = false;
        clearConnectionTimeout();

        setWsAttempt(0);
        setWsStatus("connected");
        setChatError(null);
        console.info("[AdminChat] WebSocket connected.");

        if (pingTimerRef.current) {
          clearInterval(pingTimerRef.current);
        }
        pingTimerRef.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send("ping");
          }
        }, 30000);
      };

      socket.onmessage = (event) => {
        if (cancelled) return;
        const data = String(event.data);
        if (data === "pong") return; // phản hồi heartbeat, không phải JSON
        handleSocketMessage(data);
      };

      socket.onerror = () => {
        // Chi tiết lỗi được xử lý trong onclose (luôn chạy ngay sau onerror).
        if (!cancelled) console.error("[AdminChat] WebSocket error.");
      };

      socket.onclose = (event) => {
        clearConnectionTimeout();

        if (pingTimerRef.current) {
          clearInterval(pingTimerRef.current);
          pingTimerRef.current = null;
        }
        if (socketRef.current === socket) {
          socketRef.current = null;
        }
        if (cancelled || !shouldReconnectRef.current) return;

        console.warn("[AdminChat] WebSocket closed:", {
          code: event.code,
          reason: event.reason,
          wasClean: event.wasClean,
          opened,
        });

        if (opened) {
          // Đang kết nối tốt rồi bị rớt (mạng, server restart, token hết hạn).
          failures = 0;
          forceRefresh = true;
          setWsAttempt(0);
          setWsStatus("offline");
          scheduleReconnect();
          return;
        }

        registerFailure(
          failures >= 1
            ? "Không mở được kết nối WebSocket /ws/chat. Kiểm tra: backend đang chạy, proxy/Nginx chuyển tiếp WebSocket (Upgrade), và origin có trong app.cors.allowed-origins."
            : null
        );
      };
    };

    void connect();

    return () => {
      cancelled = true;
      shouldReconnectRef.current = false;

      clearConnectionTimeout();

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (pingTimerRef.current) {
        clearInterval(pingTimerRef.current);
        pingTimerRef.current = null;
      }

      const socket = socketRef.current;
      socketRef.current = null;

      if (
        socket &&
        (socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING)
      ) {
        socket.close();
      }
    };
  }, [isVisible, isAppLoading, isAdmin, handleSocketMessage]);

  useEffect(() => {
    if (!isVisible || isAppLoading || !isAdmin) return;
    void loadConversations();
  }, [isVisible, isAppLoading, isAdmin, loadConversations]);

  // Đóng popup xem ảnh hoặc widget khi nhấn Escape
  useEffect(() => {
    if (!previewImage && (!isVisible || isPage)) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (previewImage) {
        setPreviewImage(null);
        return;
      }
      if (!isPage) setIsOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [previewImage, isVisible, isPage]);

  useEffect(() => {
    if (!isVisible || !activeCustomerId) return;
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [isVisible, activeCustomerId, activeConversation?.messages.length]);

  const selectConversation = (customerId: string) => {
    setActiveCustomerId(customerId);
    setChatError(null);
    setConversations((previous) =>
      previous.map((item) =>
        item.customerId === customerId ? { ...item, unreadCount: 0 } : item
      )
    );

    const selected = conversations.find(
      (item) => item.customerId === customerId
    );
    if (!selected?.messages.length) void loadMessages(customerId);

    window.setTimeout(() => messageInputRef.current?.focus(), 60);
  };

  const sendMessage = (content: string, type: ChatMessageType) => {
    if (!activeConversation || !content.trim()) return;

    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setChatError("Chat đang mất kết nối. Vui lòng chờ kết nối lại.");
      return false;
    }

    const clientMessageId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const optimistic: ChatMessage = {
      id: `local-${clientMessageId}`,
      clientMessageId,
      sender: "admin",
      content,
      type,
      time: formatTime(),
      sending: true,
    };

    setConversations((previous) =>
      previous.map((item) =>
        item.customerId === activeConversation.customerId
          ? {
            ...item,
            unreadCount: 0,
            lastMessage: optimistic,
            messages: [...item.messages, optimistic],
          }
          : item
      )
    );

    // Đúng DTO WebSocket phía admin: receiverId, content, type, clientMessageId.
    socket.send(
      JSON.stringify({
        receiverId: activeConversation.customerId,
        content,
        type,
        clientMessageId,
      })
    );

    setChatError(null);
    return true;
  };

  const submitTextMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;

    if (sendMessage(content, "text")) {
      setDraft("");
      messageInputRef.current?.focus();
    }
  };

  const chooseImage = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setChatError("Vui lòng chọn tệp hình ảnh.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setChatError("Ảnh vượt quá giới hạn 1MB của backend.");
      return;
    }

    setIsSendingImage(true);
    try {
      const dataUri = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(new Error("Không thể đọc tệp ảnh."));
        reader.onerror = () => reject(new Error("Không thể đọc tệp ảnh."));
        reader.readAsDataURL(file);
      });
      sendMessage(dataUri, "image");
    } catch (error) {
      setChatError(errorText(error));
    } finally {
      setIsSendingImage(false);
    }
  };

  const deleteConversation = async (customerId: string) => {
    const confirmed = window.confirm(
      "Bạn có chắc muốn xóa toàn bộ lịch sử trò chuyện với khách hàng này?"
    );
    if (!confirmed) return;

    setDeletingCustomerId(customerId);
    try {
      await axiosInstance.delete(
        getChatApiPath(`/conversations/${encodeURIComponent(customerId)}`)
      );
      setConversations((previous) =>
        previous.filter((item) => item.customerId !== customerId)
      );
      if (activeCustomerId === customerId) setActiveCustomerId(null);
    } catch (error) {
      setChatError(errorText(error));
    } finally {
      setDeletingCustomerId(null);
    }
  };

  const loadOlderMessages = () => {
    if (!activeConversation || activeConversation.loadingMessages) return;

    const firstServerMessage = activeConversation.messages.find(
      (message) => message.serverId != null
    );
    if (firstServerMessage?.serverId != null) {
      void loadMessages(
        activeConversation.customerId,
        firstServerMessage.serverId
      );
    }
  };

  const conversationList = (
    <div className="flex min-h-0 flex-1 flex-col bg-canvas">
      <div className="space-y-3 border-b border-line bg-surface p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
            Hội thoại ({conversations.length})
          </p>
          {totalUnread > 0 && (
            <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-semibold text-danger">
              {totalUnread} chưa đọc
            </span>
          )}
        </div>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm khách hàng..."
          className="h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand"
        />
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {isLoadingConversations && conversations.length === 0 ? (
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-ink-2">
            <Icon icon={Loader2} size={17} />
            Đang tải hội thoại...
          </div>
        ) : conversationError ? (
          <div className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs text-danger">
            <p>{conversationError}</p>
            <button
              type="button"
              onClick={() => void loadConversations()}
              className="mt-2 font-semibold underline"
            >
              Thử tải lại
            </button>
          </div>
        ) : visibleConversations.length === 0 ? (
          <div className="flex h-36 flex-col items-center justify-center gap-2 text-center text-sm text-ink-3">
            <Icon icon={MessageSquare} size={24} />
            {search ? "Không tìm thấy khách hàng phù hợp." : "Chưa có hội thoại nào."}
          </div>
        ) : (
          visibleConversations.map((conversation) => (
            <div
              key={conversation.customerId}
              className={cn(
                "flex items-center gap-2 rounded-xl border p-3 transition-colors",
                activeCustomerId === conversation.customerId
                  ? "border-brand/40 bg-brand/5"
                  : "border-line bg-surface hover:bg-surface-subtle/70"
              )}
            >
              <button
                type="button"
                onClick={() => selectConversation(conversation.customerId)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
              >
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-sm font-bold text-brand">
                  {conversation.customerName.trim().charAt(0).toUpperCase() || "K"}
                  <span
                    className={cn(
                      "absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface",
                      conversation.online ? "bg-success" : "bg-ink-3"
                    )}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-ink">
                      {conversation.customerName}
                    </span>
                    <span className="shrink-0 text-[11px] text-ink-3">
                      {conversation.lastMessage?.time || ""}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-ink-2">
                      {conversation.lastMessage?.sender === "admin" ? "Bạn: " : ""}
                      {messagePreview(conversation.lastMessage)}
                    </p>
                    {conversation.unreadCount > 0 && (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-ink-inverse">
                        {conversation.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
              <button
                type="button"
                title="Xóa hội thoại"
                aria-label={`Xóa hội thoại với ${conversation.customerName}`}
                disabled={deletingCustomerId === conversation.customerId}
                onClick={() => void deleteConversation(conversation.customerId)}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-50"
              >
                <Icon
                  icon={
                    deletingCustomerId === conversation.customerId
                      ? Loader2
                      : Trash2
                  }
                  size={15}
                />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const messageThread = activeConversation ? (
    <>
      <div
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-canvas px-3.5 py-4 sm:px-5"
        aria-live="polite"
        aria-label="Nội dung cuộc trò chuyện"
      >
        {activeConversation.hasMore && activeConversation.messages.length > 0 && (
          <button
            type="button"
            onClick={loadOlderMessages}
            disabled={activeConversation.loadingMessages}
            className="mx-auto rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-ink-2 hover:bg-surface-subtle disabled:opacity-50"
          >
            {activeConversation.loadingMessages
              ? "Đang tải..."
              : "Tải tin nhắn cũ hơn"}
          </button>
        )}

        {activeConversation.messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "flex items-end gap-2",
              message.sender === "admin" && "justify-end"
            )}
          >
            {message.sender === "customer" && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-2">
                <Icon icon={UserRound} size={15} />
              </div>
            )}
            <div
              className={cn(
                "max-w-[84%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm",
                message.sender === "customer"
                  ? "rounded-bl-sm border border-line bg-surface text-ink"
                  : "rounded-br-sm bg-brand text-ink-inverse"
              )}
            >
              {message.type === "image" ? (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewImage({
                      src: message.content,
                      alt:
                        message.sender === "customer"
                          ? "Hình ảnh từ khách hàng"
                          : "Hình ảnh bạn đã gửi",
                    })
                  }
                  aria-label="Phóng to hình ảnh trong cuộc trò chuyện"
                  className="block cursor-zoom-in overflow-hidden rounded-lg transition-opacity hover:opacity-90"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={message.content}
                    alt="Hình ảnh trong cuộc trò chuyện"
                    className="max-h-64 max-w-full rounded-lg object-contain"
                  />
                </button>
              ) : (
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
              )}
              <div
                className={cn(
                  "mt-1 flex items-center justify-end gap-2 text-[10px]",
                  message.sender === "customer"
                    ? "text-ink-3"
                    : "text-ink-inverse/70"
                )}
              >
                <span>{message.time}</span>
                {message.sending && <span>Đang gửi...</span>}
                {message.failed && (
                  <span title={message.error} className="text-red-300">
                    Gửi thất bại
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messageEndRef} />
      </div>

      <form
        onSubmit={submitTextMessage}
        className="shrink-0 border-t border-line bg-surface p-3 sm:p-4"
      >
        {chatError && (
          <div className="mb-2 flex items-start justify-between gap-2 rounded-lg bg-danger-soft px-2.5 py-2 text-xs text-danger">
            <span>{chatError}</span>
            <button
              type="button"
              onClick={() => setChatError(null)}
              aria-label="Đóng thông báo lỗi"
            >
              <Icon icon={X} size={14} />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            onChange={chooseImage}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            disabled={isSendingImage || wsStatus !== "connected"}
            aria-label="Gửi hình ảnh"
            title="Gửi hình ảnh (tối đa 1MB)"
            className="flex h-11 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 transition-colors hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon icon={isSendingImage ? Loader2 : ImagePlus} size={17} />
          </button>
          <label htmlFor="admin-chat-message" className="sr-only">
            Nhập phản hồi cho khách hàng
          </label>
          <input
            ref={messageInputRef}
            id="admin-chat-message"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Nhắn cho ${activeConversation.customerName}...`}
            autoComplete="off"
            className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand"
          />
          <button
            type="submit"
            disabled={!draft.trim() || wsStatus !== "connected"}
            aria-label="Gửi tin nhắn hỗ trợ"
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-brand text-ink-inverse transition-colors hover:bg-brand-hover disabled:pointer-events-none disabled:opacity-50"
          >
            <Icon icon={Send} size={17} />
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[10px] text-ink-3">
          Ảnh gửi dưới dạng Base64, dung lượng tối đa 1MB.
        </p>
      </form>
    </>
  ) : (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-canvas p-8 text-center text-ink-3">
      <Icon icon={MessageSquare} size={36} />
      <p className="text-sm font-medium text-ink-2">Chọn một hội thoại</p>
      <p className="max-w-sm text-xs">
        Chọn khách hàng ở danh sách bên trái để xem lịch sử và phản hồi tin nhắn.
      </p>
    </div>
  );

  if (isAppLoading || !auth.isAuthenticated || !isAdmin) return null;
  // Tránh hiển thị widget nổi lần thứ hai bên trên trang /admin/chat.
  if (!isPage && isChatRoute) return null;

  return (
    <>
      {isVisible ? (
        <section
          role={isPage ? "region" : "dialog"}
          aria-modal={isPage ? undefined : false}
          aria-labelledby="admin-support-chat-title"
          className={
            isPage
              ? "flex h-[calc(100dvh-11rem)] min-h-[420px] w-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-sm"
              : "fixed bottom-4 right-4 z-[1250] flex h-[min(620px,calc(100dvh-2rem))] w-[calc(100%-2rem)] max-w-[440px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:bottom-6 sm:right-6"
          }
        >
          <header className="on-dark flex min-h-14 shrink-0 items-center justify-between gap-3 bg-brand px-4 py-3 text-ink-inverse">
            <div className="flex min-w-0 items-center gap-2.5">
              {!isPage && activeConversation ? (
                <button
                  type="button"
                  onClick={() => setActiveCustomerId(null)}
                  aria-label="Quay lại danh sách hội thoại"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-brand-hover text-ink-inverse transition-colors hover:bg-ink-inverse/20"
                >
                  <Icon icon={ArrowLeft} size={17} />
                </button>
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-inverse/15 text-ink-inverse">
                  <Icon icon={MessageSquare} size={18} />
                </div>
              )}

              <div className="min-w-0">
                <h2
                  id="admin-support-chat-title"
                  className="truncate text-sm font-semibold text-ink-inverse"
                >
                  {activeConversation
                    ? activeConversation.customerName
                    : isPage
                      ? "Quản lý hội thoại CSKH"
                      : "Hỗ trợ khách hàng"}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-inverse/75">
                  <Icon
                    icon={wsStatus === "connected" ? Wifi : WifiOff}
                    size={12}
                  />
                  <span>
                    {wsStatus === "connected"
                      ? "Đã kết nối trực tuyến"
                      : wsStatus === "connecting"
                        ? "Đang kết nối máy chủ..."
                        : wsStatus === "offline"
                          ? `Mất kết nối - đang thử lại${wsAttempt > 0 ? ` (lần ${wsAttempt})` : ""}...`
                          : "Chưa khởi tạo kết nối"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {!isPage && (
                <Link
                  href={
                    activeConversation
                      ? `/admin/chat?clientId=${encodeURIComponent(activeConversation.customerId)}`
                      : "/admin/chat"
                  }
                  aria-label="Mở rộng trang quản lý chat"
                  title="Mở rộng trang quản lý chat"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-inverse/85 transition-colors hover:bg-brand-hover hover:text-ink-inverse"
                >
                  <Icon icon={Maximize2} size={17} />
                </Link>
              )}
              {!isPage && (
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Thu gọn hộp thoại hỗ trợ khách hàng"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-inverse/80 transition-colors hover:bg-brand-hover hover:text-ink-inverse"
                >
                  <Icon icon={Minus} size={18} />
                </button>
              )}
            </div>
          </header>

          {isPage ? (
            <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(190px,38%)_minmax(0,1fr)] overflow-hidden md:grid-cols-[320px_minmax(0,1fr)] md:grid-rows-1">
              <aside className="flex min-h-0 flex-col border-b border-line md:border-b-0 md:border-r">
                {conversationList}
              </aside>
              <main className="flex min-h-0 flex-col">{messageThread}</main>
            </div>
          ) : activeConversation ? (
            messageThread
          ) : (
            conversationList
          )}
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={
            totalUnread > 0
              ? `Mở hộp thoại hỗ trợ khách hàng (${totalUnread} tin nhắn chưa đọc)`
              : "Mở hộp thoại hỗ trợ khách hàng"
          }
          aria-haspopup="dialog"
          className="on-dark fixed bottom-5 right-5 z-[1250] flex h-14 cursor-pointer items-center gap-2.5 rounded-full bg-brand px-4 text-ink-inverse shadow-xl transition-transform duration-150 hover:scale-[1.02] hover:bg-brand-hover"
        >
          <span className="relative flex h-6 w-6 items-center justify-center">
            <Icon icon={MessageSquare} size={21} />
          </span>
          <span className="hidden text-sm font-semibold sm:inline">
            CSKH Trực tuyến
          </span>
          {totalUnread > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-ink-inverse">
              {totalUnread > 99 ? "99+" : totalUnread}
            </span>
          )}
        </button>
      )}

      {/* Popup xem ảnh phóng to ở giữa màn hình */}
      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewImage.alt}
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            aria-label="Đóng ảnh"
            className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
          >
            <Icon icon={X} size={20} />
          </button>

          <div
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[90vh] max-w-[90vw] items-center justify-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewImage.src}
              alt={previewImage.alt}
              className="max-h-[85vh] max-w-[90vw] rounded-xl bg-surface object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}

export function AdminSupportChatWidget() {
  return <AdminChatShell mode="widget" />;
}

export function AdminChatView() {
  return (
    <div className="flex w-full flex-col gap-3">
      <div>
        <h1 className="text-lg font-bold text-ink sm:text-xl">
          Hỗ trợ khách hàng
        </h1>
        <p className="mt-0.5 text-xs text-ink-2 sm:text-sm">
          Quản lý hội thoại và phản hồi tin nhắn khách hàng theo thời gian thực.
        </p>
      </div>

      <AdminChatShell mode="page" />
    </div>
  );
}

export default AdminChatView;