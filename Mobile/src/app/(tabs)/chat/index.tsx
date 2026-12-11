import { useGlobalChat } from "@/context/ChatContext";
import React, { ComponentRef, useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ArrowLeft, Bot, ChevronRight, Headset, RotateCcw, Send, Sparkles } from "lucide-react-native";
import { askChatbot, CHATBOT_MAX_QUERY_LENGTH, ChatMessage, INITIAL_CHAT_MESSAGES, SUGGESTED_PROMPTS } from "@/api/chatbot";
import { ChatMessageBubble, TypingIndicator } from "@/components/chat";

export default function ChatScreen() {
  const { unreadCount } = useGlobalChat();

  return (
    <View className="flex-1 bg-canvas px-4 pt-5">
      <View className="mb-5 gap-2">
        <Text className="text-xl font-bold text-ink">
          Bạn muốn trò chuyện với ai?
        </Text>

        <Text className="text-sm leading-6 text-ink-2">
          Chọn hình thức hỗ trợ phù hợp với nhu cầu của bạn.
        </Text>
      </View>

      <Pressable
        onPress={() => router.push("/chat/bot")}
        className="mb-3 flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-4"
      >
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-ai-soft">
          <Bot size={25} color="#7C3A06" />
        </View>

        <View className="flex-1 gap-1">
          <Text className="text-base font-bold text-ink">
            Trợ lý AI
          </Text>
          <Text className="text-xs leading-5 text-ink-2">
            Tư vấn sản phẩm và giải đáp tự động 24/7.
          </Text>
        </View>

        <ChevronRight size={20} color="#8E9099" />
      </Pressable>

      <Pressable
        onPress={() => router.push("/chat/admin")}
        className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-4"
      >
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-success/10">
          <Headset size={25} color="#23834A" />
        </View>

        <View className="flex-1 gap-1">
          <Text className="text-base font-bold text-ink">
            Nhắn tin với quản trị viên
          </Text>
          <Text className="text-xs leading-5 text-ink-2">
            Trao đổi trực tiếp với nhân viên cửa hàng.
          </Text>
        </View>

        {unreadCount > 0 && (
          <View className="h-6 min-w-[24px] items-center justify-center rounded-full bg-danger px-2">
            <Text className="text-xs font-bold text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </Text>
          </View>
        )}

        <ChevronRight size={20} color="#8E9099" />
      </Pressable>

      <View className="mt-5 rounded-xl bg-surface-subtle p-3">
        <Text className="text-xs leading-5 text-ink-2">
          Bạn có thể chọn lại chế độ trò chuyện bất cứ lúc nào.
        </Text>
      </View>
    </View>
  );
}