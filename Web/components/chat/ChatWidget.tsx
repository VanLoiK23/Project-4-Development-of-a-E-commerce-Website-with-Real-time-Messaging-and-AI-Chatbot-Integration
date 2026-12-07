"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Bot,
  ExternalLink,
  MessageCircle,
  Minus,
  Send,
  User,
} from "lucide-react";

import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: number;
  role: "assistant" | "user";
  text: string;
}

function getSafeExternalUrl(href?: string): string | undefined {
  if (!href) return undefined;

  try {
    const url = new URL(href);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : undefined;
  } catch (error) {
    if (error instanceof TypeError) return undefined;
    throw error;
  }
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 1,
    role: "assistant",
    text: "Xin chào! Tôi có thể giúp bạn tìm điện thoại phù hợp.",
  },
  {
    id: 2,
    role: "assistant",
    text: "Bạn muốn tìm máy theo ngân sách, thương hiệu hay nhu cầu sử dụng?",
  },
];

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);

  const messageEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input và xử lý phím Escape
  useEffect(() => {
    if (!isOpen) return;

    inputRef.current?.focus();
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  // Tự động cuộn xuống tin nhắn mới
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isSending]);

  // Gửi tin nhắn đến Backend RAG
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = draft.trim();

    if (!text || isSending) return;

    const userMessage: ChatMessage = {
      id: Date.now(),
      role: "user",
      text,
    };

    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setIsSending(true);

    try {
      const response = await fetch("/api/chatbot/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: text,
        }),
      });

      let responseBody: unknown = null;

      try {
        responseBody = await response.json();
      } catch (error) {
        if (response.ok || !(error instanceof SyntaxError)) {
          throw error;
        }
      }

      const payload: {
        answer?: unknown;
        detail?: unknown;
      } =
        typeof responseBody === "object" && responseBody !== null
          ? (responseBody as {
              answer?: unknown;
              detail?: unknown;
            })
          : {};

      if (!response.ok) {
        const detail =
          typeof payload.detail === "string"
            ? payload.detail
            : `Máy chủ AI trả về lỗi ${response.status}.`;

        throw new Error(detail);
      }

      const answer = payload.answer;

      if (typeof answer !== "string" || !answer.trim()) {
        throw new Error("Máy chủ AI trả về câu trả lời không hợp lệ.");
      }

      setMessages((current) => [
        ...current,
        {
          id: Date.now(),
          role: "assistant",
          text: answer,
        },
      ]);
    } catch (error) {
      const errorText =
        error instanceof Error && error.message !== "Failed to fetch"
          ? error.message
          : "Không kết nối được với trợ lý AI. Vui lòng kiểm tra máy chủ AI rồi thử lại.";

      setMessages((current) => [
        ...current,
        {
          id: Date.now(),
          role: "assistant",
          text: errorText,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <>
      {isOpen ? (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="chat-widget-title"
          className="fixed bottom-20 right-3 z-[1250] flex h-[min(430px,calc(100dvh-6rem))] w-[calc(100%-24px)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl sm:bottom-6 sm:right-6"
        >
          {/* Header */}
          <header className="flex min-h-16 shrink-0 items-center gap-3 bg-brand px-4 text-ink-inverse on-dark">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-brand">
              <Icon icon={Bot} size={18} />
            </div>

            <div className="min-w-0 flex-1">
              <h2
                id="chat-widget-title"
                className="truncate text-sm font-semibold"
              >
                Trợ lý AI
              </h2>

              <p className="mt-0.5 text-[11px] text-white/75">
                Tư vấn điện thoại trực tuyến
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-md text-white/85 hover:bg-brand-hover"
              aria-label="Thu nhỏ trợ lý AI"
            >
              <Icon icon={Minus} size={19} />
            </button>
          </header>

          {/* Chat messages */}
          <div
            className="flex-1 overflow-y-auto bg-canvas px-3 py-4"
            aria-live="polite"
            aria-label="Tin nhắn trò chuyện"
          >
            <div className="space-y-4">
              {messages.map((message) =>
                message.role === "assistant" ? (
                  <div key={message.id} className="flex items-end gap-2">
                    {/* AI Avatar */}
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ai-soft text-ai-ink">
                      <Icon icon={Bot} size={14} />
                    </div>

                    {/* AI Message - Markdown */}
                    <div className="min-w-0 max-w-[85%] rounded-xl border border-ink bg-surface px-3 py-3 text-xs leading-6 text-ink shadow-sm">
                      <div
                        className={cn(
                          "max-w-full break-words [overflow-wrap:anywhere]",
                          "[&_h1]:mb-2 [&_h1]:text-base [&_h1]:font-bold",
                          "[&_h2]:mb-2 [&_h2]:text-sm [&_h2]:font-bold",
                          "[&_h3]:mb-1 [&_h3]:text-sm [&_h3]:font-semibold",
                          "[&_p]:mb-2 [&_p:last-child]:mb-0",
                          "[&_strong]:font-bold",
                          "[&_em]:italic",
                          "[&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5",
                          "[&_ol]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5",
                          "[&_li]:mb-1",
                          "[&_a]:no-underline",
                          "[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_blockquote]:text-ink-2",
                          "[&_hr]:my-3 [&_hr]:border-line",
                          "[&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-canvas [&_pre]:p-3",
                          "[&_code]:rounded [&_code]:bg-canvas [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11px]",
                          "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
                          "[&_table]:my-2 [&_table]:w-full [&_table]:min-w-max [&_table]:border-collapse",
                          "[&_th]:border [&_th]:border-line [&_th]:bg-canvas [&_th]:p-2 [&_th]:text-left [&_th]:font-semibold",
                          "[&_td]:border [&_td]:border-line [&_td]:p-2",
                        )}
                      >
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            a: ({ children, href }) => {
                              const safeHref = getSafeExternalUrl(href);
                              if (!safeHref) return <>{children}</>;

                              const label =
                                typeof children === "string"
                                  ? children.trim()
                                  : "";
                              const isProductLink = label === "Xem chi tiết";
                              const displayLabel =
                                label === safeHref || /^https?:\/\//i.test(label)
                                  ? "Mở liên kết"
                                  : children;

                              return (
                                <a
                                  href={safeHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={cn(
                                    "inline-flex max-w-full items-center gap-1 rounded-md border border-line bg-surface-subtle px-2.5 py-1.5 font-medium text-ink transition-colors hover:bg-ai-soft",
                                    "[&_svg]:shrink-0",
                                  )}
                                >
                                  <ExternalLink size={13} aria-hidden="true" />
                                  {isProductLink
                                    ? "Xem chi tiết"
                                    : displayLabel}
                                </a>
                              );
                            },
                            table: ({ children }) => (
                              <div className="my-2 max-w-full overflow-x-auto">
                                <table className="w-full border-collapse">
                                  {children}
                                </table>
                              </div>
                            ),
                          }}
                        >
                          {message.text}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    key={message.id}
                    className="flex items-end justify-end gap-2"
                  >
                    {/* User Message */}
                    <div className="max-w-[85%] break-words rounded-2xl rounded-br-md bg-brand px-3 py-2 text-xs leading-5 text-ink-inverse whitespace-pre-wrap">
                      {message.text}
                    </div>

                    {/* User Avatar */}
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-2">
                      <Icon icon={User} size={14} />
                    </div>
                  </div>
                ),
              )}

              {/* Loading indicator */}
              {isSending && (
                <div className="flex items-end gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ai-soft text-ai-ink">
                    <Icon icon={Bot} size={14} />
                  </div>

                  <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-line bg-surface px-3 py-2 text-xs text-ink-2 shadow-sm">
                    <span
                      className="flex items-center gap-1"
                      role="status"
                      aria-label="AI đang suy nghĩ"
                    >
                      {[0, 1, 2].map((dot) => (
                        <span
                          key={dot}
                          className="h-1.5 w-1.5 animate-bounce rounded-full bg-ai-ink motion-reduce:animate-none"
                          style={{ animationDelay: `${dot * 150}ms` }}
                        />
                      ))}
                    </span>
                    <span>AI đang suy nghĩ...</span>
                  </div>
                </div>
              )}

              <div ref={messageEndRef} />
            </div>
          </div>

          {/* Input form */}
          <form
            onSubmit={handleSubmit}
            className="shrink-0 border-t border-line bg-surface p-3"
          >
            <label htmlFor="chat-message" className="sr-only">
              Nhập tin nhắn
            </label>

            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                id="chat-message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Nhập tin nhắn..."
                autoComplete="off"
                disabled={isSending}
                className="h-11 min-w-0 flex-1 rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3"
              />

              <button
                type="submit"
                disabled={!draft.trim() || isSending}
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ai text-ink shadow-sm transition-colors",
                  "disabled:pointer-events-none disabled:opacity-50",
                  "hover:bg-ai-hover",
                )}
                aria-label="Gửi tin nhắn"
              >
                <Icon icon={Send} size={17} />
              </button>
            </div>
          </form>
        </section>
      ) : (
        /* Floating chat button */
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 right-4 z-[1250] flex h-14 w-14 items-center justify-center rounded-full bg-brand text-ink-inverse shadow-xl sm:bottom-6 sm:right-6"
          aria-label="Mở trợ lý AI"
          aria-haspopup="dialog"
        >
          <Icon icon={MessageCircle} size={24} />

          <span
            className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-surface bg-ai"
            aria-hidden="true"
          />
        </button>
      )}
    </>
  );
}
