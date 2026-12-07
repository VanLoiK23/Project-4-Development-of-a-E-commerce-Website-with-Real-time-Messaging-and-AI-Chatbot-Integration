import React, { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowRight,
  ArrowUpDown,
  Filter,
  RotateCcw,
} from "lucide-react-native";
import { fetchProductsPage } from "@/api/products";
import { ActiveFilters, FilterModal } from "@/components/home/FilterModal";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  FILTER_OPTIONS,
  FilterOptions,
  ProductFilterState,
  buildProductQuery,
} from "@/constants/filters";
import { Product } from "@/types/product";

export interface CatalogFilterSectionProps {
  products: Product[];
  filterOptions?: FilterOptions;
  className?: string;
}

type SortKey = "popular" | "newest" | "reviews" | "price_asc" | "price_desc";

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

function toFilterState(
  filters: ActiveFilters,
  sort: SortKey
): ProductFilterState {
  return {
    brands: filters.brands.length > 0 ? filters.brands : undefined,
    pricePresetId: filters.pricePresetId || undefined,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    os: filters.os.length > 0 ? filters.os : undefined,
    ramGb: filters.ramGb.length > 0 ? filters.ramGb : undefined,
    storageGb: filters.storageGb.length > 0 ? filters.storageGb : undefined,
    resolutions:
      filters.resolutions.length > 0 ? filters.resolutions : undefined,
    refreshRates:
      filters.refreshRates.length > 0 ? filters.refreshRates : undefined,
    charging: filters.charging.length > 0 ? filters.charging : undefined,
    quickTags: filters.quickTags.length > 0 ? filters.quickTags : undefined,
    features: filters.features.length > 0 ? filters.features : undefined,
    sort,
    page: 0,
  };
}

function queryToParams(queryString: string): Record<string, string> {
  const params: Record<string, string> = {};
  if (!queryString) return params;
  queryString.split("&").forEach((pair) => {
    const [k, v] = pair.split("=");
    if (k) {
      const key = decodeURIComponent(k);
      const val = decodeURIComponent(v || "");
      params[key] = params[key] ? `${params[key]},${val}` : val;
    }
  });
  return params;
}

export function CatalogFilterSection({
  products: initialProducts,
  filterOptions = FILTER_OPTIONS,
  className = "",
}: CatalogFilterSectionProps) {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [activeFilters, setActiveFilters] =
    useState<ActiveFilters>(INITIAL_FILTERS);
  const [sortKey, setSortKey] = useState<SortKey>("popular");

  const [displayedProducts, setDisplayedProducts] = useState<Product[]>(
    initialProducts.slice(0, 8)
  );
  const [totalElements, setTotalElements] = useState<number>(
    initialProducts.length
  );
  const [isLoading, setIsLoading] = useState(false);

  const isFirstMount = useRef(true);

  const cardWidth = Math.floor((screenWidth - 32 - 24 - 10) / 2);

  useEffect(() => {
    const hasNoCustomFilter =
      activeFilters.brands.length === 0 &&
      !activeFilters.pricePresetId &&
      !activeFilters.minPrice &&
      !activeFilters.maxPrice &&
      activeFilters.os.length === 0 &&
      activeFilters.ramGb.length === 0 &&
      activeFilters.storageGb.length === 0 &&
      activeFilters.resolutions.length === 0 &&
      activeFilters.refreshRates.length === 0 &&
      activeFilters.charging.length === 0 &&
      activeFilters.features.length === 0 &&
      activeFilters.quickTags.length === 0 &&
      sortKey === "popular";

    if (hasNoCustomFilter) {
      setDisplayedProducts(initialProducts.slice(0, 8));
      setTotalElements(initialProducts.length);
    }
  }, [initialProducts, activeFilters, sortKey]);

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
  };

  const handleSortClick = (
    key: "popular" | "newest" | "reviews" | "price"
  ) => {
    if (key === "price") {
      setSortKey((prev) => (prev === "price_asc" ? "price_desc" : "price_asc"));
    } else {
      setSortKey(key);
    }
  };

  const handleResetFilters = () => {
    setActiveFilters(INITIAL_FILTERS);
    setSortKey("popular");
  };

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    const filterState = toFilterState(activeFilters, sortKey);

    fetchProductsPage(filterState)
      .then((res) => {
        if (!isMounted) return;
        if (res.ok) {
          setDisplayedProducts(res.data.products.slice(0, 8));
          setTotalElements(
            res.data.totalElements ?? res.data.products.length
          );
        }
      })
      .catch((err) => {
        console.error("Filter fetch failed:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeFilters, sortKey]);

  const activeCount =
    (activeFilters.collections?.length || 0) +
    activeFilters.brands.length +
    (activeFilters.pricePresetId || activeFilters.minPrice ? 1 : 0) +
    activeFilters.os.length +
    activeFilters.ramGb.length +
    activeFilters.storageGb.length +
    activeFilters.refreshRates.length +
    activeFilters.resolutions.length +
    activeFilters.charging.length +
    activeFilters.features.length +
    activeFilters.quickTags.length;

  const currentQueryString = buildProductQuery(
    toFilterState(activeFilters, sortKey)
  );

  const handleNavigateMore = () => {
    router.push({
      pathname: "/products" as any,
      params: queryToParams(currentQueryString),
    });
  };

  return (
    <View className={`px-4 py-2 ${className}`}>
      <View className="bg-surface rounded-2xl border border-line/70 p-3 gap-3">
        {/* Section Heading & Count */}
        <View className="pb-2.5 border-b border-line gap-1">
          <Text className="text-lg font-bold tracking-tight text-ink">
            Khám phá &amp; Chọn lọc điện thoại
          </Text>
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-xs text-ink-2 flex-1">
              Bộ lọc đa thông số và sắp xếp theo đánh giá thực tế
            </Text>
            <Text className="text-[11px] font-medium text-ink-3">
              <Text className="font-bold text-ink">
                {displayedProducts.length}
              </Text>
              {totalElements > displayedProducts.length
                ? ` / ${totalElements} máy`
                : " máy"}
            </Text>
          </View>
        </View>

        {/* Quick Horizontal Filter Row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, alignItems: "center" }}
        >
          <Pressable
            onPress={() => setIsFilterModalOpen(true)}
            accessibilityRole="button"
            className={`flex-row items-center gap-1.5 h-9 px-3 rounded-full border ${
              activeCount > 0
                ? "bg-brand border-brand"
                : "bg-surface border-line active:bg-surface-subtle"
            }`}
          >
            <Filter
              size={14}
              color={activeCount > 0 ? "#FFFFFF" : "#1E1E24"}
            />
            <Text
              className={`text-xs font-semibold ${
                activeCount > 0 ? "text-ink-inverse" : "text-ink"
              }`}
            >
              Lọc
            </Text>
            {activeCount > 0 ? (
              <View className="w-4 h-4 rounded-full bg-white items-center justify-center ml-0.5">
                <Text className="text-[10px] font-bold text-brand">
                  {activeCount}
                </Text>
              </View>
            ) : null}
          </Pressable>

          {filterOptions.brands.slice(0, 6).map((brand) => {
            const isSelected = activeFilters.brands.includes(brand);
            return (
              <Pressable
                key={brand}
                onPress={() => handleToggleBrand(brand)}
                accessibilityRole="button"
                className={`h-9 px-3 rounded-full border justify-center ${
                  isSelected
                    ? "bg-brand border-brand"
                    : "bg-surface border-line active:bg-surface-subtle"
                }`}
              >
                <Text
                  className={`text-xs ${
                    isSelected
                      ? "text-ink-inverse font-semibold"
                      : "text-ink-2 font-medium"
                  }`}
                >
                  {brand}
                </Text>
              </Pressable>
            );
          })}

          {filterOptions.quickTags.slice(0, 3).map((tag) => {
            const val = String(tag.value);
            const isSelected = activeFilters.quickTags.includes(val);
            return (
              <Pressable
                key={val}
                onPress={() => handleToggleTag(val)}
                accessibilityRole="button"
                className={`h-9 px-3 rounded-full border justify-center ${
                  isSelected
                    ? "bg-brand border-brand"
                    : "bg-surface border-line active:bg-surface-subtle"
                }`}
              >
                <Text
                  className={`text-xs ${
                    isSelected
                      ? "text-ink-inverse font-semibold"
                      : "text-ink-2 font-medium"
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
              className="flex-row items-center gap-1 px-2 h-9"
            >
              <RotateCcw size={13} color="#B91C1C" />
              <Text className="text-xs font-medium text-danger">Xóa lọc</Text>
            </Pressable>
          ) : null}
        </ScrollView>

        {/* Sort Row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, alignItems: "center" }}
        >
          <Text className="text-xs font-semibold text-ink-2 mr-1">
            Sắp xếp:
          </Text>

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
                className={`px-3 py-1.5 rounded-lg border ${
                  active
                    ? "bg-brand border-brand"
                    : "bg-surface border-line active:bg-surface-subtle"
                }`}
              >
                <Text
                  className={`text-xs ${
                    active
                      ? "text-ink-inverse font-semibold"
                      : "text-ink-2 font-medium"
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => handleSortClick("price")}
            className={`flex-row items-center gap-1 px-3 py-1.5 rounded-lg border ${
              sortKey === "price_asc" || sortKey === "price_desc"
                ? "bg-brand border-brand"
                : "bg-surface border-line active:bg-surface-subtle"
            }`}
          >
            <Text
              className={`text-xs ${
                sortKey === "price_asc" || sortKey === "price_desc"
                  ? "text-ink-inverse font-semibold"
                  : "text-ink-2 font-medium"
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
              size={12}
              color={
                sortKey === "price_asc" || sortKey === "price_desc"
                  ? "#FFFFFF"
                  : "#5A5D68"
              }
            />
          </Pressable>
        </ScrollView>

        {/* Product Results Grid (2 columns, max 8 items) */}
        {isLoading ? (
          <View className="flex-row flex-wrap gap-2.5 pt-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <View
                key={i}
                style={{ width: cardWidth }}
                className="bg-surface p-3 rounded-xl border border-line gap-2.5"
              >
                <Skeleton className="aspect-square w-full rounded-lg" />
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-5 w-1/2" />
              </View>
            ))}
          </View>
        ) : displayedProducts.length > 0 ? (
          <View className="flex-row flex-wrap gap-2.5 pt-1">
            {displayedProducts.slice(0, 8).map((product) => (
              <View key={product.id} style={{ width: cardWidth }}>
                <ProductCard product={product} className="flex-1" />
              </View>
            ))}
          </View>
        ) : (
          <EmptyState
            title="Không tìm thấy điện thoại phù hợp"
            description="Hãy thử bỏ chọn một số tiêu chí hoặc xóa toàn bộ bộ lọc để xem lại danh sách sản phẩm."
            actionLabel="Đặt lại bộ lọc"
            onAction={handleResetFilters}
            className="my-2"
          />
        )}

        {/* View More */}
        {displayedProducts.length > 0 ? (
          <View className="items-center pt-2">
            <Pressable
              onPress={handleNavigateMore}
              accessibilityRole="button"
              className="flex-row items-center gap-2 px-5 py-2.5 rounded-xl border border-line bg-surface active:bg-surface-subtle"
            >
              <Text className="text-xs font-semibold text-ink">
                Xem thêm điện thoại
              </Text>
              <ArrowRight size={15} color="#1E1E24" />
            </Pressable>
          </View>
        ) : null}
      </View>

      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        options={filterOptions}
        activeFilters={activeFilters}
        onChange={setActiveFilters}
        onReset={handleResetFilters}
        matchingCount={totalElements}
        showCollection={false}
      />
    </View>
  );
}
