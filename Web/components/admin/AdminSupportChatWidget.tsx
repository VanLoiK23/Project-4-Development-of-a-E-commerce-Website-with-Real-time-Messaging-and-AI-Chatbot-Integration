"use client";

import React, { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Headset,
  MessageSquare,
  Minus,
  Send,
  UserRound,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import axiosInstance from "@/utils/axios.customize";

interface BackendChatMessage {
  id?: number;
  senderId: string;
  senderName?: string;
  receiverId: string;
  content: string;
  type?: string;
  timestamp?: string;
}

interface SupportConversation {
  customerId: string;
  customerName: string;
  customerEmail?: string;
  unreadCount: number;
  online: boolean;
  lastTime: string;
  messages: {
    id: string;
    sender: "customer" | "admin";
    text: string;
    time: string;
  }[];
}

const INITIAL_CONVERSATIONS: SupportConversation[] = [
  {
    customerId: "101",
    customerName: "Nguyễn Minh Anh",
    customerEmail: "minhanh.nguyen@gmail.com",
    unreadCount: 2,
    online: true,
    lastTime: "10:24",
    messages: [
      {
        id: "m-1",
        sender: "customer",
        text: "Chào shop, mình muốn hỏi iPhone 16 Pro Max 256GB bản Titan Sa Mạc còn hàng tại kho Hà Nội không ạ?",
        time: "10:22",
      },
      {
        id: "m-2",
        sender: "customer",
        text: "Và đơn hàng có hỗ trợ giao hỏa tốc trong ngày không shop?",
        time: "10:24",
      },
    ],
  },
  {
    customerId: "102",
    customerName: "Trần Quốc Bảo",
    customerEmail: "quocbao.tran@gmail.com",
    unreadCount: 1,
    online: false,
    lastTime: "09:48",
    messages: [
      {
        id: "m-3",
        sender: "admin",
        text: "Xin chào anh Bảo, đơn hàng #ORD-2026041 của anh đã được bàn giao cho đơn vị vận chuyển.",
        time: "09:40",
      },
      {
        id: "m-4",
        sender: "customer",
        text: "Cảm ơn admin, mình nhận được mã vận đơn rồi nhé!",
        time: "09:48",
      },
    ],
  },
];

function buildWebSocketUrl(userId: string | number): string | null {
  if (typeof window === "undefined") return null;
  const rawBase = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";
  const cleaned = rawBase.trim().replace(/\/api\/?$/, "").replace(/\/+$/, "");
  const wsBase = cleaned.replace(/^http:/i, "ws:").replace(/^https:/i, "wss:");
  return `${wsBase}/chat?userId=${encodeURIComponent(String(userId))}`;
}

function formatCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function AdminSupportChatWidget() {
  const { auth } = useAuth();
  const adminId = auth.user?.id ? String(auth.user.id) : "admin";
  const adminName = auth.user?.fullName || "Quản trị viên";

  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState<SupportConversation[]>(
    INITIAL_CONVERSATIONS
  );
  const [activeCustomerId, setActiveCustomerId] = useState<string | null>(
    INITIAL_CONVERSATIONS[0].customerId
  );
  const [draft, setDraft] = useState("");
  const [wsStatus, setWsStatus] = useState<"idle" | "connected" | "offline">("idle");

  const wsRef = useRef<WebSocket | null>(null);
  const activeCustomerIdRef = useRef<string | null>(activeCustomerId);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeCustomerIdRef.current = activeCustomerId;
  }, [activeCustomerId]);

  const totalUnread = useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.unreadCount, 0),
    [conversations]
  );

  const activeConversation = useMemo(
    () =>
      conversations.find((conv) => conv.customerId === activeCustomerId) ?? null,
    [conversations, activeCustomerId]
  );

  // Sync chat history from backend if endpoint is available, and prepare WebSocket channel
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const baseRoot = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080")
      .trim()
      .replace(/\/api\/?$/, "")
      .replace(/\/+$/, "");

    async function loadHistory() {
      try {
        const res = await axiosInstance.get<BackendChatMessage[]>(
          `${baseRoot}/quan-tri/chat`
        );
        if (cancelled || !Array.isArray(res.data) || res.data.length === 0) {
          return;
        }

        const grouped = new Map<string, SupportConversation>();
        for (const msg of res.data) {
          const isAdminSender =
            msg.senderId === adminId ||
            msg.senderId.toLowerCase() === "admin";
          const peerId = isAdminSender ? msg.receiverId : msg.senderId;
          if (!peerId) continue;

          const existing = grouped.get(peerId) ?? {
            customerId: peerId,
            customerName: !isAdminSender && msg.senderName ? msg.senderName : `Khách hàng #${peerId}`,
            unreadCount: 0,
            online: true,
            lastTime: msg.timestamp ? msg.timestamp.slice(11, 16) : formatCurrentTime(),
            messages: [],
          };

          const timeLabel = msg.timestamp
            ? msg.timestamp.slice(11, 16)
            : formatCurrentTime();
          existing.lastTime = timeLabel;
          existing.messages.push({
            id: String(msg.id ?? `${peerId}-${existing.messages.length}`),
            sender: isAdminSender ? "admin" : "customer",
            text: msg.content,
            time: timeLabel,
          });
          grouped.set(peerId, existing);
        }

        const parsed = Array.from(grouped.values());
        if (parsed.length > 0) {
          setConversations(parsed);
          setActiveCustomerId(parsed[0].customerId);
        }
      } catch {
        // Backend chat REST endpoint may require legacy session or not be running locally; keep UI ready.
      }
    }

    void loadHistory();

    const wsUrl = buildWebSocketUrl(adminId);
    if (wsUrl) {
      try {
        const socket = new WebSocket(wsUrl);
        wsRef.current = socket;

        socket.onopen = () => {
          if (!cancelled) setWsStatus("connected");
        };

        socket.onmessage = (event) => {
          try {
            const incoming = JSON.parse(event.data) as BackendChatMessage;
            const peerId = incoming.senderId;
            if (!peerId) return;

            const timeLabel = incoming.timestamp
              ? incoming.timestamp.slice(11, 16)
              : formatCurrentTime();

            setConversations((prev) => {
              const found = prev.find((c) => c.customerId === peerId);
              const nextMsg = {
                id: String(incoming.id ?? Date.now()),
                sender: "customer" as const,
                text: incoming.content,
                time: timeLabel,
              };

              if (found) {
                return prev.map((c) =>
                  c.customerId === peerId
                    ? {
                        ...c,
                        online: true,
                        lastTime: timeLabel,
                        unreadCount:
                          activeCustomerIdRef.current === peerId ? 0 : c.unreadCount + 1,
                        messages: [...c.messages, nextMsg],
                      }
                    : c
                );
              }

              return [
                {
                  customerId: peerId,
                  customerName: incoming.senderName || `Khách hàng #${peerId}`,
                  unreadCount: 1,
                  online: true,
                  lastTime: timeLabel,
                  messages: [nextMsg],
                },
                ...prev,
              ];
            });
          } catch {
            // Ignore malformed socket frames
          }
        };

        socket.onerror = () => {
          if (!cancelled) setWsStatus("offline");
        };

        socket.onclose = () => {
          if (!cancelled) setWsStatus("offline");
        };
      } catch {
        queueMicrotask(() => {
          if (!cancelled) setWsStatus("offline");
        });
      }
    }

    return () => {
      cancelled = true;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [isOpen, adminId]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [isOpen, activeConversation?.messages.length]);

  const handleSelectConversation = (customerId: string) => {
    setActiveCustomerId(customerId);
    setConversations((prev) =>
      prev.map((conv) =>
        conv.customerId === customerId ? { ...conv, unreadCount: 0 } : conv
      )
    );
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !activeConversation) return;

    const timeLabel = formatCurrentTime();
    const newMsg = {
      id: `local-${Date.now()}`,
      sender: "admin" as const,
      text: content,
      time: timeLabel,
    };

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const payload: BackendChatMessage = {
        senderId: adminId,
        senderName: adminName,
        receiverId: activeConversation.customerId,
        content,
        type: "text",
      };
      wsRef.current.send(JSON.stringify(payload));
    }

    setConversations((prev) =>
      prev.map((conv) =>
        conv.customerId === activeConversation.customerId
          ? {
              ...conv,
              unreadCount: 0,
              lastTime: timeLabel,
              messages: [...conv.messages, newMsg],
            }
          : conv
      )
    );
    setDraft("");
    inputRef.current?.focus();
  };

  return (
    <>
      {isOpen ? (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="admin-support-chat-title"
          className="fixed bottom-4 right-4 z-[1250] flex h-[min(520px,calc(100dvh-2rem))] w-[calc(100%-2rem)] max-w-[420px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl sm:bottom-6 sm:right-6"
        >
          {/* Header */}
          <header className="on-dark flex min-h-14 shrink-0 items-center justify-between gap-3 bg-brand px-4 py-3 text-ink-inverse">
            <div className="flex min-w-0 items-center gap-2.5">
              {activeConversation ? (
                <button
                  type="button"
                  onClick={() => setActiveCustomerId(null)}
                  aria-label="Quay lại danh sách hội thoại"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-hover text-ink-inverse transition-colors hover:bg-ink-inverse/20 cursor-pointer"
                >
                  <Icon icon={ArrowLeft} size={17} />
                </button>
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-inverse/15 text-ink-inverse">
                  <Icon icon={Headset} size={18} />
                </div>
              )}

              <div className="min-w-0">
                <h2
                  id="admin-support-chat-title"
                  className="truncate text-sm font-semibold text-ink-inverse"
                >
                  {activeConversation
                    ? activeConversation.customerName
                    : "Hỗ trợ khách hàng"}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-inverse/75">
                  <Icon
                    icon={wsStatus === "connected" ? Wifi : WifiOff}
                    size={12}
                  />
                  <span>
                    {wsStatus === "connected"
                      ? "WebSocket đã kết nối"
                      : "Sẵn sàng kết nối WebSocket /chat"}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Thu gọn hộp thoại hỗ trợ khách hàng"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink-inverse/80 transition-colors hover:bg-brand-hover hover:text-ink-inverse cursor-pointer"
            >
              <Icon icon={Minus} size={18} />
            </button>
          </header>

          {/* Body: Conversation list OR Active thread */}
          {!activeConversation ? (
            <div className="flex-1 overflow-y-auto bg-canvas p-3 space-y-2">
              <div className="flex items-center justify-between px-1 pb-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
                  Hội thoại gần đây ({conversations.length})
                </p>
                {totalUnread > 0 && (
                  <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-semibold text-danger">
                    {totalUnread} chưa đọc
                  </span>
                )}
              </div>

              {conversations.map((conv) => {
                const lastMessage = conv.messages[conv.messages.length - 1];
                return (
                  <button
                    key={conv.customerId}
                    type="button"
                    onClick={() => handleSelectConversation(conv.customerId)}
                    className="flex w-full items-start gap-3 rounded-xl border border-line bg-surface p-3 text-left transition-colors hover:bg-surface-subtle/70 cursor-pointer"
                  >
                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-2">
                      <Icon icon={UserRound} size={18} />
                      <span
                        className={cn(
                          "absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface",
                          conv.online ? "bg-success" : "bg-ink-3"
                        )}
                        aria-hidden="true"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink">
                          {conv.customerName}
                        </span>
                        <span className="shrink-0 text-[11px] text-ink-3">
                          {conv.lastTime}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-ink-2">
                          {lastMessage
                            ? `${lastMessage.sender === "admin" ? "Bạn: " : ""}${lastMessage.text}`
                            : "Chưa có tin nhắn"}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-ink-inverse">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div
                className="flex-1 space-y-3 overflow-y-auto bg-canvas px-3.5 py-4"
                aria-live="polite"
                aria-label="Nội dung cuộc trò chuyện"
              >
                {activeConversation.messages.map((msg) =>
                  msg.sender === "customer" ? (
                    <div key={msg.id} className="flex items-end gap-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-2">
                        <Icon icon={UserRound} size={14} />
                      </div>
                      <div className="max-w-[82%] rounded-2xl rounded-bl-sm border border-line bg-surface px-3 py-2 text-xs leading-relaxed text-ink shadow-sm">
                        <p className="break-words">{msg.text}</p>
                        <p className="mt-1 text-[10px] text-ink-3">{msg.time}</p>
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="flex items-end justify-end gap-2">
                      <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-xs leading-relaxed text-ink-inverse shadow-sm">
                        <p className="break-words">{msg.text}</p>
                        <p className="mt-1 text-right text-[10px] text-ink-inverse/70">
                          {msg.time}
                        </p>
                      </div>
                    </div>
                  )
                )}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={handleSendMessage}
                className="shrink-0 border-t border-line bg-surface p-3"
              >
                <label htmlFor="admin-chat-input" className="sr-only">
                  Nhập phản hồi cho khách hàng
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    id="admin-chat-input"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Nhắn cho ${activeConversation.customerName}...`}
                    autoComplete="off"
                    className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    aria-label="Gửi tin nhắn hỗ trợ"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand text-ink-inverse transition-colors hover:bg-brand-hover disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                  >
                    <Icon icon={Send} size={17} />
                  </button>
                </div>
              </form>
            </>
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
          className="on-dark fixed bottom-5 right-5 z-[1250] flex h-14 items-center gap-2.5 rounded-full bg-brand px-4 text-ink-inverse shadow-xl transition-transform duration-150 hover:scale-[1.02] hover:bg-brand-hover cursor-pointer"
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
    </>
  );
}
