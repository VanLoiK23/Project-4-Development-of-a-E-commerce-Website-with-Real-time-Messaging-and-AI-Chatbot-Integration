import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  Archive,
  ArrowLeft,
  ArrowUpDown,
  Calendar,
  ChevronDown,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  X,
} from "lucide-react-native";
import { AuthAlert } from "@/components/auth";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  AdminOrderCard,
  AdminOrderConfirmModal,
  AdminOrderPickerModal,
  AdminOrderQuickUpdateModal,
  AdminOrderReasonModal,
  type AdminOrderConfirmMode,
  type AdminOrderReasonModalMode,
} from "@/components/admin/orders";
import {
  approveAdminCancelRequestApi,
  archiveAdminOrderApi,
  cancelAdminOrderApi,
  getAdminArchivedOrdersApi,
  getAdminOrdersApi,
  rejectAdminCancelRequestApi,
  restoreAdminOrderApi,
  updateAdminOrderStatusApi,
} from "@/api/admin-orders";
import { useAuth } from "@/context/AuthContext";
import { isActiveAdminUser } from "@/lib/auth-redirect";
import { cn } from "@/lib/utils";
import {
  ADMIN_ORDER_QUICK_TABS,
  ADMIN_ORDER_STATUS_OPTIONS,
  ADMIN_ORDER_SORT_OPTIONS,
  ORDER_TIME_RANGE_OPTIONS,
  getAdminOrderStatusVisual,
  type AdminOrderSortField,
  type AdminOrderSortValue,
  type AdminOrderViewMode,
  type OrderTimeRange,
  type PagedModelMetadata,
  type PhieuXuatResponse,
  type SortDirection,
} from "@/types/admin-order";

const PAGE_SIZE = 10;

export default function AdminOrdersScreen() {
  const router = useRouter();
  const { auth, isAppLoading } = useAuth();
  const isAdminUser =
    auth.isAuthenticated && isActiveAdminUser(auth.user);
  // Điều hướng từ Dashboard: /admin-orders?status=0|-2&ts=...
  const navParams = useLocalSearchParams<{ status?: string; ts?: string }>();

  const [viewMode, setViewMode] = useState<AdminOrderViewMode>("active");

  const [codeCartInput, setCodeCartInput] = useState("");
  const [debouncedCodeCart, setDebouncedCodeCart] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [timeRange, setTimeRange] = useState<OrderTimeRange | "">("");
  const [sortBy, setSortBy] = useState<AdminOrderSortField>("thoiGian");
  const [direction, setDirection] = useState<SortDirection>("desc");
  const [reloadTick, setReloadTick] = useState(0);

  const [orders, setOrders] = useState<PhieuXuatResponse[]>([]);
  const [pageMeta, setPageMeta] = useState<PagedModelMetadata>({
    number: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
  });
  const [archivedCount, setArchivedCount] = useState<number | null>(null);
  const [settledQueryKey, setSettledQueryKey] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [feedbackBanner, setFeedbackBanner] = useState<{
    variant: "success" | "danger";
    title?: string;
    message: string;
  } | null>(null);

  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);
  const [isSortModalOpen, setIsSortModalOpen] = useState(false);
  const [quickUpdateTarget, setQuickUpdateTarget] =
    useState<PhieuXuatResponse | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const [reasonModal, setReasonModal] = useState<{
    visible: boolean;
    mode: AdminOrderReasonModalMode;
    order: PhieuXuatResponse | null;
  }>({
    visible: false,
    mode: "cancel",
    order: null,
  });
  const [isReasonSubmitting, setIsReasonSubmitting] = useState(false);
  const [reasonError, setReasonError] = useState<string | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    visible: boolean;
    mode: AdminOrderConfirmMode;
    order: PhieuXuatResponse | null;
  }>({
    visible: false,
    mode: "archive",
    order: null,
  });
  const [isConfirmSubmitting, setIsConfirmSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const hasMountedOnceRef = useRef(false);

  useEffect(() => {
    const raw = typeof navParams.status === "string" ? navParams.status : "";
    if (!raw) return;
    if (ADMIN_ORDER_STATUS_OPTIONS.some((o) => o.value === raw && raw !== "")) {
      setViewMode("active");
      setStatusFilter(raw);
    }
  }, [navParams.status, navParams.ts]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCodeCart(codeCartInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [codeCartInput]);

  useEffect(() => {
    if (!feedbackBanner) return;
    const timer = setTimeout(() => setFeedbackBanner(null), 4500);
    return () => clearTimeout(timer);
  }, [feedbackBanner]);

  const currentQueryKey =
    !isAppLoading && isAdminUser
      ? `${viewMode}|${debouncedCodeCart}|${statusFilter}|${timeRange}|${sortBy}|${direction}|${reloadTick}`
      : "";

  const isLoading =
    !isAppLoading &&
    isAdminUser &&
    !isRefreshing &&
    settledQueryKey !== currentQueryKey;

  useEffect(() => {
    if (isAppLoading || !isAdminUser || !currentQueryKey) return;

    let cancelled = false;

    async function fetchOrders() {
      const filterPayload = {
        codeCart: debouncedCodeCart || undefined,
        status: statusFilter !== "" ? Number(statusFilter) : null,
        timeRange: timeRange || undefined,
        sortBy,
        direction,
        page: 0,
        size: PAGE_SIZE,
      };

      const res =
        viewMode === "archived"
          ? await getAdminArchivedOrdersApi(filterPayload)
          : await getAdminOrdersApi(filterPayload);

      if (cancelled) return;

      if (res.ok) {
        setOrders(res.data.content);
        setPageMeta(res.data.page);
        setLoadError(null);
        if (
          viewMode === "archived" &&
          !debouncedCodeCart &&
          statusFilter === "" &&
          timeRange === ""
        ) {
          setArchivedCount(res.data.page.totalElements);
        }
      } else {
        setOrders([]);
        setPageMeta({
          number: 0,
          size: PAGE_SIZE,
          totalElements: 0,
          totalPages: 0,
        });
        setLoadError(res.error);
      }

      setSettledQueryKey(currentQueryKey);
      setIsRefreshing(false);
    }

    void fetchOrders();

    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    isAdminUser,
    currentQueryKey,
    viewMode,
    debouncedCodeCart,
    statusFilter,
    timeRange,
    sortBy,
    direction,
  ]);

  useEffect(() => {
    if (isAppLoading || !isAdminUser || viewMode !== "active") return;
    let cancelled = false;

    async function fetchArchivedBadge() {
      const res = await getAdminArchivedOrdersApi({ page: 0, size: 1 });
      if (!cancelled && res.ok) {
        setArchivedCount(res.data.page.totalElements);
      }
    }

    void fetchArchivedBadge();
    return () => {
      cancelled = true;
    };
  }, [isAppLoading, isAdminUser, viewMode, reloadTick]);

  useFocusEffect(
    useCallback(() => {
      if (!hasMountedOnceRef.current) {
        hasMountedOnceRef.current = true;
        return;
      }
      if (isAdminUser) {
        setReloadTick((t) => t + 1);
      }
    }, [isAdminUser])
  );

  const quickTabs = useMemo(
    () =>
      viewMode === "archived"
        ? ADMIN_ORDER_QUICK_TABS.filter((tab) =>
          ["", "4", "-1", "-3"].includes(tab.value)
        )
        : ADMIN_ORDER_QUICK_TABS,
    [viewMode]
  );

  const sortValue = `${sortBy}:${direction}` as AdminOrderSortValue;
  const selectedSortLabel = useMemo(
    () =>
      ADMIN_ORDER_SORT_OPTIONS.find((opt) => opt.value === sortValue)?.label ??
      "Ngày đặt: Mới nhất",
    [sortValue]
  );

  const selectedTimeLabel = useMemo(
    () =>
      ORDER_TIME_RANGE_OPTIONS.find((opt) => opt.value === timeRange)?.label ??
      "Mọi thời gian",
    [timeRange]
  );

  const hasActiveFilters =
    Boolean(debouncedCodeCart) ||
    statusFilter !== "" ||
    timeRange !== "" ||
    sortValue !== "thoiGian:desc";

  const triggerReload = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  const handleRefresh = useCallback(() => {
    if (!isAdminUser) return;
    setIsRefreshing(true);
    setReloadTick((prev) => prev + 1);
  }, [isAdminUser]);

  const handleLoadMore = useCallback(async () => {
    if (
      !isAdminUser ||
      isLoading ||
      isRefreshing ||
      isLoadingMore ||
      loadError ||
      orders.length === 0 ||
      pageMeta.number + 1 >= pageMeta.totalPages
    ) {
      return;
    }

    const nextPage = pageMeta.number + 1;
    setIsLoadingMore(true);

    const filterPayload = {
      codeCart: debouncedCodeCart || undefined,
      status: statusFilter !== "" ? Number(statusFilter) : null,
      timeRange: timeRange || undefined,
      sortBy,
      direction,
      page: nextPage,
      size: PAGE_SIZE,
    };

    const res =
      viewMode === "archived"
        ? await getAdminArchivedOrdersApi(filterPayload)
        : await getAdminOrdersApi(filterPayload);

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
      setPageMeta(res.data.page);
    }
  }, [
    isAdminUser,
    isLoading,
    isRefreshing,
    isLoadingMore,
    loadError,
    orders.length,
    pageMeta.number,
    pageMeta.totalPages,
    debouncedCodeCart,
    statusFilter,
    timeRange,
    sortBy,
    direction,
    viewMode,
  ]);

  const resetFiltersState = () => {
    setCodeCartInput("");
    setDebouncedCodeCart("");
    setStatusFilter("");
    setTimeRange("");
    setSortBy("thoiGian");
    setDirection("desc");
  };

  const handleSwitchViewMode = (nextMode: AdminOrderViewMode) => {
    if (nextMode === viewMode) return;
    setViewMode(nextMode);
    resetFiltersState();
    setFeedbackBanner(null);
  };

  const syncUpdatedOrderInList = (updated: PhieuXuatResponse) => {
    setOrders((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleAdvanceStatus = async (
    order: PhieuXuatResponse,
    nextStatus: number
  ) => {
    if (actionLoadingId !== null) return;

    setActionLoadingId(order.id);
    const res = await updateAdminOrderStatusApi(order.id, nextStatus);
    setActionLoadingId(null);

    if (!res.ok) {
      setQuickUpdateTarget(null);
      setFeedbackBanner({
        variant: "danger",
        title: "Cập nhật trạng thái thất bại",
        message: res.error,
      });
      return;
    }

    setQuickUpdateTarget(null);
    const nextVisual = getAdminOrderStatusVisual(res.data.status);
    syncUpdatedOrderInList(res.data);

    setFeedbackBanner({
      variant: "success",
      title: "Đã cập nhật trạng thái đơn hàng",
      message: `Đơn ${res.data.codeCart || `#${res.data.id}`} đã chuyển sang "${nextVisual.label}".`,
    });
  };

  const handleOpenReasonModal = (
    mode: AdminOrderReasonModalMode,
    order: PhieuXuatResponse
  ) => {
    setReasonError(null);
    setReasonModal({ visible: true, mode, order });
  };

  const handleSubmitReasonModal = async (reason: string) => {
    if (!reasonModal.order || isReasonSubmitting) return;
    const target = reasonModal.order;
    const modeUsed = reasonModal.mode;

    setIsReasonSubmitting(true);
    setReasonError(null);

    const res =
      modeUsed === "cancel"
        ? await cancelAdminOrderApi(target.id, reason)
        : await rejectAdminCancelRequestApi(target.id, reason);

    setIsReasonSubmitting(false);

    if (!res.ok) {
      setReasonError(res.error);
      return;
    }

    setReasonModal({ visible: false, mode: "cancel", order: null });
    syncUpdatedOrderInList(res.data);

    setFeedbackBanner({
      variant: "success",
      title:
        modeUsed === "cancel"
          ? "Đã hủy đơn hàng"
          : "Đã từ chối yêu cầu hủy đơn",
      message:
        modeUsed === "cancel"
          ? `Đơn ${res.data.codeCart || `#${res.data.id}`} đã bị hủy bởi cửa hàng và hoàn tồn kho.`
          : `Đơn ${res.data.codeCart || `#${res.data.id}`} đã quay lại trạng thái "Chờ xác nhận".`,
    });
  };

  const handleOpenConfirmModal = (
    mode: AdminOrderConfirmMode,
    order: PhieuXuatResponse
  ) => {
    setConfirmError(null);
    setConfirmModal({ visible: true, mode, order });
  };

  const handleConfirmModalAction = async () => {
    if (!confirmModal.order || isConfirmSubmitting) return;
    const target = confirmModal.order;
    const mode = confirmModal.mode;

    setIsConfirmSubmitting(true);
    setConfirmError(null);

    const res =
      mode === "approve-cancel"
        ? await approveAdminCancelRequestApi(target.id)
        : mode === "archive"
          ? await archiveAdminOrderApi(target.id)
          : await restoreAdminOrderApi(target.id);

    setIsConfirmSubmitting(false);

    if (!res.ok) {
      setConfirmError(res.error);
      return;
    }

    setConfirmModal({ visible: false, mode: "archive", order: null });

    if (mode === "approve-cancel") {
      syncUpdatedOrderInList(res.data);
      setFeedbackBanner({
        variant: "success",
        title: "Đã duyệt yêu cầu hủy đơn",
        message: `Đơn ${res.data.codeCart || `#${res.data.id}`} đã chuyển sang "Đã hủy đơn" và hoàn tồn kho.`,
      });
      return;
    }

    setOrders((prev) => prev.filter((item) => item.id !== res.data.id));
    setPageMeta((prev) => ({
      ...prev,
      totalElements: Math.max(0, prev.totalElements - 1),
    }));
    setFeedbackBanner({
      variant: "success",
      title:
        mode === "archive"
          ? "Đã lưu trữ đơn hàng"
          : "Đã khôi phục đơn hàng",
      message:
        mode === "archive"
          ? `Đơn ${res.data.codeCart || `#${res.data.id}`} đã được chuyển vào Đơn hàng đã lưu trữ.`
          : `Đơn ${res.data.codeCart || `#${res.data.id}`} đã quay lại danh sách đơn hàng hoạt động.`,
    });
    triggerReload();
  };

  const handleViewDetail = (orderId: number) => {
    router.push({
      pathname: "/admin-orders/[id]",
      params: {
        id: String(orderId),
        mode: viewMode,
      },
    });
  };


  return (
    <View className="flex-1 bg-canvas">
      <View className="bg-surface border-b border-line px-4 pt-3.5 pb-3 gap-3">
        <View className="gap-1">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="text-lg font-bold text-ink">
              {viewMode === "archived"
                ? "Đơn hàng đã lưu trữ"
                : "Quản lý đơn hàng"}
            </Text>
            {viewMode === "archived" ? (
              <View className="flex-row items-center gap-1 rounded-full border border-warn/35 bg-warn-soft px-2.5 py-0.5">
                <Archive size={11} color="#B45309" strokeWidth={2.2} />
                <Text className="text-[11px] font-semibold text-warn">
                  Kho lưu trữ
                </Text>
              </View>
            ) : null}
          </View>

          <Text className="text-xs text-ink-2 leading-4">
            {viewMode === "archived"
              ? "Xem lại các đơn hàng đã hoàn tất hoặc đã hủy được lưu trữ, xuất Word hoặc khôi phục."
              : "Theo dõi đơn đặt hàng, duyệt xử lý, cập nhật giao vận và xử lý yêu cầu hủy."}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          {viewMode === "active" ? (
            <Pressable
              onPress={() => handleSwitchViewMode("archived")}
              accessibilityRole="button"
              className="flex-1 min-h-[40px] flex-row items-center justify-center gap-2 rounded-xl border border-warn/40 bg-warn-soft/50 px-3 py-2 active:opacity-80"
            >
              <Archive size={15} color="#B45309" strokeWidth={2} />
              <Text className="text-xs font-semibold text-ink" numberOfLines={1}>
                Đơn hàng đã lưu trữ
              </Text>
              {archivedCount !== null ? (
                <View className="min-w-[22px] h-[20px] px-1.5 rounded-full bg-surface border border-line items-center justify-center">
                  <Text className="font-mono text-[11px] font-bold text-ink">
                    {archivedCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ) : (
            <Pressable
              onPress={() => handleSwitchViewMode("active")}
              accessibilityRole="button"
              className="flex-1 min-h-[40px] flex-row items-center justify-center gap-2 rounded-xl bg-brand px-3 py-2 active:bg-brand-hover"
            >
              <ArrowLeft size={15} color="#FFFFFF" strokeWidth={2.2} />
              <Text className="text-xs font-semibold text-ink-inverse">
                Quay lại đơn hàng chính
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleRefresh}
            disabled={isLoading || isRefreshing}
            accessibilityRole="button"
            accessibilityLabel="Làm mới danh sách đơn hàng"
            className={cn(
              "min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3.5 py-2",
              isLoading || isRefreshing ? "opacity-55" : "active:opacity-80"
            )}
          >
            <RefreshCw size={15} color="#1E1E24" strokeWidth={2} />
            <Text className="text-xs font-semibold text-ink">Làm mới</Text>
          </Pressable>
        </View>

        <View className="relative justify-center">
          <View className="absolute left-3.5 z-10">
            <Search size={16} color="#6B6E78" strokeWidth={2} />
          </View>
          <TextInput
            value={codeCartInput}
            onChangeText={setCodeCartInput}
            placeholder="Tìm theo mã đơn (VD: ORD...)"
            placeholderTextColor="#8E9099"
            returnKeyType="search"
            autoCapitalize="characters"
            autoCorrect={false}
            className="h-11 rounded-xl border border-line bg-canvas pl-10 pr-10 text-sm text-ink"
          />
          {codeCartInput ? (
            <Pressable
              onPress={() => {
                setCodeCartInput("");
                setDebouncedCodeCart("");
              }}
              accessibilityRole="button"
              accessibilityLabel="Xóa từ khóa tìm kiếm"
              className="absolute right-2.5 p-1.5 rounded-full active:bg-surface-subtle"
            >
              <X size={15} color="#6B6E78" strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="bg-surface border-b border-line">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingVertical: 10,
            gap: 8,
          }}
        >
          {quickTabs.map((tab) => {
            const isSelected = statusFilter === tab.value;
            const isUrgent = tab.value === "-2" || tab.value === "0";
            return (
              <Pressable
                key={tab.value || "all"}
                onPress={() => setStatusFilter(tab.value)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected }}
                className={cn(
                  "min-h-[34px] rounded-full border px-3.5 py-1.5 items-center justify-center active:opacity-80",
                  isSelected
                    ? "border-brand bg-brand"
                    : isUrgent
                      ? "border-warn/35 bg-warn-soft/55"
                      : "border-line bg-canvas"
                )}
              >
                <Text
                  className={cn(
                    "text-xs font-semibold",
                    isSelected
                      ? "text-ink-inverse"
                      : isUrgent
                        ? "text-warn"
                        : "text-ink-2"
                  )}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View className="bg-canvas px-4 py-2.5 border-b border-line/70 gap-2">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => setIsTimeModalOpen(true)}
            accessibilityRole="button"
            className={cn(
              "flex-row items-center gap-1.5 rounded-xl border px-3 py-2 active:opacity-80",
              timeRange
                ? "border-brand bg-brand/5"
                : "border-line bg-surface"
            )}
          >
            <Calendar size={13} color="#1E1E24" strokeWidth={2} />
            <Text className="text-xs font-semibold text-ink" numberOfLines={1}>
              {selectedTimeLabel}
            </Text>
            <ChevronDown size={13} color="#5A5D68" strokeWidth={2} />
          </Pressable>

          <Pressable
            onPress={() => setIsSortModalOpen(true)}
            accessibilityRole="button"
            className="flex-1 flex-row items-center justify-between gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 active:opacity-80"
          >
            <View className="flex-row items-center gap-1.5 flex-1 min-w-0">
              <ArrowUpDown size={13} color="#1E1E24" strokeWidth={2} />
              <Text className="text-xs font-semibold text-ink" numberOfLines={1}>
                {selectedSortLabel}
              </Text>
            </View>
            <ChevronDown size={13} color="#5A5D68" strokeWidth={2} />
          </Pressable>
        </View>

        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-xs text-ink-2">
            {isLoading ? (
              viewMode === "archived"
                ? "Đang tải đơn hàng đã lưu trữ..."
                : "Đang tải danh sách đơn hàng..."
            ) : (
              <>
                {"Tổng cộng "}
                <Text className="font-bold text-ink">
                  {pageMeta.totalElements}
                </Text>
                {viewMode === "archived"
                  ? " đơn hàng đã lưu trữ"
                  : " đơn hàng đang quản lý"}
              </>
            )}
          </Text>

          {hasActiveFilters ? (
            <Pressable
              onPress={resetFiltersState}
              accessibilityRole="button"
              className="flex-row items-center gap-1 rounded-lg px-2 py-1 active:bg-surface-subtle"
            >
              <RotateCcw size={12} color="#1E1E24" strokeWidth={2.2} />
              <Text className="text-xs font-semibold text-ink">Đặt lại</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {feedbackBanner ? (
        <View className="px-4 pt-3">
          <AuthAlert
            variant={feedbackBanner.variant}
            title={feedbackBanner.title}
          >
            {feedbackBanner.message}
          </AuthAlert>
        </View>
      ) : null}

      <FlatList
        data={isLoading || loadError ? [] : orders}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{
          padding: 16,
          gap: 12,
          flexGrow: 1,
          paddingBottom: 28,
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
        onEndReachedThreshold={0.35}
        renderItem={({ item }) => (
          <AdminOrderCard
            order={item}
            viewMode={viewMode}
            isBusy={actionLoadingId === item.id}
            onViewDetail={handleViewDetail}
            onOpenQuickUpdate={(order) => setQuickUpdateTarget(order)}
            onRequestApproveCancel={(order) =>
              handleOpenConfirmModal("approve-cancel", order)
            }
            onRequestRejectCancel={(order) =>
              handleOpenReasonModal("reject-cancel", order)
            }
            onRequestArchive={(order) =>
              handleOpenConfirmModal("archive", order)
            }
            onRequestRestore={(order) =>
              handleOpenConfirmModal("restore", order)
            }
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <View className="gap-3">
              {[1, 2, 3].map((idx) => (
                <View
                  key={idx}
                  className="rounded-2xl border border-line bg-surface p-4 gap-3"
                >
                  <View className="flex-row items-center justify-between">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-6 w-28 rounded-full" />
                  </View>
                  <Skeleton className="h-4 w-48" />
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
              title={
                viewMode === "archived"
                  ? "Không thể tải đơn hàng đã lưu trữ"
                  : "Không thể tải danh sách đơn hàng"
              }
              message={loadError}
              onRetry={triggerReload}
            />
          ) : (
            <EmptyState
              icon={viewMode === "archived" ? Archive : ShoppingBag}
              title={
                hasActiveFilters
                  ? "Không tìm thấy đơn hàng phù hợp"
                  : viewMode === "archived"
                    ? "Chưa có đơn hàng nào được lưu trữ"
                    : "Chưa có đơn hàng nào"
              }
              description={
                hasActiveFilters
                  ? "Thử thay đổi mã đơn, khoảng thời gian hoặc đặt lại bộ lọc trạng thái."
                  : viewMode === "archived"
                    ? "Các đơn hàng đã hoàn tất hoặc đã hủy được lưu trữ sẽ xuất hiện tại đây."
                    : "Đơn hàng mới từ khách hàng sẽ tự động hiển thị tại đây."
              }
              actionLabel={hasActiveFilters ? "Đặt lại bộ lọc" : undefined}
              onAction={hasActiveFilters ? resetFiltersState : undefined}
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
                {`Đang hiển thị ${orders.length} / ${pageMeta.totalElements} đơn hàng`}
              </Text>
            </View>
          ) : undefined
        }
      />

      <AdminOrderPickerModal
        visible={isTimeModalOpen}
        title="Khoảng thời gian"
        subtitle="Lọc đơn hàng theo thời điểm đặt hàng"
        icon={Calendar}
        selectedValue={timeRange}
        options={ORDER_TIME_RANGE_OPTIONS.map((opt) => ({
          value: opt.value,
          label: opt.label,
        }))}
        onSelect={(val) => setTimeRange(val as OrderTimeRange | "")}
        onClose={() => setIsTimeModalOpen(false)}
      />

      <AdminOrderPickerModal
        visible={isSortModalOpen}
        title="Sắp xếp đơn hàng"
        subtitle="Chọn thứ tự hiển thị danh sách đơn hàng"
        icon={ArrowUpDown}
        selectedValue={sortValue}
        options={ADMIN_ORDER_SORT_OPTIONS.map((opt) => ({
          value: opt.value,
          label: opt.label,
        }))}
        onSelect={(val) => {
          const [nextField, nextDir] = val.split(":") as [
            AdminOrderSortField,
            SortDirection,
          ];
          setSortBy(nextField);
          setDirection(nextDir);
        }}
        onClose={() => setIsSortModalOpen(false)}
      />

      <AdminOrderQuickUpdateModal
        visible={quickUpdateTarget !== null}
        order={quickUpdateTarget}
        isSubmitting={
          quickUpdateTarget !== null &&
          actionLoadingId === quickUpdateTarget.id
        }
        onClose={() => setQuickUpdateTarget(null)}
        onAdvanceStatus={(order, nextStatus) => {
          void handleAdvanceStatus(order, nextStatus);
        }}
        onRequestCancel={(order) => handleOpenReasonModal("cancel", order)}
      />

      <AdminOrderReasonModal
        visible={reasonModal.visible}
        mode={reasonModal.mode}
        order={reasonModal.order}
        isSubmitting={isReasonSubmitting}
        errorMessage={reasonError}
        onClose={() => {
          if (!isReasonSubmitting) {
            setReasonModal({ visible: false, mode: "cancel", order: null });
            setReasonError(null);
          }
        }}
        onConfirm={(reason) => {
          void handleSubmitReasonModal(reason);
        }}
      />

      <AdminOrderConfirmModal
        visible={confirmModal.visible}
        mode={confirmModal.mode}
        order={confirmModal.order}
        isSubmitting={isConfirmSubmitting}
        errorMessage={confirmError}
        onClose={() => {
          if (!isConfirmSubmitting) {
            setConfirmModal({ visible: false, mode: "archive", order: null });
            setConfirmError(null);
          }
        }}
        onConfirm={() => {
          void handleConfirmModalAction();
        }}
      />
    </View>
  );
}
