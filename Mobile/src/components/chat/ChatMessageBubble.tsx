import React from "react";
import { Pressable, Text, View } from "react-native";
import { Bot, RotateCcw, User } from "lucide-react-native";
import { ChatMessage } from "@/api/chatbot";
import { MarkdownMessage } from "./MarkdownMessage";

interface ChatMessageBubbleProps {
  message: ChatMessage;
  onRetry?: () => void;
  retryDisabled?: boolean;
}

export function ChatMessageBubble({
  message,
  onRetry,
  retryDisabled = false,
}: ChatMessageBubbleProps) {
  if (message.role === "assistant") {
    return (
      <View className="flex-row items-end gap-2">
        <View className="w-7 h-7 rounded-full bg-ai-soft items-center justify-center shrink-0">
          <Bot size={15} color="#7C3A06" strokeWidth={2} />
        </View>

        <View
          className={`max-w-[85%] rounded-2xl rounded-bl-sm border px-3.5 py-2.5 shadow-sm ${
            message.isError
              ? "border-danger bg-danger-soft/50"
              : "border-line bg-surface"
          }`}
        >
          <MarkdownMessage content={message.text} />

          {message.isError && onRetry ? (
            <View className="mt-2 pt-2 border-t border-danger/20 items-start">
              <Pressable
                onPress={onRetry}
                disabled={retryDisabled}
                accessibilityRole="button"
                accessibilityLabel="Thử gửi lại câu hỏi"
                className={`flex-row items-center gap-1.5 rounded-lg bg-surface border border-line px-2.5 py-1.5 active:bg-surface-subtle ${
                  retryDisabled ? "opacity-50" : ""
                }`}
              >
                <RotateCcw size={12} color="#1E1E24" strokeWidth={2} />
                <Text className="text-xs font-semibold text-ink">
                  Thử lại
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View className="flex-row items-end justify-end gap-2">
      <View className="max-w-[82%] rounded-2xl rounded-br-sm bg-brand px-3.5 py-2.5 shadow-sm">
        <Text className="text-[13px] leading-5 text-ink-inverse">
          {message.text}
        </Text>
      </View>

      <View className="w-7 h-7 rounded-full bg-surface-subtle border border-line items-center justify-center shrink-0">
        <User size={14} color="#5A5D68" strokeWidth={2} />
      </View>
    </View>
  );
}
