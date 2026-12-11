import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { MessageCircle, RefreshCw, Search, Trash2 } from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  deleteAdminChatConversationApi,
  getAdminChatConversationsApi,
} from "@/api/admin-chat.api";
import {
  formatChatTime,
  getChatInitial,
  getChatPreview,
  type ChatConversationResponse,
} from "@/types/admin-chat";

function ConversationRow({
  item,
  onPress,
  onDelete,
}: {
  item: ChatConversationResponse;
  onPress: () => void;
  onDelete: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 border-b border-line px-4 py-3.5 active:bg-surface-subtle"
    >
      <View className="relative">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-brand">
          <Text className="text-lg font-bold text-ink-inverse">
            {getChatInitial(item.clientName)}
          </Text>
        </View>
        {item.online ? (
          <View className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-surface bg-success" />
        ) : null}
      </View>

      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-sm font-bold text-ink" numberOfLines={1}>
            {item.clientName || `Khách hàng ${item.clientId}`}
          </Text>
          <Text className="text-[10px] text-ink-2">
            {formatChatTime(item.lastMessage?.timestamp)}
          </Text>
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-xs text-ink-2" numberOfLines={1}>
            {getChatPreview(item.lastMessage)}
          </Text>
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            hitSlop={8}
            className="h-8 w-8 items-center justify-center rounded-full"
          >
            <Trash2 size={15} color="#A1A1AA" />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

export default function AdminMessagesScreen() {
  const router = useRouter();
  const { auth, isLoading } = useAuth();
  const [conversations, setConversations] = useState<ChatConversationResponse[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(searchInput.trim().toLocaleLowerCase("vi-VN")), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadConversations = useCallback(async (pull = false) => {
    if (!auth.isAuthenticated) return;
    pull ? setRefreshing(true) : setLoading(true);
    const result = await getAdminChatConversationsApi(100);
    if (result.ok) {
      setConversations(result.data);
      setError(null);
    } else {
      setError(result.error);
    }
    setLoading(false);
    setRefreshing(false);
  }, [auth.isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
      return undefined;
    }, [loadConversations])
  );

  const filtered = useMemo(() => {
    if (!keyword) return conversations;
    return conversations.filter((item) =>
      `${item.clientName} ${item.clientId}`.toLocaleLowerCase("vi-VN").includes(keyword)
    );
  }, [conversations, keyword]);

  const confirmDelete = (item: ChatConversationResponse) => {
    Alert.alert(
      "Xóa cuộc trò chuyện?",
      `Toàn bộ lịch sử trò chuyện với ${item.clientName || "khách hàng này"} sẽ bị xóa.`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            const result = await deleteAdminChatConversationApi(item.clientId);
            if (result.ok) {
              setConversations((current) => current.filter((row) => row.clientId !== item.clientId));
            } else {
              Alert.alert("Không thể xóa", result.error);
            }
          },
        },
      ]
    );
  };

  if (isLoading && !auth.user) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#1E1E24" size="large" />
        <Text className="mt-3 text-sm text-ink-2">Đang kiểm tra quyền truy cập...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["left", "right"]} className="flex-1 bg-canvas">
      <View className="border-b border-line bg-surface px-4 pb-3 pt-3">
        <View className="mb-3 flex-row items-center justify-between">
          <View>
            <Text className="text-lg font-bold text-ink">Tin nhắn khách hàng</Text>
            <Text className="mt-0.5 text-xs text-ink-2">
              {conversations.length} cuộc trò chuyện
            </Text>
          </View>
          <Pressable
            onPress={() => loadConversations(true)}
            className="h-10 w-10 items-center justify-center rounded-full border border-line"
          >
            <RefreshCw size={17} color="#1E1E24" />
          </Pressable>
        </View>
        <View className="h-11 flex-row items-center gap-2 rounded-xl border border-line bg-canvas px-3">
          <Search size={17} color="#8E9099" />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Tìm tên hoặc mã khách hàng..."
            placeholderTextColor="#8E9099"
            className="flex-1 py-0 text-sm text-ink"
            returnKeyType="search"
          />
        </View>
      </View>

      {loading && conversations.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#1E1E24" />
          <Text className="mt-3 text-xs text-ink-2">Đang tải cuộc trò chuyện...</Text>
        </View>
      ) : error && conversations.length === 0 ? (
        <ErrorState title="Không thể tải cuộc trò chuyện" message={error} onRetry={() => loadConversations()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title={keyword ? "Không tìm thấy khách hàng" : "Chưa có cuộc trò chuyện"}
          description={keyword ? "Thử tìm bằng tên hoặc mã khách hàng khác." : "Tin nhắn từ khách hàng sẽ xuất hiện tại đây."}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.clientId}
          renderItem={({ item }) => (
            <ConversationRow
              item={item}
              onPress={() =>
                router.push({
                  pathname: "/admin-chat/[clientId]",
                  params: { clientId: item.clientId, clientName: item.clientName },
                } as never)
              }
              onDelete={() => confirmDelete(item)}
            />
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadConversations(true)} tintColor="#1E1E24" />
          }
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </SafeAreaView>
  );
}
