import React, {
    type ComponentRef,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import {
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
    type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Bot, RotateCcw, Send, Sparkles } from "lucide-react-native";
import {
    askChatbot,
    CHATBOT_MAX_QUERY_LENGTH,
    ChatMessage,
    INITIAL_CHAT_MESSAGES,
    SUGGESTED_PROMPTS,
} from "@/api/chatbot";
import { ChatMessageBubble, TypingIndicator } from "@/components/chat";
import { useRouter } from "expo-router";

export default function ChatbotScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
    const [draft, setDraft] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [failedQuery, setFailedQuery] = useState<{
        messageId: string;
        query: string;
    } | null>(null);

    const scrollViewRef = useRef<ScrollViewInstance>(null);
    const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
    const sessionTokenRef = useRef(0);

    const scrollToBottom = useCallback((animated = true) => {
        requestAnimationFrame(() => {
            scrollViewRef.current?.scrollToEnd({ animated });
        });
    }, []);

    useEffect(() => {
        scrollToBottom(true);
    }, [messages, isSending, scrollToBottom]);

    useEffect(() => {
        const showEvent =
            Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
        const subscription = Keyboard.addListener(showEvent, () => {
            scrollToBottom(true);
        });
        return () => {
            subscription.remove();
        };
    }, [scrollToBottom]);

    const sendQuery = useCallback(
        async (rawQuery: string, retryMessageId?: string) => {
            const trimmed = rawQuery.trim();
            if (!trimmed || isSending) return;

            const activeSession = sessionTokenRef.current;

            if (!retryMessageId) {
                const userMessage: ChatMessage = {
                    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    role: "user",
                    text: trimmed,
                };
                setMessages((current) => [...current, userMessage]);
                setDraft("");
            } else {
                setMessages((current) =>
                    current.filter((item) => item.id !== retryMessageId),
                );
            }

            setFailedQuery(null);
            setIsSending(true);

            try {
                const response = await askChatbot(trimmed);
                if (sessionTokenRef.current !== activeSession) return;

                setMessages((current) => [
                    ...current,
                    {
                        id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                        role: "assistant",
                        text: response.answer,
                    },
                ]);
            } catch (error) {
                if (sessionTokenRef.current !== activeSession) return;

                const errorText =
                    error instanceof Error && error.message
                        ? error.message
                        : "Không kết nối được với trợ lý AI. Vui lòng kiểm tra máy chủ AI rồi thử lại.";
                const errorMessageId = `error-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

                setFailedQuery({ messageId: errorMessageId, query: trimmed });
                setMessages((current) => [
                    ...current,
                    {
                        id: errorMessageId,
                        role: "assistant",
                        text: errorText,
                        isError: true,
                    },
                ]);
            } finally {
                if (sessionTokenRef.current === activeSession) {
                    setIsSending(false);
                }
            }
        },
        [isSending],
    );

    const handleResetChat = () => {
        sessionTokenRef.current += 1;
        setIsSending(false);
        setFailedQuery(null);
        setDraft("");
        setMessages(INITIAL_CHAT_MESSAGES);
    };

    const hasConversationStarted = messages.length > INITIAL_CHAT_MESSAGES.length;
    const canSend = draft.trim().length > 0 && !isSending;

    return (
        <KeyboardAvoidingView
            className="flex-1 bg-canvas"
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={Platform.OS === "ios" ? insets.top + 57 : 0}
        >
            {/* AI Assistant Status Header */}
            <View className="flex-row items-center justify-between bg-surface border-b border-line px-3 py-3">
                <View className="flex-row items-center gap-2 flex-1 min-w-0">
                    <Pressable
                        onPress={() => router.back()}
                        accessibilityRole="button"
                        accessibilityLabel="Quay lại"
                        className="h-10 w-10 items-center justify-center rounded-full active:bg-surface-subtle"
                    >
                        <ArrowLeft size={21} color="#252630" />
                    </Pressable>

                    <View className="w-10 h-10 rounded-full bg-ai-soft border border-ai/20 items-center justify-center">
                        <Bot size={20} color="#7C3A06" strokeWidth={2} />
                    </View>

                    <View className="flex-1 min-w-0">
                        <View className="flex-row items-center gap-1.5">
                            <Text className="text-sm font-bold text-ink" numberOfLines={1}>
                                Trợ lý AI
                            </Text>
                            <View className="w-2 h-2 rounded-full bg-success" />
                        </View>

                        <Text className="text-xs text-ink-2" numberOfLines={1}>
                            Tư vấn điện thoại trực tuyến
                        </Text>
                    </View>
                </View>

                {hasConversationStarted ? (
                    <Pressable
                        onPress={handleResetChat}
                        accessibilityRole="button"
                        accessibilityLabel="Làm mới cuộc trò chuyện"
                        className="flex-row items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-2 active:bg-surface-subtle"
                    >
                        <RotateCcw size={14} color="#5A5D68" strokeWidth={2} />
                        <Text className="text-xs font-medium text-ink-2">
                            Làm mới
                        </Text>
                    </Pressable>
                ) : (
                    <View className="w-2" />
                )}
            </View>

            {/* Messages Area */}
            <ScrollView
                ref={scrollViewRef}
                className="flex-1 bg-canvas"
                contentContainerStyle={{
                    paddingHorizontal: 14,
                    paddingTop: 16,
                    paddingBottom: 16,
                    gap: 14,
                    flexGrow: 1,
                }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
                onContentSizeChange={() => scrollToBottom(true)}
            >
                {messages.map((message) => (
                    <ChatMessageBubble
                        key={message.id}
                        message={message}
                        onRetry={
                            failedQuery?.messageId === message.id
                                ? () => void sendQuery(failedQuery.query, failedQuery.messageId)
                                : undefined
                        }
                        retryDisabled={isSending}
                    />
                ))}

                {!hasConversationStarted && !isSending ? (
                    <View className="pt-2 gap-2">
                        <View className="flex-row items-center gap-1.5 px-1">
                            <Sparkles size={13} color="#C26D0A" strokeWidth={2} />
                            <Text className="text-xs font-semibold text-ink-2">
                                Gợi ý câu hỏi nhanh
                            </Text>
                        </View>
                        <View className="flex-row flex-wrap gap-2">
                            {SUGGESTED_PROMPTS.map((prompt) => (
                                <Pressable
                                    key={prompt}
                                    onPress={() => void sendQuery(prompt)}
                                    accessibilityRole="button"
                                    className="rounded-full border border-line bg-surface px-3.5 py-2 active:bg-ai-soft"
                                >
                                    <Text className="text-xs font-medium text-ink">{prompt}</Text>
                                </Pressable>
                            ))}
                        </View>
                    </View>
                ) : null}

                {isSending ? <TypingIndicator /> : null}
            </ScrollView>

            {/* Input Bar */}
            <View className="border-t border-line bg-surface px-3 py-2.5">
                {draft.length > 1800 ? (
                    <Text className="text-[11px] text-ink-3 text-right mb-1 px-1">
                        {draft.length}/{CHATBOT_MAX_QUERY_LENGTH} ký tự
                    </Text>
                ) : null}

                <View className="flex-row items-center gap-2">
                    <TextInput
                        ref={inputRef}
                        value={draft}
                        onChangeText={setDraft}
                        placeholder="Nhập tin nhắn..."
                        placeholderTextColor="#6B6E78"
                        editable={!isSending}
                        maxLength={CHATBOT_MAX_QUERY_LENGTH}
                        returnKeyType="send"
                        onSubmitEditing={() => {
                            if (canSend) void sendQuery(draft);
                        }}
                        accessibilityLabel="Nhập tin nhắn"
                        className="h-11 flex-1 rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink"
                    />

                    <Pressable
                        onPress={() => void sendQuery(draft)}
                        disabled={!canSend}
                        accessibilityRole="button"
                        accessibilityLabel="Gửi tin nhắn"
                        className={`w-11 h-11 rounded-full items-center justify-center shadow-sm ${canSend ? "bg-ai active:bg-ai-hover" : "bg-ai opacity-50"
                            }`}
                    >
                        <Send size={17} color="#FFFFFF" strokeWidth={2.2} />
                    </Pressable>
                </View>
            </View>
        </KeyboardAvoidingView>
    );
}
