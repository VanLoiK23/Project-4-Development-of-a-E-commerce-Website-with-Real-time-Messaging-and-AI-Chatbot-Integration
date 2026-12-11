import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import {
  ArrowLeft,
  CheckCheck,
  ImagePlus,
  MessageCircle,
  Send,
  Wifi,
  WifiOff,
  X,
} from "lucide-react-native";
import { useGlobalChat } from "@/context/ChatContext";
import { getAdminChatMessagesApi } from "@/api/admin-chat.api";
import {
  formatChatTime,
  getChatInitial,
  isImageDataUri,
  type ChatMessageResponse,
  type LocalChatMessage,
} from "@/types/admin-chat";

const HISTORY_LIMIT = 50;
const MAX_TEXT_LENGTH = 2000;
const MAX_IMAGE_BASE64_LENGTH = 1_398_104;

function createClientMessageId(): string {
  return `m_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function mergeMessages(
  current: LocalChatMessage[],
  incoming: ChatMessageResponse
): LocalChatMessage[] {
  const index = current.findIndex(
    (message) =>
      (incoming.clientMessageId &&
        message.clientMessageId === incoming.clientMessageId) ||
      (incoming.id != null && String(message.id) === String(incoming.id))
  );
  if (index >= 0) {
    const next = [...current];
    next[index] = {
      ...next[index],
      ...incoming,
      localStatus: "sent",
      localError: undefined,
    };
    return next;
  }
  return [...current, { ...incoming, localStatus: "sent" }];
}

function MessageBubble({
  message,
  mine,
  onPressImage,
}: {
  message: LocalChatMessage;
  mine: boolean;
  onPressImage?: (uri: string) => void;
}) {
  const imageMessage =
    message.type === "image" || isImageDataUri(message.content);
  return (
    <View className={`mb-2 max-w-[84%] ${mine ? "self-end" : "self-start"}`}>
      <View
        className={`overflow-hidden rounded-2xl ${
          mine ? "rounded-br-sm bg-brand" : "rounded-bl-sm border border-line bg-surface"
        }`}
      >
        {imageMessage && isImageDataUri(message.content) ? (
          <Pressable
            onPress={() => onPressImage?.(message.content)}
            accessibilityRole="button"
            accessibilityLabel="Xem ảnh phóng to"
            className="active:opacity-85"
          >
            <Image
              source={{ uri: message.content }}
              className="h-52 w-56 bg-surface-subtle"
              resizeMode="cover"
            />
          </Pressable>
        ) : imageMessage ? (
          <View className="h-28 w-52 items-center justify-center gap-2 px-3">
            <ImagePlus size={22} color={mine ? "#FFFFFF" : "#71717A"} />
            <Text className={`text-xs ${mine ? "text-ink-inverse" : "text-ink-2"}`}>
              Không thể hiển thị ảnh
            </Text>
          </View>
        ) : (
          <Text
            className={`px-3.5 py-2.5 text-sm leading-5 ${
              mine ? "text-ink-inverse" : "text-ink"
            }`}
          >
            {message.content}
          </Text>
        )}
      </View>
      <View
        className={`mt-1 flex-row items-center gap-1 ${
          mine ? "justify-end" : "justify-start"
        }`}
      >
        <Text className="text-[10px] text-ink-2">
          {formatChatTime(message.timestamp)}
        </Text>
        {mine && message.localStatus === "sending" ? (
          <ActivityIndicator size={10} color="#8E9099" />
        ) : mine && message.localStatus === "failed" ? (
          <Text className="text-[10px] text-danger">Chưa gửi</Text>
        ) : mine ? (
          <CheckCheck size={12} color="#8E9099" />
        ) : null}
      </View>
      {message.localError ? (
        <Text className="mt-1 text-right text-[10px] text-danger">
          {message.localError}
        </Text>
      ) : null}
    </View>
  );
}

export default function AdminChatDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ clientId: string; clientName?: string }>();
  const clientId = String(params.clientId || "");
  const clientName = String(params.clientName || `Khách hàng ${clientId}`);

  const {
    connected,
    sendRaw,
    setActiveConversationId,
    subscribeMessages,
    subscribeErrors,
  } = useGlobalChat();

  const [messages, setMessages] = useState<LocalChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [socketError, setSocketError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const listRef = useRef<FlatList<LocalChatMessage>>(null);
  const messagesRef = useRef<LocalChatMessage[]>([]);
  const hasInitialHistoryRef = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (!clientId) return;
    setActiveConversationId(clientId);
    return () => setActiveConversationId(null);
  }, [clientId, setActiveConversationId]);

  useEffect(() => {
    const unsubMsg = subscribeMessages((parsed) => {
      if (parsed.senderId !== "admin" && parsed.receiverId !== "admin") return;
      if (parsed.senderId !== "admin" && parsed.senderId !== clientId) return;
      if (parsed.senderId === "admin" && parsed.receiverId !== clientId) return;

      setMessages((current) =>
        mergeMessages(current, parsed as ChatMessageResponse)
      );
      requestAnimationFrame(() =>
        listRef.current?.scrollToEnd({ animated: true })
      );
    });

    const unsubErr = subscribeErrors((err) => {
      setMessages((current) =>
        current.map((message) =>
          err.clientMessageId && message.clientMessageId === err.clientMessageId
            ? { ...message, localStatus: "failed", localError: err.message }
            : message
        )
      );
      setSocketError(err.message);
    });

    return () => {
      unsubMsg();
      unsubErr();
    };
  }, [clientId, subscribeMessages, subscribeErrors]);

  const loadLatest = useCallback(async () => {
    setLoading(true);
    const result = await getAdminChatMessagesApi(clientId, {
      limit: HISTORY_LIMIT,
    });
    if (result.ok) {
      setMessages(
        result.data.map((message) => ({ ...message, localStatus: "sent" }))
      );
      setHistoryError(null);
      hasInitialHistoryRef.current = true;
    } else {
      setHistoryError(result.error);
    }
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    void loadLatest();
  }, [loadLatest]);

  const loadOlder = useCallback(async () => {
    const oldestId = messagesRef.current.find((message) => message.id != null)?.id;
    if (oldestId == null || loadingOlder) return;
    setLoadingOlder(true);
    const result = await getAdminChatMessagesApi(clientId, {
      beforeId: oldestId,
      limit: HISTORY_LIMIT,
    });
    if (result.ok && result.data.length) {
      setMessages((current) => {
        const knownIds = new Set(
          current
            .map((message) => (message.id != null ? String(message.id) : ""))
            .filter(Boolean)
        );
        const older = result.data
          .filter(
            (message) =>
              message.id == null || !knownIds.has(String(message.id))
          )
          .map((message) => ({ ...message, localStatus: "sent" as const }));
        return [...older, ...current];
      });
    } else if (!result.ok) {
      Alert.alert("Không thể tải tin cũ", result.error);
    }
    setLoadingOlder(false);
  }, [clientId, loadingOlder]);

  const sendMessage = useCallback(
    (content: string, type: "text" | "image") => {
      if (!content.trim()) return;

      const clientMessageId = createClientMessageId();
      const now = new Date().toISOString();
      const outgoing = {
        receiverId: clientId,
        content,
        type,
        clientMessageId,
      };

      const sent = sendRaw(outgoing);
      if (!sent) {
        Alert.alert(
          "Chưa kết nối",
          "Đang kết nối lại máy chủ chat. Vui lòng thử gửi lại sau."
        );
        return;
      }

      const optimistic: LocalChatMessage = {
        id: null,
        senderId: "admin",
        senderName: "Admin",
        receiverId: clientId,
        content,
        type,
        timestamp: now,
        clientMessageId,
        localStatus: "sending",
      };
      setMessages((current) => [...current, optimistic]);
      if (type === "text") setText("");
      requestAnimationFrame(() =>
        listRef.current?.scrollToEnd({ animated: true })
      );
    },
    [clientId, sendRaw]
  );

  const onSendText = () => {
    const value = text.trim();
    if (!value) return;
    if (value.length > MAX_TEXT_LENGTH) {
      Alert.alert("Tin nhắn quá dài", `Tin nhắn tối đa ${MAX_TEXT_LENGTH} ký tự.`);
      return;
    }
    sendMessage(value, "text");
  };

  const onPickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Cần quyền truy cập", "Hãy cấp quyền thư viện ảnh để gửi hình ảnh.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.85,
      base64: true,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    if (!asset.base64) {
      Alert.alert("Không đọc được ảnh", "Vui lòng chọn ảnh khác.");
      return;
    }
    const mime = (asset.mimeType || "image/jpeg").toLowerCase();
    if (!["image/png", "image/jpeg", "image/gif", "image/webp"].includes(mime)) {
      Alert.alert("Định dạng không hỗ trợ", "Chỉ nhận ảnh PNG, JPEG, GIF hoặc WEBP.");
      return;
    }
    if (asset.base64.length > MAX_IMAGE_BASE64_LENGTH) {
      Alert.alert("Ảnh quá lớn", "Vui lòng chọn ảnh có dung lượng tối đa 1MB.");
      return;
    }
    sendMessage(`data:${mime};base64,${asset.base64}`, "image");
  };

  const headerStatus = connected ? "Đang kết nối" : "Đang kết nối lại...";
  const canSend =
    connected && text.trim().length > 0 && text.length <= MAX_TEXT_LENGTH;

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} className="flex-1 bg-canvas">
      <View className="flex-row items-center gap-3 border-b border-line bg-surface px-3 py-3">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full"
        >
          <ArrowLeft size={21} color="#1E1E24" />
        </Pressable>
        <View className="h-10 w-10 items-center justify-center rounded-full bg-brand">
          <Text className="text-base font-bold text-ink-inverse">
            {getChatInitial(clientName)}
          </Text>
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-sm font-bold text-ink" numberOfLines={1}>
            {clientName}
          </Text>
          <View className="mt-0.5 flex-row items-center gap-1">
            {connected ? (
              <Wifi size={11} color="#16A34A" />
            ) : (
              <WifiOff size={11} color="#D97706" />
            )}
            <Text className="text-[10px] text-ink-2">{headerStatus}</Text>
          </View>
        </View>
      </View>

      {!connected ? (
        <View className="flex-row items-center justify-center gap-2 bg-warn-soft px-3 py-2">
          <Text className="text-[11px] text-warn">
            {socketError || "Chưa kết nối thời gian thực. Đang thử kết nối..."}
          </Text>
        </View>
      ) : null}

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#1E1E24" />
            <Text className="mt-3 text-xs text-ink-2">Đang tải tin nhắn...</Text>
          </View>
        ) : historyError ? (
          <View className="flex-1 items-center justify-center px-6">
            <Text className="mb-3 text-center text-sm text-danger">
              {historyError}
            </Text>
            <Pressable
              onPress={loadLatest}
              className="rounded-xl bg-brand px-5 py-3"
            >
              <Text className="text-xs font-bold text-ink-inverse">
                Thử tải lại
              </Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item, index) =>
              item.id != null
                ? `id-${item.id}`
                : item.clientMessageId || `local-${index}`
            }
            renderItem={({ item }) => (
              <MessageBubble
                message={item}
                mine={item.senderId === "admin"}
                onPressImage={setPreviewImage}
              />
            )}
            contentContainerStyle={{
              paddingHorizontal: 14,
              paddingVertical: 14,
              flexGrow: 1,
              justifyContent: "flex-end",
            }}
            ListHeaderComponent={
              <Pressable
                onPress={loadOlder}
                disabled={loadingOlder || messages.length === 0}
                className="mb-4 items-center py-2"
              >
                {loadingOlder ? (
                  <ActivityIndicator size="small" color="#1E1E24" />
                ) : (
                  <Text className="text-[11px] font-semibold text-brand">
                    Tải tin nhắn cũ hơn
                  </Text>
                )}
              </Pressable>
            }
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center py-16">
                <MessageCircle size={34} color="#A1A1AA" />
                <Text className="mt-3 text-sm font-semibold text-ink">
                  Chưa có tin nhắn
                </Text>
                <Text className="mt-1 text-xs text-ink-2">
                  Hãy gửi lời chào đầu tiên.
                </Text>
              </View>
            }
            onContentSizeChange={() => {
              if (!hasInitialHistoryRef.current) return;
              requestAnimationFrame(() =>
                listRef.current?.scrollToEnd({ animated: false })
              );
              hasInitialHistoryRef.current = false;
            }}
            keyboardShouldPersistTaps="handled"
          />
        )}

        <View className="border-t border-line bg-surface px-3 py-2.5">
          <View className="flex-row items-end gap-2">
            <Pressable
              onPress={onPickImage}
              disabled={!connected}
              className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface-subtle"
            >
              <ImagePlus size={20} color={connected ? "#1E1E24" : "#A1A1AA"} />
            </Pressable>
            <View className="min-h-11 max-h-28 flex-1 justify-center rounded-2xl border border-line bg-canvas px-3 py-2">
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="Nhập tin nhắn..."
                placeholderTextColor="#8E9099"
                multiline
                maxLength={MAX_TEXT_LENGTH}
                className="max-h-24 p-0 text-sm leading-5 text-ink"
                editable={connected}
              />
            </View>
            <Pressable
              onPress={onSendText}
              disabled={!canSend}
              className={`h-11 w-11 items-center justify-center rounded-full ${
                canSend ? "bg-brand" : "bg-surface-subtle"
              }`}
            >
              <Send size={18} color={canSend ? "#FFFFFF" : "#A1A1AA"} />
            </Pressable>
          </View>
          <Text className="mt-1.5 text-right text-[10px] text-ink-2">
            {text.length}/{MAX_TEXT_LENGTH}
          </Text>
        </View>
      </KeyboardAvoidingView>

      {/* Popup xem ảnh phóng to */}
      <Modal
        visible={!!previewImage}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPreviewImage(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/95">
          <Pressable
            onPress={() => setPreviewImage(null)}
            className="absolute inset-0"
            accessibilityLabel="Đóng ảnh xem trước"
          />

          <Pressable
            onPress={() => setPreviewImage(null)}
            accessibilityRole="button"
            accessibilityLabel="Đóng ảnh"
            style={{ top: Math.max(insets.top, 16) + 8 }}
            className="absolute right-4 z-10 h-10 w-10 items-center justify-center rounded-full bg-white/20 active:bg-white/30"
          >
            <X size={22} color="#FFFFFF" />
          </Pressable>

          {previewImage ? (
            <Image
              source={{ uri: previewImage }}
              resizeMode="contain"
              className="h-[80%] w-[94%]"
            />
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}