import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { ProductDetailView } from "@/components/product/detail/ProductDetailView";
import { ErrorState } from "@/components/ui/ErrorState";
import { CustomerFooter } from "@/components/layout";
import { getProductBySlug, getRelatedProducts } from "@/api/products";
import { useCompare } from "@/context/CompareContext";
import { ProductDetailData } from "@/types/product-detail";
import { Product } from "@/types/product";

export default function ProductDetailScreen() {
  const { slug, requestId } = useLocalSearchParams<{
    slug?: string | string[];
    requestId?: string | string[];
  }>();
  const slugParam = Array.isArray(slug) ? slug[0] : slug;
  const requestIdParam = Array.isArray(requestId) ? requestId[0] : requestId;
  const router = useRouter();
  const { items: compareItems, isCollapsed: compareCollapsed } = useCompare();

  const compareBottomPadding =
    compareItems.length > 0 ? (compareCollapsed ? 64 : 184) : 0;

  const [product, setProduct] = useState<ProductDetailData | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRelatedLoading, setIsRelatedLoading] = useState(true);
  const [relatedError, setRelatedError] = useState<string | null>(null);
  const [relatedReloadKey, setRelatedReloadKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [reviewsOffset, setReviewsOffset] = useState<number | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);

  const fetchProduct = useCallback(
    async (showLoading = true) => {
      if (!slugParam) {
        setError("Không tìm thấy đường dẫn sản phẩm.");
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (showLoading) setIsLoading(true);
      setError(null);

      try {
        const productData = await getProductBySlug(slugParam);
        setProduct(productData);
        setReviewsOffset(null);
        setRelatedProducts([]);
        setRelatedError(null);
        setIsRelatedLoading(true);
        setRelatedReloadKey((key) => key + 1);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Đã xảy ra lỗi";
        setError(message);
      } finally {
        if (showLoading) setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [slugParam]
  );

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void fetchProduct(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fetchProduct]);

  useEffect(() => {
    if (!product) return;
    let isCancelled = false;
    const currentProduct = product;

    async function loadRelated() {
      try {
        const results = await getRelatedProducts(
          currentProduct.slug,
          currentProduct.brand
        );
        if (!isCancelled) setRelatedProducts(results);
      } catch (relatedLoadError) {
        if (!isCancelled) {
          setRelatedError(
            relatedLoadError instanceof Error
              ? relatedLoadError.message
              : "Không thể tải sản phẩm tương tự."
          );
        }
      } finally {
        if (!isCancelled) setIsRelatedLoading(false);
      }
    }

    void loadRelated();
    return () => {
      isCancelled = true;
    };
  }, [product, relatedReloadKey]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    void fetchProduct(false);
  };

  const handleReviewsPress = () => {
    if (reviewsOffset !== null) {
      scrollRef.current?.scrollTo({ y: reviewsOffset, animated: true });
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#1E1E24"
            colors={["#1E1E24"]}
          />
        }
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: compareBottomPadding,
        }}
      >
        {isLoading ? (
          <View className="flex-1 items-center justify-center py-20 gap-3">
            <ActivityIndicator size="large" color="#A56A00" />
            <Text className="text-sm font-medium text-ink-2">
              Đang tải thông tin sản phẩm...
            </Text>
          </View>
        ) : error ? (
          <View className="flex-1 justify-center px-4 py-12">
            <ErrorState
              title="Không thể tải thông tin sản phẩm"
              message={error}
              onRetry={() => void fetchProduct(true)}
            />
          </View>
        ) : !product ? (
          <View className="flex-1 justify-center px-4 py-12">
            <ErrorState
              title="Sản phẩm không tồn tại"
              message="Không tìm thấy sản phẩm bạn đang tìm kiếm."
              onRetry={() => router.back()}
            />
          </View>
        ) : (
          <ProductDetailView
            key={product.id}
            product={product}
            relatedProducts={relatedProducts}
            relatedProductsLoading={isRelatedLoading}
            relatedProductsError={relatedError}
            recommendationRequestId={requestIdParam ?? null}
            onRetryRelatedProducts={() => {
              setRelatedError(null);
              setIsRelatedLoading(true);
              setRelatedReloadKey((key) => key + 1);
            }}
            onReviewsPress={handleReviewsPress}
            onReviewsLayout={(event) => {
              setReviewsOffset(event.nativeEvent.layout.y);
            }}
          />
        )}
        <CustomerFooter />
      </ScrollView>
    </View>
  );
}
