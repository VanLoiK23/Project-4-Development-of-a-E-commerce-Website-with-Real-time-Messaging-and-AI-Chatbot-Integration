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
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import {
  ArrowLeft,
  ImagePlus,
  MessageCircle,
  Send,
  Wifi,
  WifiOff,
  X,
} from "lucide-react-native";
import {
  createCustomerChatRequest,
  getCustomerChatHistory,
} from "@/api/customer-chat";
import { useGlobalChat } from "@/context/ChatContext";
import type { CustomerChatMessage } from "@/types/customer-chat";

const ADMIN_ID = "admin";
const PAGE_SIZE = 50;
const MAX_TEXT_LENGTH = 2000;
const MAX_IMAGE_BYTES = 1024 * 1024;

function MessageBubble({
  message,
  onPressImage,
}: {
  message: CustomerChatMessage;
  onPressImage?: (uri: string) => void;
}) {
  const mine = message.senderId !== ADMIN_ID;
  const isImage =
    message.type === "image" ||
    /^data:image\/(png|jpeg|gif|webp);base64,/i.test(message.content);

  return (
    <View className={`w-full flex-row ${mine ? "justify-end" : "justify-start"}`}>
      <View
        className={`max-w-[82%] overflow-hidden rounded-2xl ${
          mine ? "rounded-br-md bg-brand" : "rounded-bl-md border border-line bg-surface"
        }`}
      >
        {isImage ? (
          <Pressable
            onPress={() => onPressImage?.(message.content)}
            accessibilityRole="button"
            accessibilityLabel="Xem ảnh phóng to"
            className="active:opacity-85"
          >
            <Image
              source={{ uri: message.content }}
              resizeMode="cover"
              style={{ width: 220, height: 220, backgroundColor: "#E8E9ED" }}
            />
          </Pressable>
        ) : (
          <Text
            className={`px-3.5 py-2.5 text-sm leading-5 ${
              mine ? "text-white" : "text-ink"
            }`}
          >
            {message.content}
          </Text>
        )}
        <View
          className={`flex-row items-center justify-end gap-1 px-3 pb-2 pt-1 ${
            mine ? "bg-brand" : "bg-surface"
          }`}
        >
          <Text className={`text-[10px] ${mine ? "text-white/75" : "text-ink-3"}`}>
            {new Date(message.timestamp).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
          {message.localStatus === "sending" ? (
            <Text className="text-[10px] text-white/75">Đang gửi</Text>
          ) : null}
          {message.localStatus === "failed" ? (
            <Text className="text-[10px] text-red-500">Gửi thất bại</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export default function CustomerAdminChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
    connected,
    sendRaw,
    setActiveConversationId,
    subscribeMessages,
    subscribeErrors,
  } = useGlobalChat();

  const [messages, setMessages] = useState<CustomerChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const mounted = useRef(true);
  const oldestId = useRef<number | undefined>(undefined);
  const listRef = useRef<FlatList<CustomerChatMessage>>(null);

  useEffect(() => {
    setActiveConversationId(ADMIN_ID);
    return () => setActiveConversationId(null);
  }, [setActiveConversationId]);

  const mergeMessage = useCallback((incoming: CustomerChatMessage) => {
    setMessages((current) => {
      const index = current.findIndex(
        (m) =>
          (incoming.clientMessageId && m.clientMessageId === incoming.clientMessageId) ||
          (incoming.id != null && String(m.id) === String(incoming.id))
      );

      if (index >= 0) {
        const next = [...current];
        next[index] = { ...next[index], ...incoming, localStatus: "sent" };
        return next;
      }
      return [...current, { ...incoming, localStatus: "sent" }];
    });
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  }, []);

  useEffect(() => {
    const unsubMsg = subscribeMessages((incoming) => {
      mergeMessage(incoming as CustomerChatMessage);
    });
    const unsubErr = subscribeErrors((error) => {
      setErrorText(error.message);
      if (error.clientMessageId) {
        setMessages((current) =>
          current.map((m) =>
            m.clientMessageId === error.clientMessageId
              ? { ...m, localStatus: "failed" }
              : m
          )
        );
      }
    });

    return () => {
      unsubMsg();
      unsubErr();
    };
  }, [subscribeMessages, subscribeErrors, mergeMessage]);

  useEffect(() => {
    mounted.current = true;
    void (async () => {
      try {
        const history = await getCustomerChatHistory(undefined, PAGE_SIZE);
        if (!mounted.current) return;

        const uniqueHistory = Array.from(
          new Map(
            history.map((m, idx) => [
              m.id != null ? String(m.id) : `init-${idx}`,
              m,
            ])
          ).values()
        );

        setMessages(uniqueHistory);
        oldestId.current = uniqueHistory.length ? uniqueHistory[0].id : undefined;
      } catch (error) {
        setErrorText(
          typeof error === "object" && error !== null && "message" in error
            ? String((error as { message: unknown }).message)
            : "Không tải được lịch sử trò chuyện."
        );
      } finally {
        if (mounted.current) setLoading(false);
      }
    })();

    return () => {
      mounted.current = false;
    };
  }, []);

  const loadOlder = async () => {
    if (loadingOlder || !oldestId.current) return;
    setLoadingOlder(true);
    try {
      const older = await getCustomerChatHistory(oldestId.current, PAGE_SIZE);
      if (!older.length) {
        oldestId.current = undefined;
        return;
      }
      oldestId.current = older[0].id;
      setMessages((current) => {
        const known = new Set(
          current.map((m) => (m.id != null ? String(m.id) : "")).filter(Boolean)
        );
        const filtered = older.filter((m) => {
          if (m.id == null) return true;
          const key = String(m.id);
          if (known.has(key)) return false;
          known.add(key);
          return true;
        });
        return [...filtered, ...current];
      });
    } catch {
      setErrorText("Không tải được tin nhắn cũ hơn. Vui lòng thử lại.");
    } finally {
      setLoadingOlder(false);
    }
  };

  const sendMessage = (content: string, type: "text" | "image") => {
    const request = createCustomerChatRequest(content, type);
    const local: CustomerChatMessage = {
      senderId: "customer",
      receiverId: ADMIN_ID,
      content,
      type,
      timestamp: new Date().toISOString(),
      clientMessageId: request.clientMessageId,
      localStatus: "sending",
    };

    const sent = sendRaw(request);
    if (!sent) {
      setErrorText("Đang mất kết nối. Vui lòng thử gửi lại khi đã kết nối.");
      return;
    }

    setMessages((current) => [...current, local]);
    setErrorText("");
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  };

  const sendText = () => {
    const value = draft.trim();
    if (!value || value.length > MAX_TEXT_LENGTH) return;
    sendMessage(value, "text");
    setDraft("");
  };

  const chooseImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Cần quyền truy cập", "Vui lòng cấp quyền thư viện ảnh để gửi hình.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.85,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.base64) {
      Alert.alert("Không đọc được ảnh", "Vui lòng chọn ảnh khác.");
      return;
    }
    const mime = (asset.mimeType || "image/jpeg").toLowerCase();
    if (!["image/png", "image/jpeg", "image/gif", "image/webp"].includes(mime)) {
      Alert.alert("Định dạng không hỗ trợ", "Chỉ hỗ trợ PNG, JPEG, GIF hoặc WEBP.");
      return;
    }
    const bytes = asset.fileSize ?? Math.floor(asset.base64.length * 0.75);
    if (bytes > MAX_IMAGE_BYTES) {
      Alert.alert("Ảnh quá lớn", "Vui lòng chọn ảnh tối đa 1MB.");
      return;
    }
    sendMessage(`data:${mime};base64,${asset.base64}`, "image");
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-canvas"
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? insets.top : 0}
    >
      <View className="flex-row items-center border-b border-line bg-surface px-3 py-3">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Quay lại chọn chế độ chat"
          className="mr-2 h-10 w-10 items-center justify-center rounded-full active:bg-canvas"
        >
          <ArrowLeft size={21} color="#252630" />
        </Pressable>
        <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-brand">
          <MessageCircle size={19} color="#FFFFFF" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-sm font-bold text-ink">Quản trị viên</Text>
          <View className="mt-0.5 flex-row items-center gap-1">
            <View
              className={`h-2 w-2 rounded-full ${
                connected ? "bg-success" : "bg-ink-3"
              }`}
            />
            <Text className="text-xs text-ink-2">
              {connected ? "Đang trực tuyến" : "Đang kết nối..."}
            </Text>
          </View>
        </View>
        {connected ? (
          <Wifi size={17} color="#23834A" />
        ) : (
          <WifiOff size={17} color="#8E9099" />
        )}
      </View>

      {errorText ? (
        <View className="flex-row items-center bg-red-50 px-3 py-2">
          <Text className="flex-1 text-xs text-red-700">{errorText}</Text>
          <Pressable onPress={() => setErrorText("")} className="px-2 py-1">
            <Text className="text-xs font-semibold text-red-700">Đóng</Text>
          </Pressable>
        </View>
      ) : null}

      {loading ? (
        <View className="flex-1 items-center justify-center gap-2">
          <ActivityIndicator color="#1E1E24" />
          <Text className="text-xs text-ink-2">Đang tải tin nhắn...</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item, index) =>
            item.id != null
              ? `id-${item.id}`
              : item.clientMessageId
                ? `client-${item.clientMessageId}`
                : `idx-${index}`
          }
          renderItem={({ item }) => (
            <MessageBubble message={item} onPressImage={setPreviewImage} />
          )}
          contentContainerStyle={{
            paddingHorizontal: 14,
            paddingVertical: 16,
            gap: 12,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
          onScroll={(event) => {
            if (event.nativeEvent.contentOffset.y <= 24) void loadOlder();
          }}
          scrollEventThrottle={250}
          ListHeaderComponent={
            loadingOlder ? (
              <ActivityIndicator className="py-2" color="#1E1E24" />
            ) : undefined
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center gap-2 py-16">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-surface">
                <MessageCircle size={25} color="#8E9099" />
              </View>
              <Text className="text-sm font-semibold text-ink">
                Bắt đầu cuộc trò chuyện
              </Text>
              <Text className="text-xs text-ink-2">
                Gửi lời chào đến quản trị viên nhé!
              </Text>
            </View>
          }
        />
      )}

      <View className="flex-row items-end gap-2 border-t border-line bg-surface px-3 py-2.5">
        <Pressable
          onPress={() => void chooseImage()}
          accessibilityRole="button"
          accessibilityLabel="Chọn ảnh gửi"
          className="mb-0.5 h-10 w-10 items-center justify-center rounded-full bg-canvas"
        >
          <ImagePlus size={20} color="#5A5D68" />
        </Pressable>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Nhập tin nhắn..."
          placeholderTextColor="#6B6E78"
          multiline
          maxLength={MAX_TEXT_LENGTH}
          className="max-h-28 min-h-10 flex-1 rounded-2xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink"
        />
        <Pressable
          onPress={sendText}
          disabled={!draft.trim()}
          accessibilityRole="button"
          accessibilityLabel="Gửi tin nhắn"
          className={`mb-0.5 h-10 w-10 items-center justify-center rounded-full ${
            draft.trim() ? "bg-brand" : "bg-brand opacity-45"
          }`}
        >
          <Send size={17} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Popup xem ảnh phóng to */}
      <Modal
        visible={!!previewImage}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPreviewImage(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/95">
          {/* Vùng chạm nền tối để đóng */}
          <Pressable
            onPress={() => setPreviewImage(null)}
            className="absolute inset-0"
            accessibilityLabel="Đóng ảnh xem trước"
          />

          {/* Nút X góc trên bên phải */}
          <Pressable
            onPress={() => setPreviewImage(null)}
            accessibilityRole="button"
            accessibilityLabel="Đóng ảnh"
            style={{ top: Math.max(insets.top, 16) + 8 }}
            className="absolute right-4 z-10 h-10 w-10 items-center justify-center rounded-full bg-white/20 active:bg-white/30"
          >
            <X size={22} color="#FFFFFF" />
          </Pressable>

          {/* Ảnh giữ nguyên tỷ lệ gốc */}
          {previewImage ? (
            <Image
              source={{ uri: previewImage }}
              resizeMode="contain"
              className="h-[80%] w-[94%]"
            />
          ) : null}
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}