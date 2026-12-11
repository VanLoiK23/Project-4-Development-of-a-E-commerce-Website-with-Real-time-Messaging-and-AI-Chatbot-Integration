import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  RefreshCw,
  RotateCcw,
  Search,
  Smartphone,
  X,
} from "lucide-react-native";
import { AuthAlert } from "@/components/auth";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  AdminProductCard,
  AdminProductDetailModal,
  AdminProductImportModal,
} from "@/components/admin/products";
import {
  getAdminProductsApi,
  updateAdminProductStatusApi,
} from "@/api/admin-products";
import { useAuth } from "@/context/AuthContext";
import { isActiveAdminUser } from "@/lib/auth-redirect";
import { cn } from "@/lib/utils";
import {
  ADMIN_PRODUCT_STATUS_OPTIONS,
  ADMIN_PRODUCT_STOCK_OPTIONS,
  type AdminProductResponse,
  type PagedModelMetadata,
  type ProductImportResponse,
} from "@/types/admin-product";

const PAGE_SIZE = 10;

export default function AdminProductsScreen() {
  const { auth, isAppLoading } = useAuth();
  const isAdminUser =
    auth.isAuthenticated && isActiveAdminUser(auth.user);

  const navParams = useLocalSearchParams<{
    status?: string;
    keyword?: string;
    lowStock?: string;
    ts?: string;
  }>();
  const [lowStockHint, setLowStockHint] = useState<number | null>(null);
  const [keywordInput, setKeywordInput] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [inStockFilter, setInStockFilter] = useState<string>("");
  const [reloadTick, setReloadTick] = useState(0);

  const [products, setProducts] = useState<AdminProductResponse[]>([]);
  const [pageMeta, setPageMeta] = useState<PagedModelMetadata>({
    number: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
  });
  const [settledQueryKey, setSettledQueryKey] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [statusLoadingId, setStatusLoadingId] = useState<number | null>(null);

  const [feedbackBanner, setFeedbackBanner] = useState<{
    variant: "success" | "danger";
    title?: string;
    message: string;
  } | null>(null);

  const [detailProductId, setDetailProductId] = useState<number | null>(null);
  const [importTarget, setImportTarget] =
    useState<AdminProductResponse | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);

  const hasMountedOnceRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keywordInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  useEffect(() => {
    if (!feedbackBanner) return;
    const timer = setTimeout(() => setFeedbackBanner(null), 4500);
    return () => clearTimeout(timer);
  }, [feedbackBanner]);

  const currentQueryKey =
    !isAppLoading && isAdminUser
      ? `${debouncedKeyword}|${statusFilter}|${inStockFilter}|${reloadTick}`
      : "";

  const isLoading =
    !isAppLoading &&
    isAdminUser &&
    !isRefreshing &&
    settledQueryKey !== currentQueryKey;

  useEffect(() => {
    if (isAppLoading || !isAdminUser || !currentQueryKey) return;

    let cancelled = false;

    async function fetchProducts() {
      const res = await getAdminProductsApi({
        keyword: debouncedKeyword || undefined,
        status: statusFilter !== "" ? Number(statusFilter) : null,
        inStock:
          inStockFilter === "true"
            ? true
            : inStockFilter === "false"
              ? false
              : null,
        trash: "active",
        sort: "newest",
        page: 0,
        size: PAGE_SIZE,
      });

      if (cancelled) return;

      if (res.ok) {
        setProducts(res.data.content);
        setPageMeta(res.data.page);
        setLoadError(null);
      } else {
        setProducts([]);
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

    void fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    isAdminUser,
    currentQueryKey,
    debouncedKeyword,
    statusFilter,
    inStockFilter,
  ]);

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

  const hasActiveFilters =
    Boolean(debouncedKeyword) || statusFilter !== "" || inStockFilter !== "";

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
      products.length === 0 ||
      pageMeta.number + 1 >= pageMeta.totalPages
    ) {
      return;
    }

    const nextPage = pageMeta.number + 1;
    setIsLoadingMore(true);

    const res = await getAdminProductsApi({
      keyword: debouncedKeyword || undefined,
      status: statusFilter !== "" ? Number(statusFilter) : null,
      inStock:
        inStockFilter === "true"
          ? true
          : inStockFilter === "false"
            ? false
            : null,
      trash: "active",
      sort: "newest",
      page: nextPage,
      size: PAGE_SIZE,
    });

    setIsLoadingMore(false);

    if (res.ok) {
      const nextItems = res.data.content || [];
      setProducts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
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
    products.length,
    pageMeta.number,
    pageMeta.totalPages,
    debouncedKeyword,
    statusFilter,
    inStockFilter,
  ]);

  useEffect(() => {
    const status = typeof navParams.status === "string" ? navParams.status : "";
    const keyword = typeof navParams.keyword === "string" ? navParams.keyword : "";
    const low = Number(navParams.lowStock);
    if (!status && !keyword && !Number.isFinite(low)) return;
    setKeywordInput(keyword);
    setStatusFilter(status === "0" || status === "1" ? status : "");
    setInStockFilter("");
    setLowStockHint(Number.isFinite(low) && low >= 0 && navParams.lowStock ? low : null);
  }, [navParams.status, navParams.keyword, navParams.lowStock, navParams.ts]);

  const resetFilters = () => {
    setLowStockHint(null);
    setKeywordInput("");
    setDebouncedKeyword("");
    setStatusFilter("");
    setInStockFilter("");
  };

  const handleToggleStatus = async (product: AdminProductResponse) => {
    if (statusLoadingId !== null) return;

    const prevStatus = product.status === 1 ? 1 : 0;
    const nextStatus: 0 | 1 = prevStatus === 1 ? 0 : 1;

    setStatusLoadingId(product.id);
    // Optimistic switch update
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, status: nextStatus } : p))
    );

    const res = await updateAdminProductStatusApi(product.id, nextStatus);
    setStatusLoadingId(null);

    if (!res.ok) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, status: prevStatus } : p
        )
      );
      setFeedbackBanner({
        variant: "danger",
        title: "Cập nhật trạng thái bán thất bại",
        message: res.error,
      });
      return;
    }

    setFeedbackBanner({
      variant: "success",
      title:
        nextStatus === 1
          ? "Đã bật trạng thái đang bán"
          : "Đã chuyển sang ngừng bán",
      message:
        res.data.message ||
        `${product.name} hiện ở trạng thái ${
          nextStatus === 1 ? "Đang bán" : "Ngừng bán"
        }.`,
    });
  };

  const handleOpenImport = (product: AdminProductResponse) => {
    setImportTarget(product);
    setIsImportOpen(true);
  };

  const handleImportSuccess = (receipt: ProductImportResponse) => {
    setFeedbackBanner({
      variant: "success",
      title: `Đã lập phiếu nhập #${receipt.phieuNhapId}`,
      message: `Đã nhập ${receipt.totalQuantity} máy từ ${receipt.supplierName}. Tồn kho đã được cập nhật.`,
    });
    triggerReload();
  };

  return (
    <View className="flex-1 bg-canvas">
      {/* Header & 3 Filters */}
      <View className="bg-surface border-b border-line px-4 pt-3.5 pb-3 gap-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1 min-w-0">
            <Text className="text-lg font-bold text-ink">Quản lý sản phẩm</Text>
            <Text className="text-xs text-ink-2 mt-0.5">
              Theo dõi trạng thái bán, tồn kho và nhập hàng theo phiên bản.
            </Text>
          </View>

          <Pressable
            onPress={handleRefresh}
            disabled={isLoading || isRefreshing}
            accessibilityRole="button"
            accessibilityLabel="Làm mới danh sách sản phẩm"
            className={cn(
              "min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3 py-2 shrink-0",
              isLoading || isRefreshing ? "opacity-55" : "active:opacity-80"
            )}
          >
            <RefreshCw size={14} color="#1E1E24" strokeWidth={2} />
            <Text className="text-xs font-semibold text-ink">Làm mới</Text>
          </Pressable>
        </View>

        {lowStockHint !== null ? (
          <Pressable
            onPress={() => setLowStockHint(null)}
            accessibilityRole="button"
            className="rounded-xl border border-warn/30 bg-warn-soft px-3 py-2"
          >
            <Text className="text-xs font-semibold text-warn">
              {`Kiểm tra sản phẩm có phiên bản sắp hết kho (≤ ${lowStockHint} máy) — chạm để ẩn`}
            </Text>
          </Pressable>
        ) : null}

        {/* Filter 1: Search by product name or brand */}
        <View className="relative justify-center">
          <View className="absolute left-3.5 z-10">
            <Search size={16} color="#6B6E78" strokeWidth={2} />
          </View>
          <TextInput
            value={keywordInput}
            onChangeText={setKeywordInput}
            placeholder="Tìm theo tên sản phẩm hoặc thương hiệu..."
            placeholderTextColor="#8E9099"
            returnKeyType="search"
            autoCorrect={false}
            className="h-11 rounded-xl border border-line bg-canvas pl-10 pr-10 text-sm text-ink"
          />
          {keywordInput ? (
            <Pressable
              onPress={() => {
                setKeywordInput("");
                setDebouncedKeyword("");
              }}
              accessibilityRole="button"
              accessibilityLabel="Xóa từ khóa tìm kiếm"
              className="absolute right-2.5 p-1.5 rounded-full active:bg-surface-subtle"
            >
              <X size={15} color="#6B6E78" strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        {/* Filter 2: Selling Status + Filter 3: Stock Status */}
        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <Text className="w-[82px] text-[11px] font-semibold text-ink-2 shrink-0">
              Trạng thái:
            </Text>
            <View className="flex-1 flex-row items-center gap-1.5">
              {ADMIN_PRODUCT_STATUS_OPTIONS.map((opt) => {
                const isSelected = statusFilter === opt.value;
                return (
                  <Pressable
                    key={opt.value || "status-all"}
                    onPress={() => setStatusFilter(opt.value)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isSelected }}
                    className={cn(
                      "flex-1 min-h-[32px] rounded-full border px-2 py-1 items-center justify-center active:opacity-80",
                      isSelected
                        ? "border-brand bg-brand"
                        : "border-line bg-canvas"
                    )}
                  >
                    <Text
                      className={cn(
                        "text-[11px] font-semibold",
                        isSelected ? "text-ink-inverse" : "text-ink-2"
                      )}
                      numberOfLines={1}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <Text className="w-[82px] text-[11px] font-semibold text-ink-2 shrink-0">
              Tình trạng kho:
            </Text>
            <View className="flex-1 flex-row items-center gap-1.5">
              {ADMIN_PRODUCT_STOCK_OPTIONS.map((opt) => {
                const isSelected = inStockFilter === opt.value;
                return (
                  <Pressable
                    key={opt.value || "stock-all"}
                    onPress={() => setInStockFilter(opt.value)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isSelected }}
                    className={cn(
                      "flex-1 min-h-[32px] rounded-full border px-2 py-1 items-center justify-center active:opacity-80",
                      isSelected
                        ? "border-brand bg-brand"
                        : "border-line bg-canvas"
                    )}
                  >
                    <Text
                      className={cn(
                        "text-[11px] font-semibold",
                        isSelected ? "text-ink-inverse" : "text-ink-2"
                      )}
                      numberOfLines={1}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </View>

      {/* Total Count Summary & Reset Row */}
      <View className="bg-canvas px-4 py-2.5 border-b border-line/70 flex-row items-center justify-between gap-2">
        <Text className="text-xs text-ink-2">
          {isLoading ? (
            "Đang tải danh sách sản phẩm..."
          ) : (
            <>
              {"Tổng cộng "}
              <Text className="font-bold text-ink">
                {pageMeta.totalElements}
              </Text>
              {" sản phẩm phù hợp"}
            </>
          )}
        </Text>

        {hasActiveFilters ? (
          <Pressable
            onPress={resetFilters}
            accessibilityRole="button"
            className="flex-row items-center gap-1 rounded-lg px-2 py-1 active:bg-surface-subtle"
          >
            <RotateCcw size={12} color="#1E1E24" strokeWidth={2.2} />
            <Text className="text-xs font-semibold text-ink">Đặt lại</Text>
          </Pressable>
        ) : null}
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

      {/* Product Cards FlatList */}
      <FlatList
        data={isLoading || loadError ? [] : products}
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
          <AdminProductCard
            product={item}
            isStatusLoading={statusLoadingId === item.id}
            disableStatusToggle={statusLoadingId !== null}
            onToggleStatus={(prod) => void handleToggleStatus(prod)}
            onViewDetail={(prod) => setDetailProductId(prod.id)}
            onOpenImport={handleOpenImport}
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
                  <View className="flex-row gap-3">
                    <Skeleton className="w-16 h-16 rounded-xl" />
                    <View className="flex-1 gap-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-4 w-24" />
                    </View>
                  </View>
                  <Skeleton className="h-14 w-full rounded-xl" />
                  <View className="flex-row items-center justify-between border-t border-line pt-3">
                    <Skeleton className="h-7 w-28 rounded-full" />
                    <View className="flex-row gap-2">
                      <Skeleton className="h-9 w-24 rounded-xl" />
                      <Skeleton className="h-9 w-24 rounded-xl" />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          ) : loadError ? (
            <ErrorState
              title="Không thể tải danh sách sản phẩm"
              message={loadError}
              onRetry={triggerReload}
            />
          ) : (
            <EmptyState
              icon={Smartphone}
              title={
                hasActiveFilters
                  ? "Không tìm thấy sản phẩm phù hợp"
                  : "Chưa có sản phẩm nào"
              }
              description={
                hasActiveFilters
                  ? "Thử thay đổi từ khóa tìm kiếm, trạng thái bán hoặc tình trạng kho."
                  : "Danh sách sản phẩm quản lý hiện đang trống."
              }
              actionLabel={hasActiveFilters ? "Đặt lại bộ lọc" : undefined}
              onAction={hasActiveFilters ? resetFilters : undefined}
            />
          )
        }
        ListFooterComponent={
          isLoadingMore ? (
            <View className="py-4 flex-row items-center justify-center gap-2">
              <ActivityIndicator size="small" color="#1E1E24" />
              <Text className="text-xs text-ink-2">
                Đang tải thêm sản phẩm...
              </Text>
            </View>
          ) : !isLoading && !loadError && products.length > 0 ? (
            <View className="py-2 items-center">
              <Text className="text-xs text-ink-3">
                {`Đang hiển thị ${products.length} / ${pageMeta.totalElements} sản phẩm`}
              </Text>
            </View>
          ) : undefined
        }
      />

      {/* Product Detail Modal */}
      <AdminProductDetailModal
        productId={detailProductId}
        onClose={() => setDetailProductId(null)}
        onImport={handleOpenImport}
      />

      {/* Product Import Modal */}
      <AdminProductImportModal
        visible={isImportOpen}
        initialProduct={importTarget}
        onClose={() => {
          setIsImportOpen(false);
          setImportTarget(null);
        }}
        onSuccess={handleImportSuccess}
      />
    </View>
  );
}
