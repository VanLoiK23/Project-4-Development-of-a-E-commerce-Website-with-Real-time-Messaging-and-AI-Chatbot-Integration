import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ArrowLeft,
  ArrowUpDown,
  ChevronDown,
  LogIn,
  Package,
  RefreshCw,
  Search,
  X,
} from "lucide-react-native";
import { AuthAlert, AuthButton } from "@/components/auth";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  CancelOrderModal,
  OrderCard,
  OrderReviewModal,
  OrderSortModal,
  OrderStatusTabs,
} from "@/components/orders";
import {
  getAllCustomerOrdersApi,
  getCustomerOrderCountsApi,
  getCustomerOrdersFinishApi,
  getCustomerOrdersNotFinishApi,
} from "@/api/customer-orders";
import { useAuth } from "@/context/AuthContext";
import {
  EMPTY_ORDER_STATUS_COUNTS,
  ORDER_SORT_OPTIONS,
  ORDER_STATUS_TABS,
  type CustomerOrderSummary,
  type OrderSortKey,
  type OrderStatusCounts,
  type OrderStatusFilterKey,
} from "@/types/customer-order";

const PAGE_SIZE = 10;

export default function OrdersScreen() {
  const router = useRouter();
  const { auth, isAppLoading } = useAuth();

  const [activeStatus, setActiveStatus] = useState<OrderStatusFilterKey>("all");
  const [sortKey, setSortKey] = useState<OrderSortKey>("newest");
  const [isSortModalOpen, setIsSortModalOpen] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedCodeCart, setDebouncedCodeCart] = useState("");

  const [orders, setOrders] = useState<CustomerOrderSummary[]>([]);
  const [statusCounts, setStatusCounts] = useState<OrderStatusCounts>(
    EMPTY_ORDER_STATUS_COUNTS
  );
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [settledQueryKey, setSettledQueryKey] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [feedbackBanner, setFeedbackBanner] = useState<{
    variant: "success" | "danger";
    message: string;
  } | null>(null);

  const [cancelOrderTarget, setCancelOrderTarget] =
    useState<CustomerOrderSummary | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    orderId: number;
    orderCode?: string | null;
  } | null>(null);

  const hasMountedOnceRef = useRef(false);

  const selectedSortOption = useMemo(
    () =>
      ORDER_SORT_OPTIONS.find((opt) => opt.key === sortKey) ??
      ORDER_SORT_OPTIONS[0],
    [sortKey]
  );

  const selectedStatusTab = useMemo(
    () =>
      ORDER_STATUS_TABS.find((tab) => tab.key === activeStatus) ??
      ORDER_STATUS_TABS[0],
    [activeStatus]
  );

  // Debounce search input (350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCodeCart(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!feedbackBanner) return;
    const timer = setTimeout(() => {
      setFeedbackBanner(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [feedbackBanner]);

  const loadCounts = useCallback(
    async (codeCart?: string) => {
      if (!auth.isAuthenticated) return;
      const res = await getCustomerOrderCountsApi(codeCart || undefined);
      if (res.ok) {
        setStatusCounts(res.data);
      }
    },
    [auth.isAuthenticated, auth.user?.id]
  );

  const currentQueryKey =
    !isAppLoading && auth.isAuthenticated
      ? `${activeStatus}|${debouncedCodeCart}|${selectedSortOption.sortBy}|${selectedSortOption.direction}|${reloadTick}`
      : "";

  const isLoading =
    !isAppLoading &&
    auth.isAuthenticated &&
    !isRefreshing &&
    settledQueryKey !== currentQueryKey;

  // Load first page + status counts whenever filter/sort/search/reloadTick changes
  useEffect(() => {
    if (isAppLoading || !auth.isAuthenticated || !currentQueryKey) return;

    let cancelled = false;

    async function fetchOrdersAndCounts() {
      const codeFilter = debouncedCodeCart || undefined;

      const listPromise =
        activeStatus === "all"
          ? getAllCustomerOrdersApi({
            codeCart: codeFilter,
            sortBy: selectedSortOption.sortBy,
            direction: selectedSortOption.direction,
            size: 50,
          })
          : activeStatus === "4"
            ? getCustomerOrdersFinishApi({
              codeCart: codeFilter,
              page: 0,
              size: PAGE_SIZE,
              sortBy: selectedSortOption.sortBy,
              direction: selectedSortOption.direction,
            })
            : getCustomerOrdersNotFinishApi({
              status: Number(activeStatus),
              codeCart: codeFilter,
              page: 0,
              size: PAGE_SIZE,
              sortBy: selectedSortOption.sortBy,
              direction: selectedSortOption.direction,
            });

      const [listRes, countsRes] = await Promise.all([
        listPromise,
        getCustomerOrderCountsApi(codeFilter),
      ]);

      if (cancelled) return;

      if (countsRes.ok) {
        setStatusCounts(countsRes.data);
      }

      if (activeStatus === "all") {
        const res = listRes as Awaited<
          ReturnType<typeof getAllCustomerOrdersApi>
        >;
        if (res.ok) {
          setOrders(res.data.orders);
          setTotalElements(res.data.totalElements);
          setTotalPages(1);
          setPage(0);
          setLoadError(null);
        } else {
          setOrders([]);
          setTotalElements(0);
          setTotalPages(0);
          setPage(0);
          setLoadError(res.error);
        }
      } else {
        const res = listRes as Awaited<
          ReturnType<typeof getCustomerOrdersNotFinishApi>
        >;
        if (res.ok) {
          setOrders(res.data.content || []);
          setTotalElements(res.data.totalElements ?? 0);
          setTotalPages(res.data.totalPages ?? 0);
          setPage(0);
          setLoadError(null);
        } else {
          setOrders([]);
          setTotalElements(0);
          setTotalPages(0);
          setPage(0);
          setLoadError(res.error);
        }
      }

      setSettledQueryKey(currentQueryKey);
      setIsRefreshing(false);
    }

    void fetchOrdersAndCounts();

    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    auth.isAuthenticated,
    auth.user?.id,
    currentQueryKey,
    activeStatus,
    debouncedCodeCart,
    selectedSortOption.sortBy,
    selectedSortOption.direction,
  ]);

  useFocusEffect(
    useCallback(() => {
      if (!hasMountedOnceRef.current) {
        hasMountedOnceRef.current = true;
        return;
      }
      if (auth.isAuthenticated) {
        setReloadTick((t) => t + 1);
      }
    }, [auth.isAuthenticated, auth.user?.id])
  );

  const handleRefresh = useCallback(() => {
    if (!auth.isAuthenticated) return;
    setIsRefreshing(true);
    setReloadTick((t) => t + 1);
  }, [auth.isAuthenticated, auth.user?.id]);

  const handleLoadMore = useCallback(async () => {
    if (
      activeStatus === "all" ||
      isLoading ||
      isRefreshing ||
      isLoadingMore ||
      loadError ||
      page + 1 >= totalPages ||
      !auth.isAuthenticated
    ) {
      return;
    }

    const nextPage = page + 1;
    setIsLoadingMore(true);

    const codeFilter = debouncedCodeCart || undefined;
    const res =
      activeStatus === "4"
        ? await getCustomerOrdersFinishApi({
          codeCart: codeFilter,
          page: nextPage,
          size: PAGE_SIZE,
          sortBy: selectedSortOption.sortBy,
          direction: selectedSortOption.direction,
        })
        : await getCustomerOrdersNotFinishApi({
          status: Number(activeStatus),
          codeCart: codeFilter,
          page: nextPage,
          size: PAGE_SIZE,
          sortBy: selectedSortOption.sortBy,
          direction: selectedSortOption.direction,
        });

    setIsLoadingMore(false);

    if (res.ok) {
      const nextItems = res.data.content || [];
      setOrders((prev) => {
        const seen = new Set(prev.map((o) => o.id));
        const merged = [...prev];
        for (const item of nextItems) {
          if (!seen.has(item.id)) {
            merged.push(item);
          }
        }
        return merged;
      });
      setPage(nextPage);
      setTotalPages(res.data.totalPages ?? totalPages);
      setTotalElements(res.data.totalElements ?? totalElements);
    }
  }, [
    activeStatus,
    isLoading,
    isRefreshing,
    isLoadingMore,
    loadError,
    page,
    totalPages,
    totalElements,
    auth.isAuthenticated,
    auth.user?.id,
    debouncedCodeCart,
    selectedSortOption.sortBy,
    selectedSortOption.direction,
  ]);

  const handleStatusSelect = (nextStatus: OrderStatusFilterKey) => {
    if (nextStatus === activeStatus) return;
    setActiveStatus(nextStatus);
    setPage(0);
    setFeedbackBanner(null);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setDebouncedCodeCart("");
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedCodeCart("");
    setActiveStatus("all");
    setSortKey("newest");
  };

  const handleViewDetail = (orderId: number) => {
    router.push({
      pathname: "/orders/[id]" as never,
      params: { id: String(orderId) },
    } as never);
  };

  const handleCancelSuccess = (updatedOrder: CustomerOrderSummary) => {
    setCancelOrderTarget(null);
    setFeedbackBanner({
      variant: "success",
      message: `Đã gửi yêu cầu hủy đơn hàng ${updatedOrder.codeCart || `#${updatedOrder.id}`} thành công.`,
    });
    setReloadTick((t) => t + 1);
  };

  const handleReviewSuccess = (result: {
    orderId: number;
    variantId: number;
    isEdit: boolean;
  }) => {
    setReviewTarget(null);
    setFeedbackBanner({
      variant: "success",
      message: result.isEdit
        ? "Đã cập nhật đánh giá sản phẩm thành công."
        : "Cảm ơn bạn đã gửi đánh giá sản phẩm!",
    });
    void loadCounts(debouncedCodeCart);
  };

  const hasActiveFilters =
    Boolean(debouncedCodeCart) || activeStatus !== "all";

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
      {/* Header */}
      <View className="bg-brand px-4 py-3 flex-row items-center justify-between border-b border-brand-hover">
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          className="flex-row items-center gap-2.5 py-1 pr-3 active:opacity-75"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
          <View>
            <Text className="text-base font-bold text-ink-inverse">
              Quản lý đơn hàng
            </Text>
            <Text className="text-[11px] text-white/65">
              Theo dõi, hủy đơn &amp; đánh giá sản phẩm
            </Text>
          </View>
        </Pressable>

        {auth.isAuthenticated ? (
          <Pressable
            onPress={handleRefresh}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Tải lại danh sách đơn hàng"
            className="w-9 h-9 rounded-lg bg-brand-hover items-center justify-center active:opacity-75"
          >
            <RefreshCw size={17} color="#FFFFFF" strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      {isAppLoading ? (
        <View className="flex-1 p-4 gap-4">
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </View>
      ) : !auth.isAuthenticated || !auth.user ? (
        <View className="flex-1 p-4 justify-center">
          <View className="bg-surface rounded-2xl border border-line p-6 items-center gap-4">
            <View className="w-16 h-16 rounded-full bg-surface-subtle border border-line items-center justify-center">
              <Package size={28} color="#1E1E24" strokeWidth={2} />
            </View>
            <View className="items-center gap-1.5">
              <Text className="text-lg font-bold text-ink text-center">
                Bạn chưa đăng nhập
              </Text>
              <Text className="text-sm text-ink-2 text-center leading-5">
                Đăng nhập để theo dõi trạng thái, xem chi tiết, hủy đơn hoặc
                đánh giá các sản phẩm đã mua.
              </Text>
            </View>
            <AuthButton
              variant="primary"
              onPress={() => router.push("/(auth)/login")}
            >
              <View className="flex-row items-center gap-2">
                <LogIn size={18} color="#FFFFFF" strokeWidth={2} />
                <Text className="text-base font-semibold text-ink-inverse">
                  Đăng nhập ngay
                </Text>
              </View>
            </AuthButton>
          </View>
        </View>
      ) : (
        <View className="flex-1">
          {/* Fixed Search + Status Bar + Sort Bar (outside vertical FlatList to prevent nested ScrollView issues) */}
          <View className="bg-surface border-b border-line px-4 pt-3 pb-2.5">
            <View className="relative justify-center">
              <View className="absolute left-3.5 z-10">
                <Search size={16} color="#6B6E78" strokeWidth={2} />
              </View>
              <TextInput
                value={searchInput}
                onChangeText={setSearchInput}
                placeholder="Tìm theo mã đơn hàng (VD: ORD...)"
                placeholderTextColor="#8E9099"
                returnKeyType="search"
                autoCapitalize="characters"
                autoCorrect={false}
                className="h-11 rounded-xl border border-line bg-canvas pl-10 pr-10 text-sm text-ink"
              />
              {searchInput ? (
                <Pressable
                  onPress={handleClearSearch}
                  accessibilityRole="button"
                  accessibilityLabel="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 p-1.5 rounded-full active:bg-surface-subtle"
                >
                  <X size={15} color="#6B6E78" strokeWidth={2} />
                </Pressable>
              ) : null}
            </View>
          </View>

          <OrderStatusTabs
            activeStatus={activeStatus}
            counts={statusCounts}
            onSelect={handleStatusSelect}
          />

          {/* Sort & Summary Bar */}
          <View className="flex-row items-center justify-between gap-2 bg-canvas px-4 py-2.5 border-b border-line/70">
            <View className="flex-1 min-w-0">
              <Text className="text-xs text-ink-2" numberOfLines={1}>
                <Text className="font-semibold text-ink">
                  {selectedStatusTab.label}
                </Text>
                {!isLoading ? ` • ${totalElements} đơn` : ""}
              </Text>
            </View>

            <Pressable
              onPress={() => setIsSortModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`Chọn sắp xếp đơn hàng: ${selectedSortOption.label}`}
              className="flex-row items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 active:bg-surface-subtle"
            >
              <ArrowUpDown size={14} color="#1E1E24" strokeWidth={2} />
              <Text className="text-xs font-semibold text-ink">
                Sắp xếp: {selectedSortOption.label}
              </Text>
              <ChevronDown size={14} color="#5A5D68" strokeWidth={2} />
            </Pressable>
          </View>

          {feedbackBanner ? (
            <View className="px-4 pt-3">
              <AuthAlert
                variant={
                  feedbackBanner.variant === "success" ? "success" : "danger"
                }
              >
                {feedbackBanner.message}
              </AuthAlert>
            </View>
          ) : null}

          {/* Main Orders FlatList */}
          <FlatList
            data={isLoading || loadError ? [] : orders}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{
              padding: 16,
              gap: 12,
              flexGrow: 1,
            }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor="#1E1E24"
              />
            }
            onEndReached={() => void handleLoadMore()}
            onEndReachedThreshold={0.3}
            renderItem={({ item }) => (
              <OrderCard
                order={item}
                onViewDetail={handleViewDetail}
                onCancelOrder={(order) => setCancelOrderTarget(order)}
                onReviewOrder={(order) => {
                  if (order.status !== 4) return;
                  setReviewTarget({
                    orderId: order.id,
                    orderCode: order.codeCart,
                  });
                }}
              />
            )}
            ListEmptyComponent={
              isLoading ? (
                <View className="gap-3.5">
                  {[1, 2, 3].map((idx) => (
                    <View
                      key={idx}
                      className="rounded-2xl border border-line bg-surface p-4 gap-3"
                    >
                      <View className="flex-row items-center justify-between">
                        <Skeleton className="h-5 w-36" />
                        <Skeleton className="h-6 w-28 rounded-full" />
                      </View>
                      <Skeleton className="h-4 w-52" />
                      <Skeleton className="h-4 w-40" />
                      <View className="flex-row items-center justify-between border-t border-line pt-3">
                        <Skeleton className="h-5 w-28" />
                        <Skeleton className="h-9 w-28 rounded-xl" />
                      </View>
                    </View>
                  ))}
                </View>
              ) : loadError ? (
                <ErrorState
                  title="Không thể tải danh sách đơn hàng"
                  message={loadError}
                  onRetry={() => setReloadTick((t) => t + 1)}
                />
              ) : (
                <EmptyState
                  icon={Package}
                  title={
                    hasActiveFilters
                      ? "Không tìm thấy đơn hàng phù hợp"
                      : "Bạn chưa có đơn hàng nào"
                  }
                  description={
                    hasActiveFilters
                      ? "Thử thay đổi từ khóa mã đơn hàng hoặc chọn trạng thái khác."
                      : "Khi bạn đặt mua sản phẩm tại Phone Store, đơn hàng sẽ xuất hiện tại đây."
                  }
                  actionLabel={
                    hasActiveFilters ? "Xóa bộ lọc" : "Khám phá sản phẩm"
                  }
                  onAction={
                    hasActiveFilters
                      ? handleResetFilters
                      : () => router.replace("/(tabs)/products")
                  }
                />
              )
            }
            ListFooterComponent={
              isLoadingMore ? (
                <View className="py-4 flex-row items-center justify-center gap-2">
                  <ActivityIndicator size="small" color="#1E1E24" />
                  <Text className="text-xs text-ink-2">
                    Đang tải thêm đơn hàng...
                  </Text>
                </View>
              ) : !isLoading && !loadError && orders.length > 0 ? (
                <View className="py-2 items-center">
                  <Text className="text-xs text-ink-3">
                    Đang hiển thị {orders.length} / {totalElements} đơn hàng
                  </Text>
                </View>
              ) : undefined
            }
          />
        </View>
      )}

      <OrderSortModal
        visible={isSortModalOpen}
        selectedSort={sortKey}
        onSelect={(nextSort) => {
          setSortKey(nextSort);
          setPage(0);
        }}
        onClose={() => setIsSortModalOpen(false)}
      />

      <CancelOrderModal
        visible={cancelOrderTarget !== null}
        order={cancelOrderTarget}
        onClose={() => setCancelOrderTarget(null)}
        onSuccess={handleCancelSuccess}
      />

      <OrderReviewModal
        visible={reviewTarget !== null}
        orderId={reviewTarget?.orderId ?? null}
        orderCode={reviewTarget?.orderCode}
        onClose={() => setReviewTarget(null)}
        onSuccess={handleReviewSuccess}
      />
    </SafeAreaView>
  );
}
