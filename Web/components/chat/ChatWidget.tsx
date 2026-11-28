"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Bot, MessageCircle, Minus, Send, User } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: number;
  role: "assistant" | "user";
  text: string;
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
  const aiChatUrl =
    process.env.NEXT_PUBLIC_AI_CHAT_URL ?? "http://localhost:8000/chat";

  useEffect(() => {
    if (!isOpen) return;

    inputRef.current?.focus();
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || isSending) return;

    setMessages((current) => [...current, { id: Date.now(), role: "user", text }]);
    setDraft("");
    setIsSending(true);

    try {
      const response = await fetch(aiChatUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: text }),
      });
      const responseBody: unknown = await response.json();
      const payload: { answer?: unknown; detail?: unknown } =
        typeof responseBody === "object" && responseBody !== null
          ? (responseBody as { answer?: unknown; detail?: unknown })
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
        { id: Date.now(), role: "assistant", text: answer },
      ]);
    } catch (error) {
      const errorText =
        error instanceof Error && error.message !== "Failed to fetch"
          ? error.message
          : "Không kết nối được với trợ lý AI. Vui lòng kiểm tra máy chủ AI rồi thử lại.";
      setMessages((current) => [
        ...current,
        { id: Date.now(), role: "assistant", text: errorText },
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
          className="fixed bottom-20 right-3 z-[1250] flex h-[430px] w-[calc(100%-24px)] max-w-[340px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl sm:bottom-6 sm:right-6"
        >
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

          <div
            className="flex-1 overflow-y-auto bg-canvas px-3 py-4"
            aria-live="polite"
            aria-label="Tin nhắn trò chuyện"
          >
            <div className="space-y-3">
              {messages.map((message) =>
                message.role === "assistant" ? (
                  <div key={message.id} className="flex items-end gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ai-soft text-ai-ink">
                      <Icon icon={Bot} size={14} />
                    </div>
                    <div className="max-w-[78%] rounded-2xl rounded-bl-md border border-line bg-surface px-3 py-2 text-xs leading-5 text-ink shadow-sm">
                      {message.text}
                    </div>
                  </div>
                ) : (
                  <div key={message.id} className="flex items-end justify-end gap-2">
                    <div className="max-w-[78%] rounded-2xl rounded-br-md bg-brand px-3 py-2 text-xs leading-5 text-ink-inverse">
                      {message.text}
                    </div>
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-2">
                      <Icon icon={User} size={14} />
                    </div>
                  </div>
                )
              )}
              <div ref={messageEndRef} />
            </div>
          </div>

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
                  "hover:bg-ai-hover"
                )}
                aria-label="Gửi tin nhắn"
              >
                <Icon icon={Send} size={17} />
              </button>
            </div>
          </form>
        </section>
      ) : (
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
