"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bot,
  MessageCircle,
  Minus,
  UserRound,
  Wifi,
  WifiOff,
} from "lucide-react";

import { AiChatPanel } from "@/components/chat/AiChatPanel";
import { SupportChatPanel } from "@/components/chat/SupportChatPanel";
import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/context/AuthContext";
import { useCustomerChat } from "@/hooks/useCustomerChat";
import { cn } from "@/lib/utils";

type ChatMode = "admin" | "ai";

export function ChatWidget() {
  const { auth, isAppLoading } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  // null = màn hình chọn chế độ chat
  const [mode, setMode] = useState<ChatMode | null>(null);

  const isLoggedIn = auth.isAuthenticated;
  const isCustomer = isLoggedIn && auth.user?.role?.toLowerCase() === "customer";
  const userId = auth.user?.id != null ? String(auth.user.id) : null;
  const supportViewing = isOpen && mode === "admin";

  // Tự động kết nối ngầm ngay khi khách hàng đăng nhập (không cần chờ mở widget)
  const chat = useCustomerChat({
    enabled: isCustomer && !isAppLoading,
    userId,
    viewing: supportViewing,
  });

  // Đăng xuất: quay về màn hình chọn chế độ.
  useEffect(() => {
    if (isAppLoading || isLoggedIn) return;
    setMode((current) => (current === "admin" ? null : current));
  }, [isAppLoading, isLoggedIn]);

  // Phím Escape thu nhỏ widget
  useEffect(() => {
    if (!isOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  const supportSubtitle = !isLoggedIn
    ? "Đăng nhập để trò chuyện"
    : !isCustomer
      ? "Dành cho tài khoản khách hàng"
      : chat.status === "connected"
        ? "Đang trực tuyến"
        : chat.status === "connecting"
          ? "Đang kết nối..."
          : chat.status === "offline"
            ? `Mất kết nối - đang thử lại${
                chat.attempt > 0 ? ` (lần ${chat.attempt})` : ""
              }...`
            : "Sẵn sàng kết nối";

  const title =
    mode === "ai"
      ? "Trợ lý AI"
      : mode === "admin"
        ? "Quản trị viên"
        : "Hỗ trợ khách hàng";

  const subtitle =
    mode === "ai"
      ? "Tư vấn điện thoại trực tuyến"
      : mode === "admin"
        ? supportSubtitle
        : "Chọn cách bạn muốn được hỗ trợ";

  const unreadLabel = chat.unread > 99 ? "99+" : String(chat.unread);

  return (
    <>
      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby="chat-widget-title"
        aria-hidden={!isOpen}
        className={cn(
          "fixed bottom-20 right-3 z-[1250] h-[min(480px,calc(100dvh-6rem))] w-[calc(100%-24px)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl sm:bottom-6 sm:right-6",
          isOpen ? "flex" : "hidden"
        )}
      >
        {/* Header */}
        <header className="flex min-h-16 shrink-0 items-center gap-3 bg-brand px-4 text-ink-inverse on-dark">
          {mode !== null ? (
            <button
              type="button"
              onClick={() => setMode(null)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white/85 hover:bg-brand-hover"
              aria-label="Quay lại chọn chế độ chat"
            >
              <Icon icon={ArrowLeft} size={18} />
            </button>
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-brand">
              <Icon icon={MessageCircle} size={18} />
            </div>
          )}

          {mode !== null && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-brand">
              <Icon icon={mode === "ai" ? Bot : UserRound} size={18} />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h2
              id="chat-widget-title"
              className="truncate text-sm font-semibold"
            >
              {title}
            </h2>

            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/75">
              {mode === "admin" && isCustomer && (
                <Icon
                  icon={chat.status === "connected" ? Wifi : WifiOff}
                  size={12}
                />
              )}
              <span className="truncate">{subtitle}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="flex h-11 w-11 items-center justify-center rounded-md text-white/85 hover:bg-brand-hover"
            aria-label="Thu nhỏ hộp thoại hỗ trợ"
          >
            <Icon icon={Minus} size={19} />
          </button>
        </header>

        {/* Màn hình chọn chế độ chat */}
        {mode === null && (
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-canvas p-4">
            <p className="text-xs text-ink-2">
              Bạn muốn được hỗ trợ theo cách nào?
            </p>

            <button
              type="button"
              onClick={() => setMode("admin")}
              className="relative flex items-start gap-3 rounded-xl border border-line bg-surface p-3 text-left shadow-sm transition-colors hover:bg-surface-subtle"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-ink-inverse">
                <Icon icon={UserRound} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">
                  Chat với Quản trị viên
                </span>
                <span className="mt-0.5 block text-xs text-ink-2">
                  Nhân viên hỗ trợ trực tiếp về đơn hàng, bảo hành, thanh toán.
                </span>
              </span>
              {chat.unread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-ink-inverse">
                  {unreadLabel}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMode("ai")}
              className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3 text-left shadow-sm transition-colors hover:bg-surface-subtle"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ai-soft text-ai-ink">
                <Icon icon={Bot} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">
                  Trợ lý AI
                </span>
                <span className="mt-0.5 block text-xs text-ink-2">
                  Tư vấn chọn điện thoại theo ngân sách, thương hiệu, nhu cầu.
                  Trả lời ngay lập tức.
                </span>
              </span>
            </button>
          </div>
        )}

        {/* Luôn mount 2 panel để giữ nội dung khi chuyển chế độ */}
        <AiChatPanel active={isOpen && mode === "ai"} />
        <SupportChatPanel
          active={isOpen && mode === "admin"}
          isAppLoading={isAppLoading}
          isLoggedIn={isLoggedIn}
          isCustomer={isCustomer}
          chat={chat}
        />
      </section>

      {/* Floating chat button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 right-4 z-[1250] flex h-14 w-14 items-center justify-center rounded-full bg-brand text-ink-inverse shadow-xl sm:bottom-6 sm:right-6"
          aria-label={
            chat.unread > 0
              ? `Mở hỗ trợ khách hàng (${chat.unread} tin nhắn mới)`
              : "Mở hỗ trợ khách hàng"
          }
          aria-haspopup="dialog"
        >
          <Icon icon={MessageCircle} size={24} />

          {chat.unread > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-ink-inverse">
              {unreadLabel}
            </span>
          ) : (
            <span
              className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-surface bg-ai"
              aria-hidden="true"
            />
          )}
        </button>
      )}
    </>
  );
}