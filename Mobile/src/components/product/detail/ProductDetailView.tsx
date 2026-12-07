import React, { useState } from "react";
import {
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { ChevronRight, Home } from "lucide-react-native";
import { useRouter } from "expo-router";
import { Icon } from "@/components/ui/Icon";
import { ProductDetailData, ProductVariantDetail } from "@/types/product-detail";
import { Product } from "@/types/product";
import { ProductGallery } from "./ProductGallery";
import { ProductPurchaseInfo } from "./ProductPurchaseInfo";
import { ProductSpecsAccordion } from "./ProductSpecsAccordion";
import { ProductAbsaReviews } from "./ProductAbsaReviews";
import { RelatedProductsSection } from "./RelatedProductsSection";
import { cn } from "@/lib/utils";

export interface ProductDetailViewProps {
  product: ProductDetailData;
  relatedProducts: Product[];
  relatedProductsLoading?: boolean;
  relatedProductsError?: string | null;
  onRetryRelatedProducts?: () => void;
  className?: string;
  onReviewsPress?: () => void;
  onReviewsLayout?: (event: LayoutChangeEvent) => void;
}

export function ProductDetailView({
  product,
  relatedProducts,
  relatedProductsLoading,
  relatedProductsError,
  onRetryRelatedProducts,
  className,
  onReviewsPress,
  onReviewsLayout,
}: ProductDetailViewProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWideLayout = width >= 1024;

  const [selectedVariant, setSelectedVariant] = useState<ProductVariantDetail>(() => {
    if (product.rawVariants && product.rawVariants.length > 0) {
      return product.rawVariants[0];
    }
    return {
      id: `default-${product.id}`,
      maPhienBanSP: 1,
      romLabel: "256 GB",
      ramLabel: "8 GB",
      colorName: "Tiêu chuẩn",
      price: product.price,
      originalPrice: product.originalPrice,
      discountPercent: product.discountPercent,
      stockQuantity: product.stockQuantity ?? 10,
      inStock: product.inStock,
    };
  });

  return (
    <View className={cn("w-full max-w-7xl mx-auto space-y-8 px-4 pb-8", className)}>
      <View className="flex-row items-center flex-wrap gap-1.5 pt-4">
        <Pressable
          onPress={() => router.navigate("/")}
          accessibilityRole="link"
          className="flex-row items-center gap-1"
        >
          <Icon icon={Home} size={14} className="text-ink-3" />
          <Text className="text-xs text-ink-3">Trang chủ</Text>
        </Pressable>
        <Icon icon={ChevronRight} size={13} className="text-line" />
        <Text className="text-xs text-ink-3">Điện thoại</Text>
        {product.brand ? (
          <>
            <Icon icon={ChevronRight} size={13} className="text-line" />
            <Text className="text-xs text-ink-3">{product.brand}</Text>
          </>
        ) : null}
        <Icon icon={ChevronRight} size={13} className="text-line" />
        <Text
          numberOfLines={1}
          className="shrink text-xs font-semibold text-ink"
        >
          {product.name}
        </Text>
      </View>

      <View
        className={cn(
          "items-start gap-8",
          isWideLayout ? "flex-row" : "flex-col",
        )}
      >
        <ProductGallery
          images={product.images}
          productName={product.name}
          brandName={product.brand}
          selectedColorName={selectedVariant.colorName}
          selectedVariantImage={selectedVariant.image}
          className={isWideLayout ? "flex-1" : "w-full"}
        />

        <ProductPurchaseInfo
          product={product}
          selectedVariant={selectedVariant}
          onSelectVariant={setSelectedVariant}
          onReviewsPress={onReviewsPress}
          className={isWideLayout ? "flex-1" : "w-full"}
        />
      </View>

      <View className="border-t border-line/70" />

      <ProductSpecsAccordion
        product={product}
        selectedVariant={selectedVariant}
      />

      <View className="border-t border-line/70" />

      <View onLayout={onReviewsLayout}>
        <ProductAbsaReviews product={product} />
      </View>

      <View className="border-t border-line/70" />

      <RelatedProductsSection
        products={relatedProducts}
        categoryType={product.categoryType}
        brandName={product.brand}
        isLoading={relatedProductsLoading}
        error={relatedProductsError}
        onRetry={onRetryRelatedProducts}
      />
    </View>
  );
}