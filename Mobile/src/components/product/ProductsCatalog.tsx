import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  Home,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react-native";
import { Product } from "@/types/product";
import {
  FILTER_OPTIONS,
  FilterOptions,
  FeatureKey,
  ProductFilterState,
} from "@/constants/filters";
import { ProductCard } from "@/components/product/ProductCard";
import { FilterModal, ActiveFilters } from "@/components/home/FilterModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  COLLECTIONS,
  CollectionKey,
  normalizeCollectionKey,
  getCollectionLabel,
  getCollectionMeta,
} from "@/lib/collections";
import { fetchProductsPage } from "@/api/products";

export interface ProductsCatalogProps {
  initialProducts?: Product[];
  filterOptions?: FilterOptions;
  initialCollection?: string;
  initialPage?: number;
  totalPages?: number;
  totalElements?: number;
  refreshSignal?: number;
  onRefreshDone?: () => void;
  onScrollToTop?: () => void;
  className?: string;
}

type SortKey = "popular" | "newest" | "reviews" | "price_asc" | "price_desc";

const FEATURE_KEYS: FeatureKey[] = [
  "has5g",
  "nfc",
  "ois",
  "expandableStorage",
  "headphoneJack",
  "stereoSpeaker",
];

const INITIAL_FILTERS: ActiveFilters = {
  collections: [],
  brands: [],
  pricePresetId: null,
  minPrice: null,
  maxPrice: null,
  os: [],
  ramGb: [],
  storageGb: [],
  resolutions: [],
  refreshRates: [],
  charging: [],
  features: [],
  quickTags: [],
};

function getAllParamValues(
  params: Record<string, string | string[] | undefined>,
  ...keys: string[]
): string[] {
  const values: string[] = [];
  for (const key of keys) {
    const raw = params[key];
    if (Array.isArray(raw)) {
      raw.forEach((item) => {
        if (typeof item === "string" && item.trim().length > 0) {
          values.push(...item.split(","));
        }
      });
    } else if (typeof raw === "string" && raw.trim().length > 0) {
      values.push(...raw.split(","));
    }
  }
  return values.map((v) => v.trim()).filter(Boolean);
}

function getFirstParam(
  params: Record<string, string | string[] | undefined>,
  ...keys: string[]
): string | undefined {
  for (const key of keys) {
    const raw = params[key];
    if (Array.isArray(raw) && raw.length > 0 && raw[0]) {
      return raw[0];
    }
    if (typeof raw === "string" && raw.length > 0) {
      return raw;
    }
  }
  return undefined;
}

function parseParamsState(
  searchParams: Record<string, string | string[] | undefined>,
  initialCollection?: string,
  initialPage = 1
): {
  filters: ActiveFilters;
  keyword: string;
  sort: SortKey;
  page: number;
  previewState: "loading" | "error" | "default";
} {
  const rawCols = getAllParamValues(searchParams, "collection", "category");
  if (rawCols.length === 0 && initialCollection) {
    rawCols.push(...initialCollection.split(",").map((s) => s.trim()).filter(Boolean));
  }

  const initialCols: string[] = [];
  for (const part of rawCols) {
    const normalized = normalizeCollectionKey(part);
    if (normalized && !initialCols.includes(normalized)) {
      initialCols.push(normalized);
    }
  }

  const brands = Array.from(
    new Set(getAllParamValues(searchParams, "brand", "brands"))
  );

  const pricePresetId =
    getFirstParam(searchParams, "pricePreset", "pricePresetId") || null;
  const rawMin = getFirstParam(searchParams, "minPrice", "priceMin");
  const rawMax = getFirstParam(searchParams, "maxPrice", "priceMax");
  const parsedMin = rawMin !== undefined ? Number(rawMin) : NaN;
  const parsedMax = rawMax !== undefined ? Number(rawMax) : NaN;
  const minPrice = !Number.isNaN(parsedMin) ? parsedMin : null;
  const maxPrice = !Number.isNaN(parsedMax) ? parsedMax : null;

  const os = Array.from(new Set(getAllParamValues(searchParams, "os")));
  const ramGb = Array.from(
    new Set(
      getAllParamValues(searchParams, "ramGb", "ram")
        .map(Number)
        .filter((n) => !Number.isNaN(n) && n > 0)
    )
  );
  const storageGb = Array.from(
    new Set(
      getAllParamValues(searchParams, "storageGb", "storage", "rom")
        .map(Number)
        .filter((n) => !Number.isNaN(n) && n > 0)
    )
  );
  const resolutions = Array.from(
    new Set(getAllParamValues(searchParams, "resolutions"))
  );
  const refreshRates = Array.from(
    new Set(
      getAllParamValues(searchParams, "refreshRates")
        .map(Number)
        .filter((n) => !Number.isNaN(n) && n > 0)
    )
  );
  const charging = Array.from(
    new Set(getAllParamValues(searchParams, "charging"))
  );
  const quickTags = Array.from(
    new Set(getAllParamValues(searchParams, "quickTags", "tag"))
  );

  const features: FeatureKey[] = [];
  FEATURE_KEYS.forEach((feat) => {
    if (getFirstParam(searchParams, feat) === "true") {
      features.push(feat);
    }
  });

  const keyword = getFirstParam(searchParams, "keyword")?.trim() || "";

  const rawSort = getFirstParam(searchParams, "sort");
  const sort: SortKey =
    rawSort === "popular" ||
    rawSort === "newest" ||
    rawSort === "reviews" ||
    rawSort === "price_asc" ||
    rawSort === "price_desc"
      ? rawSort
      : "popular";

  const rawPage = Number(getFirstParam(searchParams, "page"));
  const page = !Number.isNaN(rawPage) && rawPage > 0 ? rawPage : initialPage;

  const rawState = getFirstParam(searchParams, "state");
  const previewState: "loading" | "error" | "default" =
    rawState === "loading" || rawState === "error" ? rawState : "default";

  return {
    filters: {
      ...INITIAL_FILTERS,
      collections: initialCols,
      brands,
      pricePresetId,
      minPrice,
      maxPrice,
      os,
      ramGb,
      storageGb,
      resolutions,
      refreshRates,
      charging,
      features,
      quickTags,
    },
    keyword,
    sort,
    page,
    previewState,
  };
}

function toFilterState(
  filters: ActiveFilters,
  keyword: string,
  sort: SortKey,
  page: number
): ProductFilterState {
  return {
    keyword: keyword.trim() || undefined,
    collection:
      filters.collections && filters.collections.length > 0
        ? filters.collections.join(",")
        : undefined,
    brands: filters.brands.length > 0 ? filters.brands : undefined,
    pricePresetId: filters.pricePresetId || undefined,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    os: filters.os.length > 0 ? filters.os : undefined,
    ramGb: filters.ramGb.length > 0 ? filters.ramGb : undefined,
    storageGb: filters.storageGb.length > 0 ? filters.storageGb : undefined,
    resolutions: filters.resolutions.length > 0 ? filters.resolutions : undefined,
    refreshRates:
      filters.refreshRates.length > 0 ? filters.refreshRates : undefined,
    charging: filters.charging.length > 0 ? filters.charging : undefined,
    quickTags: filters.quickTags.length > 0 ? filters.quickTags : undefined,
    features: filters.features.length > 0 ? filters.features : undefined,
    sort,
    page: Math.max(0, page - 1),
  };
}

function formatPriceRangeChip(minPrice: number | null, maxPrice: number | null): string {
  const formatMillions = (val: number) => {
    const m = val / 1e6;
    return Number.isInteger(m) ? `${m}tr` : `${m.toFixed(1).replace(/\.0$/, "")}tr`;
  };
  if (minPrice !== null && maxPrice !== null) {
    return `Giá: ${formatMillions(minPrice)} - ${formatMillions(maxPrice)}`;
  }
  if (minPrice !== null) {
    return `Giá: Từ ${formatMillions(minPrice)}`;
  }
  if (maxPrice !== null) {
    return `Giá: Dưới ${formatMillions(maxPrice)}`;
  }
  return "";
}

function CatalogGridSkeleton() {
  return (
    <View className="flex-row flex-wrap justify-between gap-y-3 pt-1">
      {Array.from({ length: 6 }).map((_, i) => (
        <View
          key={i}
          className="w-[48.5%] bg-surface p-3 rounded-xl border border-line gap-2.5"
        >
          <Skeleton className="aspect-square w-full rounded-lg" />
          <View className="flex-row gap-1.5">
            <Skeleton className="h-4 w-14 rounded-md" />
            <Skeleton className="h-4 w-14 rounded-md" />
          </View>
          <Skeleton className="h-4 w-full rounded-md" />
          <Skeleton className="h-4 w-2/3 rounded-md" />
          <View className="pt-1 flex-row justify-between items-center">
            <Skeleton className="h-5 w-20 rounded-md" />
            <Skeleton className="h-5 w-12 rounded-md" />
          </View>
        </View>
      ))}
    </View>
  );
}

export function ProductsCatalog({
  initialProducts,
  filterOptions = FILTER_OPTIONS,
  initialCollection,
  initialPage = 1,
  totalPages: propTotalPages = 1,
  totalElements: propTotalElements,
  refreshSignal = 0,
  onRefreshDone,
  onScrollToTop,
  className = "",
}: ProductsCatalogProps) {
  const router = useRouter();
  const searchParams = useLocalSearchParams<Record<string, string | string[]>>();

  const paramsSignature = useMemo(() => {
    const entries = Object.entries(searchParams)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return JSON.stringify(entries);
  }, [searchParams]);

  const initialParsed = useMemo(
    () => parseParamsState(searchParams, initialCollection, initialPage),
    []
  );

  const [activeFilters, setActiveFilters] = useState<ActiveFilters>(
    initialParsed.filters
  );
  const [keyword, setKeyword] = useState<string>(initialParsed.keyword);
  const [sortKey, setSortKey] = useState<SortKey>(initialParsed.sort);
  const [currentPage, setCurrentPage] = useState<number>(initialParsed.page);
  const [previewState, setPreviewState] = useState<
    "loading" | "error" | "default"
  >(initialParsed.previewState);

  const hasInitialProducts = initialProducts !== undefined;
  const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
  const [totalPages, setTotalPages] = useState<number>(propTotalPages);
  const [totalElements, setTotalElements] = useState<number>(
    propTotalElements ?? (initialProducts?.length ?? 0)
  );
  const [isLoading, setIsLoading] = useState<boolean>(!hasInitialProducts);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const lastParamsSignatureRef = useRef<string>(paramsSignature);
  const skipInitialFetchRef = useRef<boolean>(hasInitialProducts);
  const lastRefreshSignalRef = useRef<number>(refreshSignal);
  const requestIdRef = useRef<number>(0);

  useEffect(() => {
    if (paramsSignature === lastParamsSignatureRef.current) return;
    lastParamsSignatureRef.current = paramsSignature;

    const parsed = parseParamsState(searchParams, initialCollection, initialPage);
    setActiveFilters(parsed.filters);
    setKeyword(parsed.keyword);
    setSortKey(parsed.sort);
    setCurrentPage(parsed.page);
    setPreviewState(parsed.previewState);
  }, [paramsSignature, searchParams, initialCollection, initialPage]);

  useEffect(() => {
    const isRefresh = refreshSignal !== lastRefreshSignalRef.current;
    lastRefreshSignalRef.current = refreshSignal;

    if (skipInitialFetchRef.current && !isRefresh && retryCounter === 0) {
      skipInitialFetchRef.current = false;
      return;
    }
    skipInitialFetchRef.current = false;

    const reqId = ++requestIdRef.current;
    let isMounted = true;

    if (!isRefresh) {
      setIsLoading(true);
    }
    setErrorMessage(null);

    if (previewState === "loading") {
      if (isRefresh) {
        onRefreshDone?.();
      }
      return () => {
        isMounted = false;
      };
    }

    const filterState = toFilterState(
      activeFilters,
      keyword,
      sortKey,
      currentPage
    );

    fetchProductsPage(filterState, { state: previewState })
      .then((res) => {
        if (!isMounted || reqId !== requestIdRef.current) return;
        if (!res.ok) {
          setErrorMessage(res.error);
          setProducts([]);
          setTotalElements(0);
          setTotalPages(0);
        } else {
          setErrorMessage(null);
          setProducts(res.data.products);
          setTotalElements(res.data.totalElements ?? res.data.products.length);
          setTotalPages(res.data.totalPages ?? 1);
        }
      })
      .catch((err: unknown) => {
        if (!isMounted || reqId !== requestIdRef.current) return;
        console.error("Failed to query products:", err);
        const msg =
          (err as { message?: string })?.message ||
          "Đã có lỗi xảy ra vui lòng thử lại!";
        setErrorMessage(msg);
      })
      .finally(() => {
        if (isRefresh) {
          onRefreshDone?.();
        }
        if (isMounted && reqId === requestIdRef.current) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [
    activeFilters,
    keyword,
    sortKey,
    currentPage,
    previewState,
    refreshSignal,
    retryCounter,
    onRefreshDone,
  ]);

  const handleToggleCollection = (colKey: CollectionKey) => {
    setActiveFilters((prev) => {
      const current = prev.collections || [];
      const exists = current.includes(colKey);
      const updated = exists
        ? current.filter((c) => c !== colKey)
        : [...current, colKey];
      return { ...prev, collections: updated };
    });
    setCurrentPage(1);
  };

  const handleToggleBrand = (brand: string) => {
    setActiveFilters((prev) => {
      const exists = prev.brands.includes(brand);
      return {
        ...prev,
        brands: exists
          ? prev.brands.filter((b) => b !== brand)
          : [...prev.brands, brand],
      };
    });
    setCurrentPage(1);
  };

  const handleToggleTag = (tag: string) => {
    setActiveFilters((prev) => {
      const exists = prev.quickTags.includes(tag);
      return {
        ...prev,
        quickTags: exists
          ? prev.quickTags.filter((t) => t !== tag)
          : [...prev.quickTags, tag],
      };
    });
    setCurrentPage(1);
  };

  const handleSortClick = (
    key: "popular" | "newest" | "reviews" | "price"
  ) => {
    if (key === "price") {
      setSortKey((prev) => (prev === "price_asc" ? "price_desc" : "price_asc"));
    } else {
      setSortKey(key);
    }
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setActiveFilters(INITIAL_FILTERS);
    setKeyword("");
    setSortKey("popular");
    setCurrentPage(1);
    setPreviewState("default");
  };

  const handleRetry = useCallback(() => {
    setPreviewState("default");
    setRetryCounter((c) => c + 1);
  }, []);

  const handleRemoveCollectionChip = (key: string) => {
    setActiveFilters((prev) => ({
      ...prev,
      collections: (prev.collections || []).filter((c) => c !== key),
    }));
    setCurrentPage(1);
  };

  const handleRemoveBrandChip = (brand: string) => {
    setActiveFilters((prev) => ({
      ...prev,
      brands: prev.brands.filter((b) => b !== brand),
    }));
    setCurrentPage(1);
  };

  const handleRemovePriceChip = () => {
    setActiveFilters((prev) => ({
      ...prev,
      pricePresetId: null,
      minPrice: null,
      maxPrice: null,
    }));
    setCurrentPage(1);
  };

  const handleRemoveStringItem = (
    field: "os" | "resolutions" | "charging" | "quickTags",
    val: string
  ) => {
    setActiveFilters((prev) => ({
      ...prev,
      [field]: prev[field].filter((item) => item !== val),
    }));
    setCurrentPage(1);
  };

  const handleRemoveNumberItem = (
    field: "ramGb" | "storageGb" | "refreshRates",
    val: number
  ) => {
    setActiveFilters((prev) => ({
      ...prev,
      [field]: prev[field].filter((item) => item !== val),
    }));
    setCurrentPage(1);
  };

  const handleRemoveFeature = (feat: FeatureKey) => {
    setActiveFilters((prev) => ({
      ...prev,
      features: prev.features.filter((f) => f !== feat),
    }));
    setCurrentPage(1);
  };

  const hasPriceFilter = Boolean(
    activeFilters.pricePresetId ||
      activeFilters.minPrice !== null ||
      activeFilters.maxPrice !== null
  );

  const activeCount =
    (keyword.trim() ? 1 : 0) +
    (activeFilters.collections?.length || 0) +
    activeFilters.brands.length +
    (hasPriceFilter ? 1 : 0) +
    activeFilters.os.length +
    activeFilters.ramGb.length +
    activeFilters.storageGb.length +
    activeFilters.refreshRates.length +
    activeFilters.resolutions.length +
    activeFilters.charging.length +
    activeFilters.features.length +
    activeFilters.quickTags.length;

  const validCurrentPage = Math.min(
    Math.max(1, currentPage),
    Math.max(1, totalPages)
  );

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage) return;
    setCurrentPage(newPage);
    onScrollToTop?.();
  };

  const activeCollectionKey =
    activeFilters.collections && activeFilters.collections.length === 1
      ? activeFilters.collections[0]
      : null;

  const currentCollectionMeta = activeCollectionKey
    ? getCollectionMeta(activeCollectionKey)
    : null;

  const contextTitle = currentCollectionMeta
    ? currentCollectionMeta.label
    : activeFilters.collections && activeFilters.collections.length > 1
      ? "Điện thoại theo bộ sưu tập"
      : "Tất cả điện thoại";

  const contextDescription = currentCollectionMeta
    ? currentCollectionMeta.description
    : "Danh sách điện thoại thông minh chính hãng với đánh giá ABSA thực tế và bộ lọc thông số chuẩn hóa.";

  return (
    <View className={`px-4 py-4 pb-8 gap-4 ${className}`}>
      {/* Breadcrumb Navigation */}
      <View className="flex-row items-center gap-1.5">
        <Pressable
          onPress={() => router.navigate("/")}
          className="flex-row items-center gap-1 py-1 active:opacity-75"
        >
          <Home size={13} color="#6B6E78" strokeWidth={2} />
          <Text className="text-xs text-ink-3">Trang chủ</Text>
        </Pressable>

        <Text className="text-xs text-ink-3">/</Text>

        <Pressable
          onPress={() => {
            if (activeCount > 0) {
              handleResetFilters();
            } else {
              router.navigate("/products");
            }
          }}
          className="py-1 active:opacity-75"
        >
          <Text
            className={`text-xs ${
              !activeCollectionKey ? "font-semibold text-ink" : "text-ink-3"
            }`}
          >
            Điện thoại
          </Text>
        </Pressable>

        {currentCollectionMeta ? (
          <>
            <Text className="text-xs text-ink-3">/</Text>
            <Text
              numberOfLines={1}
              className="text-xs font-semibold text-ink flex-1"
            >
              {currentCollectionMeta.label}
            </Text>
          </>
        ) : null}
      </View>

      <View className="bg-surface border border-line rounded-2xl p-4 gap-3.5">
        <View className="pb-3 border-b border-line gap-1.5">
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-row items-center gap-2 flex-1 flex-wrap">
              <Text className="text-xl font-extrabold tracking-tight text-ink">
                {contextTitle}
              </Text>
              {currentCollectionMeta ? (
                <View className="flex-row items-center gap-1 px-2.5 py-0.5 rounded-full bg-ai-soft border border-ai/20">
                  <Sparkles size={11} color="#7C3A06" strokeWidth={2} />
                  <Text className="text-[11px] font-semibold text-ai-ink">
                    Bộ sưu tập
                  </Text>
                </View>
              ) : null}
            </View>

            <Text className="text-xs font-medium text-ink-3 shrink-0 pt-1">
              Tổng cộng <Text className="font-bold text-ink">{totalElements}</Text>{" "}
              máy
            </Text>
          </View>

          <Text className="text-xs text-ink-2 leading-relaxed">
            {contextDescription}
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ alignItems: "center", gap: 8, paddingRight: 8 }}
        >
          <Pressable
            onPress={() => setIsFilterModalOpen(true)}
            accessibilityRole="button"
            className={`flex-row items-center gap-1.5 h-9 px-3.5 rounded-full border ${
              activeCount > 0
                ? "bg-brand border-brand"
                : "bg-surface border-line active:bg-surface-subtle"
            }`}
          >
            <Filter
              size={14}
              color={activeCount > 0 ? "#FFFFFF" : "#1E1E24"}
              strokeWidth={2}
            />
            <Text
              className={`text-xs font-semibold ${
                activeCount > 0 ? "text-ink-inverse" : "text-ink"
              }`}
            >
              Tất cả bộ lọc
            </Text>
            {activeCount > 0 ? (
              <View className="w-4 h-4 rounded-full bg-white items-center justify-center ml-0.5">
                <Text className="text-[10px] font-bold text-brand">
                  {activeCount}
                </Text>
              </View>
            ) : null}
          </Pressable>

          {COLLECTIONS.map((col) => {
            const isSelected = (activeFilters.collections || []).includes(
              col.key
            );
            return (
              <Pressable
                key={col.key}
                onPress={() => handleToggleCollection(col.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                className={`flex-row items-center gap-1 h-9 px-3.5 rounded-full border ${
                  isSelected
                    ? "bg-brand border-brand"
                    : "bg-surface border-line active:bg-surface-subtle"
                }`}
              >
                {isSelected ? (
                  <Check size={13} color="#FFFFFF" strokeWidth={2.5} />
                ) : null}
                <Text
                  className={`text-xs ${
                    isSelected
                      ? "font-semibold text-ink-inverse"
                      : "font-medium text-ink-2"
                  }`}
                >
                  {col.label}
                </Text>
              </Pressable>
            );
          })}

          <View className="h-5 w-px bg-line mx-0.5" />

          {filterOptions.brands.slice(0, 5).map((brand) => {
            const isSelected = activeFilters.brands.includes(brand);
            return (
              <Pressable
                key={brand}
                onPress={() => handleToggleBrand(brand)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                className={`h-9 px-3.5 rounded-full border items-center justify-center ${
                  isSelected
                    ? "bg-brand border-brand"
                    : "bg-surface border-line active:bg-surface-subtle"
                }`}
              >
                <Text
                  className={`text-xs ${
                    isSelected
                      ? "font-semibold text-ink-inverse"
                      : "font-medium text-ink-2"
                  }`}
                >
                  {brand}
                </Text>
              </Pressable>
            );
          })}

          {filterOptions.quickTags.slice(0, 2).map((tag) => {
            const val = String(tag.value);
            const isSelected = activeFilters.quickTags.includes(val);
            return (
              <Pressable
                key={val}
                onPress={() => handleToggleTag(val)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                className={`h-9 px-3.5 rounded-full border items-center justify-center ${
                  isSelected
                    ? "bg-brand border-brand"
                    : "bg-surface border-line active:bg-surface-subtle"
                }`}
              >
                <Text
                  className={`text-xs ${
                    isSelected
                      ? "font-semibold text-ink-inverse"
                      : "font-medium text-ink-2"
                  }`}
                >
                  {tag.label}
                </Text>
              </Pressable>
            );
          })}

          {activeCount > 0 ? (
            <Pressable
              onPress={handleResetFilters}
              accessibilityRole="button"
              className="flex-row items-center gap-1 h-9 px-2.5 active:opacity-70"
            >
              <RotateCcw size={13} color="#B91C1C" strokeWidth={2} />
              <Text className="text-xs font-medium text-danger">Bỏ chọn</Text>
            </Pressable>
          ) : null}
        </ScrollView>

        <View className="pt-3 border-t border-line/60 gap-2">
          <Text className="text-xs font-semibold text-ink-2">
            Sắp xếp theo:
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexDirection: "row", alignItems: "center", gap: 8 }}
          >
            {(
              [
                { key: "popular", label: "Nổi bật" },
                { key: "reviews", label: "Đánh giá" },
                { key: "newest", label: "Mới" },
              ] as const
            ).map((item) => {
              const active = sortKey === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => handleSortClick(item.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  className={`px-3 py-1.5 rounded-lg border ${
                    active
                      ? "bg-brand border-brand"
                      : "bg-surface border-line active:bg-surface-subtle"
                  }`}
                >
                  <Text
                    className={`text-xs ${
                      active
                        ? "font-semibold text-ink-inverse"
                        : "font-medium text-ink-2"
                    }`}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => handleSortClick("price")}
              accessibilityRole="button"
              accessibilityState={{
                selected: sortKey === "price_asc" || sortKey === "price_desc",
              }}
              className={`flex-row items-center gap-1 px-3 py-1.5 rounded-lg border ${
                sortKey === "price_asc" || sortKey === "price_desc"
                  ? "bg-brand border-brand"
                  : "bg-surface border-line active:bg-surface-subtle"
              }`}
            >
              <Text
                className={`text-xs ${
                  sortKey === "price_asc" || sortKey === "price_desc"
                    ? "font-semibold text-ink-inverse"
                    : "font-medium text-ink-2"
                }`}
              >
                Giá{" "}
                {sortKey === "price_asc"
                  ? "↑"
                  : sortKey === "price_desc"
                    ? "↓"
                    : ""}
              </Text>
              <ArrowUpDown
                size={13}
                color={
                  sortKey === "price_asc" || sortKey === "price_desc"
                    ? "#FFFFFF"
                    : "#5A5D68"
                }
                strokeWidth={2}
              />
            </Pressable>
          </ScrollView>
        </View>

        {activeCount > 0 ? (
          <View className="pt-3 border-t border-line/60 gap-2">
            <Text className="text-xs text-ink-3">Đang lọc:</Text>
            <View className="flex-row flex-wrap items-center gap-1.5">
              {keyword.trim() ? (
                <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line">
                  <Text className="text-xs font-medium text-ink">
                    Từ khóa: {keyword.trim()}
                  </Text>
                  <Pressable
                    onPress={() => {
                      setKeyword("");
                      setCurrentPage(1);
                    }}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel="Bỏ lọc từ khóa"
                  >
                    <X size={12} color="#5A5D68" strokeWidth={2} />
                  </Pressable>
                </View>
              ) : null}

              {(activeFilters.collections || []).map((colKey) => (
                <View
                  key={colKey}
                  className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                >
                  <Text className="text-xs font-medium text-ink">
                    Bộ sưu tập: {getCollectionLabel(colKey)}
                  </Text>
                  <Pressable
                    onPress={() => handleRemoveCollectionChip(colKey)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Bỏ lọc bộ sưu tập ${getCollectionLabel(colKey)}`}
                  >
                    <X size={12} color="#5A5D68" strokeWidth={2} />
                  </Pressable>
                </View>
              ))}

              {activeFilters.brands.map((brand) => (
                <View
                  key={brand}
                  className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                >
                  <Text className="text-xs font-medium text-ink">
                    Hãng: {brand}
                  </Text>
                  <Pressable
                    onPress={() => handleRemoveBrandChip(brand)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Bỏ lọc hãng ${brand}`}
                  >
                    <X size={12} color="#5A5D68" strokeWidth={2} />
                  </Pressable>
                </View>
              ))}

              {hasPriceFilter ? (
                <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line">
                  <Text className="text-xs font-medium text-ink">
                    {activeFilters.pricePresetId
                      ? `Giá: ${
                          filterOptions.pricePresets.find(
                            (p) => p.id === activeFilters.pricePresetId
                          )?.label || ""
                        }`
                      : formatPriceRangeChip(
                          activeFilters.minPrice,
                          activeFilters.maxPrice
                        )}
                  </Text>
                  <Pressable
                    onPress={handleRemovePriceChip}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel="Bỏ lọc khoảng giá"
                  >
                    <X size={12} color="#5A5D68" strokeWidth={2} />
                  </Pressable>
                </View>
              ) : null}

              {activeFilters.os.map((val) => (
                <View
                  key={val}
                  className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                >
                  <Text className="text-xs font-medium text-ink">
                    HĐH: {val === "ios" ? "iPhone (iOS)" : "Android"}
                  </Text>
                  <Pressable
                    onPress={() => handleRemoveStringItem("os", val)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Bỏ lọc HĐH ${val}`}
                  >
                    <X size={12} color="#5A5D68" strokeWidth={2} />
                  </Pressable>
                </View>
              ))}

              {activeFilters.ramGb.map((ram) => (
                <View
                  key={ram}
                  className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                >
                  <Text className="text-xs font-medium text-ink">
                    RAM: {ram} GB
                  </Text>
                  <Pressable
                    onPress={() => handleRemoveNumberItem("ramGb", ram)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Bỏ lọc RAM ${ram} GB`}
                  >
                    <X size={12} color="#5A5D68" strokeWidth={2} />
                  </Pressable>
                </View>
              ))}

              {activeFilters.storageGb.map((rom) => (
                <View
                  key={rom}
                  className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                >
                  <Text className="text-xs font-medium text-ink">
                    Bộ nhớ: {rom >= 1024 ? `${rom / 1024} TB` : `${rom} GB`}
                  </Text>
                  <Pressable
                    onPress={() => handleRemoveNumberItem("storageGb", rom)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Bỏ lọc bộ nhớ ${rom} GB`}
                  >
                    <X size={12} color="#5A5D68" strokeWidth={2} />
                  </Pressable>
                </View>
              ))}

              {activeFilters.resolutions.map((res) => {
                const label =
                  filterOptions.resolutions.find((r) => r.value === res)
                    ?.label || res;
                return (
                  <View
                    key={res}
                    className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                  >
                    <Text className="text-xs font-medium text-ink">
                      Màn hình: {label}
                    </Text>
                    <Pressable
                      onPress={() => handleRemoveStringItem("resolutions", res)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Bỏ lọc màn hình ${label}`}
                    >
                      <X size={12} color="#5A5D68" strokeWidth={2} />
                    </Pressable>
                  </View>
                );
              })}

              {activeFilters.refreshRates.map((rate) => (
                <View
                  key={rate}
                  className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                >
                  <Text className="text-xs font-medium text-ink">
                    Tần số quét: {rate} Hz
                  </Text>
                  <Pressable
                    onPress={() =>
                      handleRemoveNumberItem("refreshRates", rate)
                    }
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Bỏ lọc tần số quét ${rate} Hz`}
                  >
                    <X size={12} color="#5A5D68" strokeWidth={2} />
                  </Pressable>
                </View>
              ))}

              {activeFilters.charging.map((chg) => {
                const label =
                  filterOptions.chargingOptions.find((c) => c.value === chg)
                    ?.label || chg;
                return (
                  <View
                    key={chg}
                    className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                  >
                    <Text className="text-xs font-medium text-ink">
                      {label}
                    </Text>
                    <Pressable
                      onPress={() => handleRemoveStringItem("charging", chg)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Bỏ lọc sạc ${label}`}
                    >
                      <X size={12} color="#5A5D68" strokeWidth={2} />
                    </Pressable>
                  </View>
                );
              })}

              {activeFilters.features.map((feat) => {
                const label =
                  filterOptions.featureToggles.find((f) => f.value === feat)
                    ?.label || feat;
                return (
                  <View
                    key={feat}
                    className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                  >
                    <Text className="text-xs font-medium text-ink">
                      {label}
                    </Text>
                    <Pressable
                      onPress={() => handleRemoveFeature(feat)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Bỏ lọc tính năng ${label}`}
                    >
                      <X size={12} color="#5A5D68" strokeWidth={2} />
                    </Pressable>
                  </View>
                );
              })}

              {activeFilters.quickTags.map((tag) => {
                const label =
                  filterOptions.quickTags.find((t) => t.value === tag)?.label ||
                  tag;
                return (
                  <View
                    key={tag}
                    className="flex-row items-center gap-1 px-2.5 py-1 rounded-md bg-surface-subtle border border-line"
                  >
                    <Text className="text-xs font-medium text-ink">
                      Nhu cầu: {label}
                    </Text>
                    <Pressable
                      onPress={() => handleRemoveStringItem("quickTags", tag)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Bỏ lọc nhu cầu ${label}`}
                    >
                      <X size={12} color="#5A5D68" strokeWidth={2} />
                    </Pressable>
                  </View>
                );
              })}

              <Pressable
                onPress={handleResetFilters}
                accessibilityRole="button"
                className="px-2 py-1 active:opacity-75"
              >
                <Text className="text-xs font-semibold text-danger">
                  Xóa tất cả bộ lọc
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      {/* 4. Product Results / Loading / Error / Empty */}
      {isLoading || previewState === "loading" ? (
        <CatalogGridSkeleton />
      ) : errorMessage ? (
        <ErrorState
          title="Không thể tải danh sách sản phẩm"
          message={errorMessage}
          onRetry={handleRetry}
          className="my-2"
        />
      ) : products.length > 0 ? (
        <View className="gap-5">
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {products.map((product) => (
              <View key={product.id} className="w-[48.5%]">
                <ProductCard product={product} className="flex-1" />
              </View>
            ))}
          </View>

          {/* 5. Pagination Controls */}
          {totalPages > 1 ? (
            <View className="pt-3 border-t border-line items-center gap-3">
              <Text className="text-xs text-ink-3">
                Trang{" "}
                <Text className="font-semibold text-ink">
                  {validCurrentPage}
                </Text>{" "}
                / {totalPages} (Tổng cộng {totalElements} máy)
              </Text>

              <View className="flex-row flex-wrap items-center justify-center gap-1.5">
                <Pressable
                  onPress={() => handlePageChange(validCurrentPage - 1)}
                  disabled={validCurrentPage <= 1}
                  accessibilityRole="button"
                  accessibilityLabel="Trang trước"
                  className={`flex-row items-center gap-1 px-2.5 h-9 rounded-lg border border-line bg-surface ${
                    validCurrentPage <= 1
                      ? "opacity-40"
                      : "active:bg-surface-subtle"
                  }`}
                >
                  <ChevronLeft size={15} color="#1E1E24" strokeWidth={2} />
                  <Text className="text-xs font-medium text-ink-2">Trước</Text>
                </Pressable>

                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pageNum = idx + 1;
                  const isActive = pageNum === validCurrentPage;
                  return (
                    <Pressable
                      key={pageNum}
                      onPress={() => handlePageChange(pageNum)}
                      accessibilityRole="button"
                      accessibilityLabel={`Đến trang ${pageNum}`}
                      accessibilityState={{ selected: isActive }}
                      className={`w-9 h-9 rounded-lg border items-center justify-center ${
                        isActive
                          ? "bg-brand border-brand"
                          : "bg-surface border-line active:bg-surface-subtle"
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          isActive ? "text-ink-inverse" : "text-ink-2"
                        }`}
                      >
                        {pageNum}
                      </Text>
                    </Pressable>
                  );
                })}

                <Pressable
                  onPress={() => handlePageChange(validCurrentPage + 1)}
                  disabled={validCurrentPage >= totalPages}
                  accessibilityRole="button"
                  accessibilityLabel="Trang sau"
                  className={`flex-row items-center gap-1 px-2.5 h-9 rounded-lg border border-line bg-surface ${
                    validCurrentPage >= totalPages
                      ? "opacity-40"
                      : "active:bg-surface-subtle"
                  }`}
                >
                  <Text className="text-xs font-medium text-ink-2">Sau</Text>
                  <ChevronRight size={15} color="#1E1E24" strokeWidth={2} />
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      ) : (
        <View className="bg-surface border border-line rounded-2xl p-6 my-2">
          <EmptyState
            title="Không tìm thấy điện thoại phù hợp"
            description="Hãy thử bỏ chọn một số tiêu chí hoặc xóa toàn bộ bộ lọc để xem lại đầy đủ danh sách sản phẩm."
            actionLabel="Xóa tất cả bộ lọc"
            onAction={handleResetFilters}
          />
        </View>
      )}

      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        options={filterOptions}
        activeFilters={activeFilters}
        onChange={(newFilters) => {
          setActiveFilters(newFilters);
          setCurrentPage(1);
        }}
        onReset={handleResetFilters}
        matchingCount={totalElements}
        showCollection={true}
      />
    </View>
  );
}
