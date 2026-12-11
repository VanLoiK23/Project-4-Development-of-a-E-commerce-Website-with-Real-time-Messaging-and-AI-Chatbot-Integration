"use client";

import Link from "next/link";
import {
    ChangeEvent,
    FormEvent,
    useEffect,
    useRef,
    useState,
} from "react";
import {
    ImagePlus,
    Loader2,
    MessageSquare,
    RotateCw,
    Send,
    UserRound,
    X,
} from "lucide-react";

import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import {
    CHAT_MAX_TEXT_LENGTH,
    type UseCustomerChatResult,
} from "@/hooks/useCustomerChat";
import type { CustomerChatMessage } from "@/types/customer-chat";

const MAX_IMAGE_BYTES = 1024 * 1024;

function formatTime(message: CustomerChatMessage): string {
    const date = message.timestamp
        ? new Date(message.timestamp)
        : new Date(message.localTime);
    const valid = Number.isNaN(date.getTime()) ? new Date(message.localTime) : date;
    return `${String(valid.getHours()).padStart(2, "0")}:${String(
        valid.getMinutes()
    ).padStart(2, "0")}`;
}

interface SupportChatPanelProps {
    active: boolean;
    isAppLoading: boolean;
    isLoggedIn: boolean;
    isCustomer: boolean;
    chat: UseCustomerChatResult;
}

export function SupportChatPanel({
    active,
    isAppLoading,
    isLoggedIn,
    isCustomer,
    chat,
}: SupportChatPanelProps) {
    const {
        messages,
        status,
        notice,
        clearNotice,
        hasMore,
        loadingHistory,
        historyLoaded,
        send,
        retry,
        loadOlder,
        reconnect,
    } = chat;

    const [draft, setDraft] = useState("");
    const [localError, setLocalError] = useState<string | null>(null);
    const [previewImage, setPreviewImage] = useState<{
        src: string;
        alt: string;
    } | null>(null);

    const messageEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const lastKeyRef = useRef<string | null>(null);

    const initializedRef = useRef(false);
    const connected = status === "connected";
    const error = localError ?? notice;

    // Cuộn xuống cuối khi có tin mới ở cuối (không cuộn khi tải thêm tin cũ ở đầu).
    useEffect(() => {
        const lastMessage = messages.length ? messages[messages.length - 1] : null;
        const lastKey = lastMessage ? lastMessage.key : null;

        if (lastKey !== lastKeyRef.current) {
            lastKeyRef.current = lastKey;
            messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
        }

        if (historyLoaded) {
            initializedRef.current = true;
        }
    }, [messages, historyLoaded]);

    useEffect(() => {
        if (!active) return;
        inputRef.current?.focus();
        messageEndRef.current?.scrollIntoView({ block: "end" });
    }, [active, isCustomer]);

    // Đóng popup xem ảnh khi nhấn phím Escape
    useEffect(() => {
        if (!previewImage) return;
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setPreviewImage(null);
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [previewImage]);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const text = draft.trim();
        if (!text) return;

        setLocalError(null);
        if (send(text, "text")) {
            setDraft("");
            inputRef.current?.focus();
        }
    }

    async function handleChooseImage(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        if (!/^image\/(png|jpeg|gif|webp)$/i.test(file.type)) {
            setLocalError("Chỉ hỗ trợ ảnh PNG, JPEG, GIF hoặc WEBP.");
            return;
        }
        if (file.size > MAX_IMAGE_BYTES) {
            setLocalError("Ảnh vượt quá giới hạn 1MB.");
            return;
        }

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
            setLocalError(null);
            send(dataUri, "image");
        } catch (readError) {
            setLocalError(
                readError instanceof Error ? readError.message : "Không thể đọc tệp ảnh."
            );
        }
    }

    let body: React.ReactNode;

    if (isAppLoading) {
        body = (
            <div className="flex flex-1 items-center justify-center bg-canvas text-ink-3">
                <Icon icon={Loader2} size={22} className="animate-spin" />
            </div>
        );
    } else if (!isLoggedIn) {
        body = (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-canvas p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ai-soft text-ai-ink">
                    <Icon icon={UserRound} size={22} />
                </div>
                <p className="text-sm font-semibold text-ink">
                    Đăng nhập để chat với quản trị viên
                </p>
                <p className="max-w-[260px] text-xs text-ink-2">
                    Chúng tôi lưu lại cuộc trò chuyện để bạn xem lại và được hỗ trợ tốt
                    hơn.
                </p>
                <Link
                    href="/login"
                    className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-ink-inverse hover:bg-brand-hover"
                >
                    Đăng nhập
                </Link>
            </div>
        );
    } else if (!isCustomer) {
        body = (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-canvas p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ai-soft text-ai-ink">
                    <Icon icon={MessageSquare} size={22} />
                </div>
                <p className="text-sm font-semibold text-ink">
                    Tính năng dành cho tài khoản khách hàng
                </p>
                <p className="max-w-[260px] text-xs text-ink-2">
                    Tài khoản quản trị vui lòng trả lời khách tại trang quản lý hội thoại.
                </p>
                <Link
                    href="/admin/chat"
                    className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-ink-inverse hover:bg-brand-hover"
                >
                    Mở trang CSKH
                </Link>
            </div>
        );
    } else {
        body = (
            <>
                {/* Danh sách tin nhắn */}
                <div
                    className="flex-1 overflow-y-auto bg-canvas px-3 py-4"
                    aria-live="polite"
                    aria-label="Tin nhắn với quản trị viên"
                >
                    <div className="space-y-3">
                        {hasMore && (
                            <div className="flex justify-center">
                                <button
                                    type="button"
                                    onClick={() => void loadOlder()}
                                    disabled={loadingHistory}
                                    className="rounded-full border border-line bg-surface px-3 py-1 text-[11px] font-medium text-ink-2 hover:bg-surface-subtle disabled:opacity-60"
                                >
                                    {loadingHistory ? "Đang tải..." : "Xem tin nhắn cũ hơn"}
                                </button>
                            </div>
                        )}

                        {loadingHistory && !historyLoaded && (
                            <div className="flex justify-center py-6 text-ink-3">
                                <Icon icon={Loader2} size={20} className="animate-spin" />
                            </div>
                        )}

                        {historyLoaded && messages.length === 0 && (
                            <div className="flex flex-col items-center gap-2 py-8 text-center text-ink-3">
                                <Icon icon={MessageSquare} size={30} />
                                <p className="text-sm font-medium text-ink-2">
                                    Chào bạn, cần hỗ trợ gì không?
                                </p>
                                <p className="max-w-[240px] text-xs">
                                    Hãy gửi tin nhắn đầu tiên, quản trị viên sẽ phản hồi sớm nhất
                                    có thể.
                                </p>
                            </div>
                        )}

                        {messages.map((message) =>
                            message.sender === "admin" ? (
                                <div key={message.key} className="flex items-end gap-2">
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ai-soft text-ai-ink">
                                        <Icon icon={UserRound} size={14} />
                                    </div>
                                    <div className="min-w-0 max-w-[80%]">
                                        <div className="break-words rounded-2xl rounded-bl-md border border-line bg-surface px-3 py-2 text-xs leading-5 text-ink shadow-sm [overflow-wrap:anywhere]">
                                            {message.type === "image" ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPreviewImage({
                                                            src: message.content,
                                                            alt: "Hình ảnh từ quản trị viên",
                                                        })
                                                    }
                                                    aria-label="Phóng to hình ảnh từ quản trị viên"
                                                    className="block cursor-zoom-in overflow-hidden rounded-md transition-opacity hover:opacity-90"
                                                >
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={message.content}
                                                        alt="Hình ảnh từ quản trị viên"
                                                        className="max-h-56 max-w-full rounded-md object-contain"
                                                    />
                                                </button>
                                            ) : (
                                                <span className="whitespace-pre-wrap">
                                                    {message.content}
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1 px-1 text-[10px] text-ink-3">
                                            Quản trị viên · {formatTime(message)}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div key={message.key} className="flex justify-end">
                                    <div className="flex min-w-0 max-w-[80%] flex-col items-end">
                                        <div
                                            className={cn(
                                                "break-words rounded-2xl rounded-br-md bg-brand px-3 py-2 text-xs leading-5 text-ink-inverse [overflow-wrap:anywhere]",
                                                message.status === "failed" && "opacity-70",
                                                message.status === "sending" && "opacity-80"
                                            )}
                                        >
                                            {message.type === "image" ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPreviewImage({
                                                            src: message.content,
                                                            alt: "Hình ảnh bạn đã gửi",
                                                        })
                                                    }
                                                    aria-label="Phóng to hình ảnh bạn đã gửi"
                                                    className="block cursor-zoom-in overflow-hidden rounded-md transition-opacity hover:opacity-90"
                                                >
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={message.content}
                                                        alt="Hình ảnh bạn đã gửi"
                                                        className="max-h-56 max-w-full rounded-md object-contain"
                                                    />
                                                </button>
                                            ) : (
                                                <span className="whitespace-pre-wrap">
                                                    {message.content}
                                                </span>
                                            )}
                                        </div>

                                        {message.status === "sending" && (
                                            <p className="mt-1 flex items-center gap-1 px-1 text-[10px] text-ink-3">
                                                <Icon icon={Loader2} size={10} className="animate-spin" />
                                                Đang gửi...
                                            </p>
                                        )}
                                        {message.status === "failed" && (
                                            <p className="mt-1 flex flex-wrap items-center justify-end gap-1.5 px-1 text-[10px] text-danger">
                                                <span>{message.error || "Gửi thất bại."}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => retry(message.key)}
                                                    className="inline-flex items-center gap-1 font-semibold underline"
                                                >
                                                    <Icon icon={RotateCw} size={10} />
                                                    Gửi lại
                                                </button>
                                            </p>
                                        )}
                                        {message.status === "sent" && (
                                            <p className="mt-1 px-1 text-[10px] text-ink-3">
                                                {formatTime(message)}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )
                        )}

                        <div ref={messageEndRef} />
                    </div>
                </div>

                {/* Thông báo lỗi / mất kết nối */}
                {(error || status === "offline") && (
                    <div
                        role="alert"
                        className="flex items-start gap-2 border-t border-line bg-danger-soft px-3 py-2 text-[11px] text-danger"
                    >
                        <p className="min-w-0 flex-1">
                            {error ?? "Mất kết nối với máy chủ chat."}
                            {status === "offline" && (
                                <>
                                    {" "}
                                    <button
                                        type="button"
                                        onClick={reconnect}
                                        className="font-semibold underline"
                                    >
                                        Kết nối lại ngay
                                    </button>
                                </>
                            )}
                        </p>
                        {error && (
                            <button
                                type="button"
                                onClick={() => {
                                    setLocalError(null);
                                    clearNotice();
                                }}
                                aria-label="Đóng thông báo"
                                className="shrink-0"
                            >
                                <Icon icon={X} size={13} />
                            </button>
                        )}
                    </div>
                )}

                {/* Ô nhập */}
                <form
                    onSubmit={handleSubmit}
                    className="shrink-0 border-t border-line bg-surface p-3"
                >
                    <label htmlFor="support-chat-message" className="sr-only">
                        Nhập tin nhắn cho quản trị viên
                    </label>

                    <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/gif,image/webp"
                        className="hidden"
                        onChange={(event) => void handleChooseImage(event)}
                    />

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => imageInputRef.current?.click()}
                            disabled={!connected}
                            aria-label="Gửi hình ảnh"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-50"
                        >
                            <Icon icon={ImagePlus} size={18} />
                        </button>

                        <input
                            ref={inputRef}
                            id="support-chat-message"
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            placeholder={
                                connected ? "Nhập tin nhắn..." : "Đang chờ kết nối..."
                            }
                            maxLength={CHAT_MAX_TEXT_LENGTH}
                            autoComplete="off"
                            className="h-11 min-w-0 flex-1 rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3"
                        />

                        <button
                            type="submit"
                            disabled={!draft.trim() || !connected}
                            className={cn(
                                "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-ink-inverse shadow-sm transition-colors",
                                "disabled:pointer-events-none disabled:opacity-50",
                                "hover:bg-brand-hover"
                            )}
                            aria-label="Gửi tin nhắn"
                        >
                            <Icon icon={Send} size={17} />
                        </button>
                    </div>
                </form>
            </>
        );
    }

    return (
        <>
            <div className={cn("min-h-0 flex-1 flex-col", active ? "flex" : "hidden")}>
                {body}
            </div>

            {/* Popup xem ảnh phóng to ở giữa màn hình */}
            {previewImage && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={previewImage.alt}
                    onClick={() => setPreviewImage(null)}
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
                >
                    <button
                        type="button"
                        onClick={() => setPreviewImage(null)}
                        aria-label="Đóng ảnh"
                        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
                    >
                        <Icon icon={X} size={20} />
                    </button>

                    <div
                        onClick={(event) => event.stopPropagation()}
                        className="relative flex max-h-[90vh] max-w-[90vw] items-center justify-center"
                    >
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