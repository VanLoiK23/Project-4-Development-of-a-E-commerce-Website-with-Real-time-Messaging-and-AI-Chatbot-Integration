import React from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { ArrowRight } from "lucide-react-native";
import { useRouter, type Href } from "expo-router";
import { Icon } from "@/components/ui/Icon";
import { Product } from "@/types/product";
import { ProductCard } from "./ProductCard";
import { cn } from "@/lib/utils";

interface RelatedProductsSectionProps {
  products: Product[];
  categoryType?: string;
  brandName?: string;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
}

export function RelatedProductsSection({
  products,
  categoryType,
  brandName,
  isLoading = false,
  error,
  onRetry,
  className,
}: RelatedProductsSectionProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const columns = width >= 1024 ? 4 : width >= 768 ? 3 : 2;

  if (!isLoading && !error && products.length === 0) return null;

  const seeAllUrl = brandName
    ? `/products?brand=${encodeURIComponent(brandName)}`
    : categoryType
      ? `/products?collection=${encodeURIComponent(categoryType)}`
      : "/products";

  return (
    <View className={cn("space-y-5 pt-6", className)}>
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Text className="text-xl font-bold text-ink">
            Sản phẩm tương tự
          </Text>
          <Text className="mt-0.5 text-xs text-ink-3">
            Các dòng máy cùng phân khúc hoặc thương hiệu bạn có thể quan tâm
          </Text>
        </View>
        <Pressable
          onPress={() => router.push(seeAllUrl as Href)}
          accessibilityRole="link"
          className="flex-row items-center gap-1.5"
        >
          <Text className="text-xs font-semibold text-brand">Xem tất cả</Text>
          <Icon icon={ArrowRight} size={16} className="text-brand" />
        </Pressable>
      </View>

      {isLoading ? (
        <View className="items-center gap-3 py-8">
          <ActivityIndicator size="small" color="#A56A00" />
          <Text className="text-sm text-ink-3">
            Đang tải sản phẩm tương tự...
          </Text>
        </View>
      ) : error ? (
        <View className="items-center gap-3 rounded-xl border border-line bg-surface p-5">
          <Text className="text-center text-sm text-danger">{error}</Text>
          {onRetry ? (
            <Pressable
              onPress={onRetry}
              accessibilityRole="button"
              className="rounded-lg bg-brand px-4 py-2"
            >
              <Text className="text-sm font-semibold text-white">Thử lại</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View className="-mx-1.5 flex-row flex-wrap">
          {products.map((product) => (
            <View
              key={product.id}
              style={{
                width: `${100 / columns}%`,
                paddingHorizontal: 6,
                marginBottom: 12,
              }}
            >
              <ProductCard
                product={product}
                onPress={() =>
                  router.push({
                    pathname: "/products/[slug]",
                    params: { slug: product.slug },
                  })
                }
              />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
