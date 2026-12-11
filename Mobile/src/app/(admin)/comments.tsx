import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ArrowUpDown,
  ChevronDown,
  Filter,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  Star,
  Trash2,
  X,
} from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";
import {
  deleteAdminReviewApi,
  getAdminReviewDetailApi,
  getAdminReviewsApi,
  replyAdminReviewApi,
  updateAdminReviewReplyApi,
} from "@/api/admin-review.api";
import {
  formatReviewDate,
  getAspectLabel,
  getSentimentLabel,
  REVIEW_ASPECT_OPTIONS,
  REVIEW_REPLY_OPTIONS,
  REVIEW_SENTIMENT_OPTIONS,
  REVIEW_SORT_OPTIONS,
  ReviewFilterParams,
  type CommentProductResponse,
  type ReviewAspect,
  type ReviewReplyStatus,
  type ReviewSentiment,
} from "@/types/admin-review";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

function Choice<T extends string>({
  value,
  label,
  selected,
  onPress,
}: {
  value: T;
  label: string;
  selected: boolean;
  onPress: (value: T) => void;
}) {
  return (
    <Pressable
      onPress={() => onPress(value)}
      className={`rounded-full border px-3 py-2 ${selected ? "bg-brand border-brand" : "bg-surface border-line"
        }`}
    >
      <Text className={`text-xs font-semibold ${selected ? "text-ink-inverse" : "text-ink"}`}>
        {label}
      </Text>
    </Pressable>
  );
}

function Rating({ value }: { value?: number | null }) {
  const rating = Math.max(0, Math.min(5, Math.round(value ?? 0)));
  return (
    <View className="flex-row items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={13}
          color={star <= rating ? "#F59E0B" : "#C9CBD1"}
          fill={star <= rating ? "#F59E0B" : "transparent"}
        />
      ))}
      <Text className="ml-1 text-xs font-bold text-ink">{value ?? "—"}/5</Text>
    </View>
  );
}

function ReviewCard({
  review,
  onDetail,
  onReply,
  onDelete,
}: {
  review: CommentProductResponse;
  onDetail: (review: CommentProductResponse) => void;
  onReply: (review: CommentProductResponse) => void;
  onDelete: (review: CommentProductResponse) => void;
}) {
  const replied = review.feedback === 1;
  return (
    <View className="rounded-2xl border border-line bg-surface p-4 gap-3">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-sm font-bold text-ink" numberOfLines={1}>
            {review.customerName || "Khách hàng ẩn danh"}
          </Text>
          <Text className="text-[11px] text-ink-2">
            {formatReviewDate(review.ngayDanhGia)}
            {review.verified === 1 ? "  •  Đã mua hàng" : ""}
          </Text>
        </View>
        <View className={`rounded-full px-2.5 py-1 ${replied ? "bg-success-soft" : "bg-warn-soft"}`}>
          <Text className={`text-[10px] font-bold ${replied ? "text-success" : "text-warn"}`}>
            {replied ? "Đã phản hồi" : "Chưa phản hồi"}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center justify-between gap-2">
        <Rating value={review.rate} />
        <Text className="flex-1 text-right text-[11px] text-ink-2" numberOfLines={1}>
          {review.productName || `Sản phẩm #${review.idSp ?? "—"}`}
        </Text>
      </View>

      <Text className="text-sm leading-5 text-ink" numberOfLines={4}>
        {review.content || "(Không có nội dung)"}
      </Text>

      {review.img ? (
        <Image source={{ uri: review.img }} className="h-28 w-28 rounded-xl bg-surface-subtle" resizeMode="cover" />
      ) : null}

      {review.feedbackContent ? (
        <View className="rounded-xl bg-surface-subtle p-3 gap-1">
          <Text className="text-[11px] font-bold text-brand">
            Phản hồi của {review.nhanVien || "Quản trị viên"}
          </Text>
          <Text className="text-xs leading-5 text-ink-2" numberOfLines={3}>
            {review.feedbackContent}
          </Text>
        </View>
      ) : null}

      <View className="flex-row items-center gap-2 border-t border-line pt-3">
        <Pressable onPress={() => onDetail(review)} className="flex-1 rounded-xl border border-line py-2.5 items-center">
          <Text className="text-xs font-semibold text-ink">Chi tiết</Text>
        </Pressable>
        <Pressable onPress={() => onReply(review)} className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-brand py-2.5">
          <MessageCircle size={14} color="#FFFFFF" />
          <Text className="text-xs font-semibold text-ink-inverse">{replied ? "Sửa phản hồi" : "Trả lời"}</Text>
        </Pressable>
        <Pressable onPress={() => onDelete(review)} className="h-10 w-10 items-center justify-center rounded-xl border border-danger/30">
          <Trash2 size={16} color="#DC2626" />
        </Pressable>
      </View>
    </View>
  );
}

export default function AdminReviewsScreen() {
  const router = useRouter();
  const { auth, isLoading } = useAuth();
  // Điều hướng từ Dashboard: /comments?aspect=BATTERY&sentiment=NEGATIVE hoặc ?replyStatus=UNREPLIED
  const navParams = useLocalSearchParams<{
    aspect?: string;
    sentiment?: string;
    replyStatus?: string;
    ts?: string;
  }>();

  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [filters, setFilters] = useState<Omit<ReviewFilterParams, "keyword" | "page" | "size">>({
    rating: null,
    aspect: "",
    sentiment: "",
    replyStatus: "",
    productId: null,
    sort: "ngayDanhGia,desc",
  });
  const [reviews, setReviews] = useState<CommentProductResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [detail, setDetail] = useState<CommentProductResponse | null>(null);
  const [replyTarget, setReplyTarget] = useState<CommentProductResponse | null>(null);
  const [replyText, setReplyText] = useState("");
  const [savingReply, setSavingReply] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const aspectRaw = typeof navParams.aspect === "string" ? navParams.aspect.toUpperCase() : "";
    const sentimentRaw = typeof navParams.sentiment === "string" ? navParams.sentiment.toUpperCase() : "";
    const replyRaw = typeof navParams.replyStatus === "string" ? navParams.replyStatus.toUpperCase() : "";
    if (!aspectRaw && !sentimentRaw && !replyRaw) return;

    const aspect = REVIEW_ASPECT_OPTIONS.find((o) => o.value === aspectRaw)?.value ?? "";
    // Backend chỉ áp dụng lọc cảm xúc khi có aspect.
    const sentiment = aspect
      ? (REVIEW_SENTIMENT_OPTIONS.find((o) => o.value && o.value === sentimentRaw)?.value ?? "")
      : "";
    const replyStatus =
      REVIEW_REPLY_OPTIONS.find((o) => o.value && o.value === replyRaw)?.value ?? "";

    setSearchInput("");
    setKeyword("");
    setFilters((current) => ({
      ...current,
      rating: null,
      productId: null,
      aspect: aspect as ReviewAspect | "",
      sentiment: sentiment as ReviewSentiment | "",
      replyStatus: replyStatus as ReviewReplyStatus | "",
    }));
    setPage(0);
  }, [navParams.aspect, navParams.sentiment, navParams.replyStatus, navParams.ts]);

  const sortLabel = useMemo(
    () => REVIEW_SORT_OPTIONS.find((item) => item.value === filters.sort)?.label ?? "Mới nhất",
    [filters.sort]
  );

  const loadReviews = useCallback(async (targetPage = 0, append = false) => {
    if (!auth.isAuthenticated) return;
    if (append) setLoadingMore(true);
    else if (!refreshing) setLoading(true);
    setError(null);

    const result = await getAdminReviewsApi({
      ...filters,
      keyword,
      page: targetPage,
      size: PAGE_SIZE,
    });

    if (append) setLoadingMore(false);
    else {
      setLoading(false);
      setRefreshing(false);
    }

    if (!result.ok) {
      setError(result.error);
      if (!append) setReviews([]);
      return;
    }

    setReviews((current) => {
      if (!append) return result.data.content;
      const seen = new Set(current.map((item) => item.id));
      return [...current, ...result.data.content.filter((item) => !seen.has(item.id))];
    });
    setPage(result.data.page.number);
    setTotalPages(result.data.page.totalPages);
    setTotalElements(result.data.page.totalElements);
  }, [auth.isAuthenticated, filters, keyword, refreshing]);

  useEffect(() => {
    if (!auth.isAuthenticated || isLoading) return;
    void loadReviews(0, false);
  }, [auth.isAuthenticated, isLoading, keyword, filters, reloadKey]); // loadReviews captures current query.

  useFocusEffect(
    useCallback(() => {
      if (auth.isAuthenticated) setReloadKey((value) => value + 1);
    }, [auth.isAuthenticated])
  );

  const refresh = () => {
    setRefreshing(true);
    void loadReviews(0, false);
  };

  const loadMore = () => {
    if (loading || refreshing || loadingMore || error || page + 1 >= totalPages) return;
    void loadReviews(page + 1, true);
  };

  const patchFilters = (patch: Partial<typeof filters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(0);
  };

  const resetFilters = () => {
    setFilters({
      rating: null,
      aspect: "",
      sentiment: "",
      replyStatus: "",
      productId: null,
      sort: "ngayDanhGia,desc",
    });
    setSearchInput("");
    setKeyword("");
  };

  const openReply = (review: CommentProductResponse) => {
    setReplyTarget(review);
    setReplyText(review.feedbackContent || "");
  };

  const saveReply = async () => {
    if (!replyTarget || !replyText.trim()) {
      Alert.alert("Thiếu nội dung", "Vui lòng nhập nội dung phản hồi.");
      return;
    }
    setSavingReply(true);
    const request = { feedbackContent: replyText.trim() };
    const result = replyTarget.feedback === 1
      ? await updateAdminReviewReplyApi(replyTarget.id, request)
      : await replyAdminReviewApi(replyTarget.id, request);
    setSavingReply(false);

    if (!result.ok) {
      Alert.alert("Không thể lưu phản hồi", result.error);
      return;
    }
    setReplyTarget(null);
    setBanner({ type: "success", text: "Đã lưu phản hồi bình luận." });
    setReloadKey((value) => value + 1);
  };

  const confirmDelete = (review: CommentProductResponse) => {
    Alert.alert(
      "Xóa bình luận",
      "Bạn có chắc chắn muốn xóa bình luận này? Thao tác không thể hoàn tác.",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            const result = await deleteAdminReviewApi(review.id);
            if (!result.ok) {
              Alert.alert("Không thể xóa", result.error);
              return;
            }
            setBanner({ type: "success", text: "Đã xóa bình luận." });
            setReloadKey((value) => value + 1);
          },
        },
      ]
    );
  };

  const showDetail = async (review: CommentProductResponse) => {
    const result = await getAdminReviewDetailApi(review.id);
    if (result.ok) setDetail(result.data);
    else Alert.alert("Lỗi", result.error);
  };

  const activeFilterCount = [
    filters.rating != null,
    Boolean(filters.aspect),
    Boolean(filters.sentiment),
    Boolean(filters.replyStatus),
    filters.productId != null,
  ].filter(Boolean).length;

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-canvas items-center justify-center">
        <ActivityIndicator size="large" color="#1E1E24" />
      </SafeAreaView>
    );
  }

  if (!auth.isAuthenticated || !auth.user) {
    return (
      <SafeAreaView className="flex-1 bg-canvas items-center justify-center px-6">
        <Text className="mb-3 text-base font-bold text-ink">Vui lòng đăng nhập tài khoản quản trị</Text>
        <Pressable onPress={() => router.replace("/login" as never)} className="rounded-xl bg-brand px-5 py-3">
          <Text className="font-semibold text-ink-inverse">Đăng nhập</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-canvas">
      <View className="bg-surface border-b border-line px-4 pt-3.5 pb-3 gap-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1 min-w-0">
            <Text className="text-lg font-bold text-ink">Quản lý bình luận</Text>
            <Text className="text-xs text-ink-2 mt-0.5">
              Đánh giá và phản hồi khách hàng            </Text>
          </View>

          <Pressable
            onPress={refresh}
            disabled={isLoading}
            accessibilityRole="button"
            accessibilityLabel="Làm mới danh sách sản phẩm"
            className={cn(
              "min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3 py-2 shrink-0",
              isLoading ? "opacity-55" : "active:opacity-80"
            )}
          >
            <RefreshCw size={14} color="#1E1E24" strokeWidth={2} />
            <Text className="text-xs font-semibold text-ink">Làm mới</Text>
          </Pressable>
        </View>
      </View>

      <View className="gap-3 border-b border-line bg-canvas px-4 py-3">
        <View className="flex-row items-center gap-2 rounded-xl border border-line bg-surface px-3">
          <Search size={17} color="#777985" />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Tìm nội dung, khách hàng, sản phẩm..."
            placeholderTextColor="#8B8D97"
            className="h-11 flex-1 text-sm text-ink"
            returnKeyType="search"
          />
          {searchInput ? (
            <Pressable onPress={() => setSearchInput("")}><X size={16} color="#777985" /></Pressable>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Choice value="all" label="Tất cả" selected={!filters.replyStatus} onPress={() => patchFilters({ replyStatus: "" })} />
          {REVIEW_REPLY_OPTIONS.filter((item) => item.value).map((item) => (
            <Choice
              key={item.value}
              value={item.value}
              label={item.label}
              selected={filters.replyStatus === item.value}
              onPress={(value) => patchFilters({ replyStatus: value as ReviewReplyStatus })}
            />
          ))}
        </ScrollView>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-ink-2">
            <Text className="font-bold text-ink">{totalElements}</Text> bình luận
            {activeFilterCount ? ` • ${activeFilterCount} bộ lọc` : ""}
          </Text>
          <View className="flex-row gap-2">
            <Pressable onPress={() => setFilterOpen(true)} className="flex-row items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2">
              <Filter size={14} color="#25252B" />
              <Text className="text-xs font-semibold text-ink">Lọc{activeFilterCount ? ` (${activeFilterCount})` : ""}</Text>
            </Pressable>
            <Pressable onPress={() => {
              const index = REVIEW_SORT_OPTIONS.findIndex((item) => item.value === filters.sort);
              patchFilters({ sort: REVIEW_SORT_OPTIONS[(index + 1) % REVIEW_SORT_OPTIONS.length].value });
            }} className="flex-row items-center gap-1 rounded-xl border border-line bg-surface px-3 py-2">
              <ArrowUpDown size={14} color="#25252B" />
              <Text className="max-w-28 text-xs font-semibold text-ink" numberOfLines={1}>{sortLabel}</Text>
              <ChevronDown size={13} color="#777985" />
            </Pressable>
          </View>
        </View>
      </View>

      {banner ? (
        <Pressable onPress={() => setBanner(null)} className={`mx-4 mt-3 rounded-xl p-3 ${banner.type === "success" ? "bg-success-soft" : "bg-danger-soft"}`}>
          <Text className={`text-xs font-semibold ${banner.type === "success" ? "text-success" : "text-danger"}`}>{banner.text}</Text>
        </Pressable>
      ) : null}

      {error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="mb-3 text-center text-sm text-danger">{error}</Text>
          <Pressable onPress={() => setReloadKey((value) => value + 1)} className="rounded-xl bg-brand px-4 py-2.5">
            <Text className="text-xs font-semibold text-ink-inverse">Thử lại</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={loading ? [] : reviews}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#1E1E24" />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.35}
          renderItem={({ item }) => (
            <ReviewCard review={item} onDetail={showDetail} onReply={openReply} onDelete={confirmDelete} />
          )}
          ListEmptyComponent={
            loading ? (
              <View className="items-center py-12"><ActivityIndicator size="large" color="#1E1E24" /><Text className="mt-3 text-xs text-ink-2">Đang tải bình luận...</Text></View>
            ) : (
              <View className="items-center py-16">
                <MessageCircle size={34} color="#A0A2AA" />
                <Text className="mt-3 text-sm font-semibold text-ink">Không có bình luận</Text>
                <Text className="mt-1 text-xs text-ink-2">Thử thay đổi từ khóa hoặc bộ lọc.</Text>
                <Pressable onPress={resetFilters} className="mt-4 rounded-xl border border-line bg-surface px-4 py-2.5">
                  <Text className="text-xs font-semibold text-ink">Xóa bộ lọc</Text>
                </Pressable>
              </View>
            )
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator className="py-4" color="#1E1E24" />
            ) : page + 1 < totalPages ? (
              <Text className="py-4 text-center text-xs text-ink-2">
                Cuộn xuống để tải thêm
              </Text>
            ) : undefined
          }
        />
      )}

      {/* Bộ lọc */}
      <Modal visible={filterOpen} transparent animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <View className="flex-1 justify-end bg-black/40">
          <View className="max-h-[88%] rounded-t-3xl bg-surface px-4 pb-8 pt-4">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-base font-bold text-ink">Bộ lọc bình luận</Text>
              <Pressable onPress={() => setFilterOpen(false)}><X size={21} color="#25252B" /></Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text className="mb-2 text-xs font-bold text-ink">Đánh giá</Text>
              <View className="mb-4 flex-row flex-wrap gap-2">
                <Choice value="0" label="Tất cả" selected={filters.rating == null} onPress={() => patchFilters({ rating: null })} />
                {[5, 4, 3, 2, 1].map((rating) => (
                  <Choice key={rating} value={String(rating)} label={`${rating} sao`} selected={filters.rating === rating} onPress={() => patchFilters({ rating })} />
                ))}
              </View>

              <Text className="mb-2 text-xs font-bold text-ink">Khía cạnh</Text>
              <View className="mb-4 flex-row flex-wrap gap-2">
                <Choice value="all" label="Tất cả" selected={!filters.aspect} onPress={() => patchFilters({ aspect: "", sentiment: "" })} />
                {REVIEW_ASPECT_OPTIONS.map((item) => (
                  <Choice key={item.value} value={item.value} label={item.label} selected={filters.aspect === item.value} onPress={(value) => patchFilters({ aspect: value as ReviewAspect })} />
                ))}
              </View>

              <Text className="mb-2 text-xs font-bold text-ink">Cảm xúc của khía cạnh</Text>
              {filters.aspect ? (
                <View className="mb-4 flex-row flex-wrap gap-2">
                  {REVIEW_SENTIMENT_OPTIONS.map((item) => (
                    <Choice
                      key={item.value || "all"}
                      value={item.value || "all"}
                      label={item.label}
                      selected={filters.sentiment === item.value}
                      onPress={(value) => patchFilters({
                        sentiment: value === "all" ? "" : value as ReviewSentiment
                      })}
                    />
                  ))}
                </View>
              ) : (
                <Text className="mb-4 text-xs text-ink-2">
                  Chọn một khía cạnh trước. Backend chỉ áp dụng lọc cảm xúc khi có aspect.
                </Text>
              )}

              <Text className="mb-2 text-xs font-bold text-ink">Trạng thái phản hồi</Text>
              <View className="mb-4 flex-row flex-wrap gap-2">
                {REVIEW_REPLY_OPTIONS.map((item) => (
                  <Choice key={item.value || "all"} value={item.value || "all"} label={item.label} selected={filters.replyStatus === item.value} onPress={(value) => patchFilters({ replyStatus: value === "all" ? "" : value as ReviewReplyStatus })} />
                ))}
              </View>

              {/* <Text className="mb-2 text-xs font-bold text-ink">ID sản phẩm (không bắt buộc)</Text>
              <TextInput
                value={filters.productId == null ? "" : String(filters.productId)}
                onChangeText={(value) => patchFilters({ productId: value.trim() && /^\d+$/.test(value.trim()) ? Number(value.trim()) : null })}
                keyboardType="number-pad"
                placeholder="Nhập productId"
                placeholderTextColor="#8B8D97"
                className="mb-5 h-11 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
              /> */}
            </ScrollView>
            <View className="flex-row gap-2">
              <Pressable onPress={resetFilters} className="flex-1 rounded-xl border border-line py-3 items-center">
                <Text className="text-sm font-semibold text-ink">Đặt lại</Text>
              </Pressable>
              <Pressable onPress={() => setFilterOpen(false)} className="flex-1 rounded-xl bg-brand py-3 items-center">
                <Text className="text-sm font-semibold text-ink-inverse">Áp dụng</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Chi tiết */}
      <Modal visible={!!detail} transparent animationType="slide" onRequestClose={() => setDetail(null)}>
        <View className="flex-1 justify-end bg-black/40">
          <View className="max-h-[88%] rounded-t-3xl bg-surface px-4 pb-8 pt-4">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-base font-bold text-ink">Chi tiết bình luận</Text>
              <Pressable onPress={() => setDetail(null)}><X size={21} color="#25252B" /></Pressable>
            </View>
            {detail ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text className="text-sm font-bold text-ink">{detail.customerName || "Khách hàng ẩn danh"}</Text>
                <Text className="mt-1 text-xs text-ink-2">{detail.customerEmail || "Không có email"} • {detail.customerPhone || "Không có số điện thoại"}</Text>
                <View className="my-3"><Rating value={detail.rate} /></View>
                <Text className="text-xs text-ink-2">Sản phẩm: {detail.productName || `#${detail.idSp ?? "—"}`}</Text>
                <Text className="mt-3 text-sm leading-6 text-ink">{detail.content || "(Không có nội dung)"}</Text>
                {detail.img ? <Image source={{ uri: detail.img }} className="mt-3 h-48 w-full rounded-xl" resizeMode="contain" /> : null}
                <View className="mt-4 rounded-xl bg-canvas p-3 gap-1">
                  <Text className="text-xs font-bold text-ink">Thông tin đánh giá</Text>
                  <Text className="text-xs text-ink-2">Ngày đánh giá: {formatReviewDate(detail.ngayDanhGia)}</Text>
                  <Text className="text-xs text-ink-2">Mã đơn: {detail.orderId ?? "—"} • Biến thể: {detail.variantLabel || "—"}</Text>
                  <Text className="text-xs text-ink-2">Nguồn: {detail.source || "—"} • Hữu ích: {detail.helpfulCount ?? 0}</Text>
                  <Text className="text-xs text-ink-2">Hợp lệ: {detail.isValid == null ? "Chưa xác định" : detail.isValid ? "Có" : "Không"}</Text>
                  {detail.invalidReason ? <Text className="text-xs text-danger">Lý do: {detail.invalidReason}</Text> : null}
                </View>
                <Text className="mb-2 mt-4 text-xs font-bold text-ink">Phân tích cảm xúc theo khía cạnh</Text>
                {(detail.aspectSentiments || []).length ? detail.aspectSentiments?.map((item, index) => (
                  <View key={`${item.aspect}-${index}`} className="mb-2 flex-row items-center justify-between rounded-xl border border-line p-3">
                    <View className="flex-1">
                      <Text className="text-xs font-semibold text-ink">{getAspectLabel(item.aspect)}</Text>
                      <Text className="mt-1 text-[11px] text-ink-2">{getSentimentLabel(item.sentiment)}</Text>
                    </View>
                    <Text className="text-xs font-semibold text-ink">{item.confidence == null ? "—" : `${(item.confidence * 100).toFixed(1)}%`}</Text>
                  </View>
                )) : <Text className="text-xs text-ink-2">Chưa có dữ liệu phân tích.</Text>}
                {detail.feedbackContent ? (
                  <View className="mt-3 rounded-xl bg-success-soft p-3">
                    <Text className="text-xs font-bold text-success">Phản hồi • {detail.nhanVien || "Admin"}</Text>
                    <Text className="mt-1 text-sm text-ink">{detail.feedbackContent}</Text>
                    <Text className="mt-1 text-[11px] text-ink-2">{formatReviewDate(detail.ngayPhanHoi)}</Text>
                  </View>
                ) : null}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Trả lời / sửa phản hồi */}
      <Modal visible={!!replyTarget} transparent animationType="slide" onRequestClose={() => setReplyTarget(null)}>
        <View className="flex-1 justify-end bg-black/40">
          <View className="rounded-t-3xl bg-surface px-4 pb-8 pt-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-bold text-ink">{replyTarget?.feedback === 1 ? "Sửa phản hồi" : "Trả lời bình luận"}</Text>
              <Pressable onPress={() => setReplyTarget(null)}><X size={21} color="#25252B" /></Pressable>
            </View>
            <Text className="mb-2 text-xs text-ink-2" numberOfLines={2}>{replyTarget?.content}</Text>
            <TextInput
              value={replyText}
              onChangeText={setReplyText}
              multiline
              textAlignVertical="top"
              placeholder="Nhập nội dung phản hồi..."
              placeholderTextColor="#8B8D97"
              className="min-h-32 rounded-xl border border-line bg-canvas p-3 text-sm text-ink"
            />
            <Text className="mt-1 text-right text-[11px] text-ink-2">{replyText.length}/255</Text>
            <Pressable
              disabled={savingReply || !replyText.trim()}
              onPress={saveReply}
              className={`mt-3 flex-row items-center justify-center gap-2 rounded-xl py-3 ${savingReply || !replyText.trim() ? "bg-ink-3" : "bg-brand"}`}
            >
              {savingReply ? <ActivityIndicator color="#FFFFFF" /> : <Send size={15} color="#FFFFFF" />}
              <Text className="text-sm font-semibold text-ink-inverse">{savingReply ? "Đang lưu..." : "Lưu phản hồi"}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
