import React, { useCallback, useRef, useState, type ComponentRef } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { CustomerFooter } from "@/components/layout";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProductsCatalog } from "@/components/product/ProductsCatalog";
import { useCompare } from "@/context/CompareContext";

export function ProductsLoadingFallback() {
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.floor((screenWidth - 32 - 12) / 2);

  return (
    <View className="px-4 py-4 gap-4">
      <View className="flex-row gap-2 items-center">
        <Skeleton className="h-4 w-16 rounded-sm" />
        <Text className="text-ink-3">/</Text>
        <Skeleton className="h-4 w-20 rounded-sm" />
      </View>

      <View className="bg-surface border border-line rounded-2xl p-4 gap-3.5">
        <View className="gap-2">
          <Skeleton className="h-7 w-48 rounded-md" />
          <Skeleton className="h-4 w-72 max-w-full rounded-md" />
        </View>

        <View className="flex-row gap-2 overflow-hidden pt-1">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </View>

        <View className="flex-row gap-2 pt-2 border-t border-line/60">
          <Skeleton className="h-8 w-20 rounded-lg" />
          <Skeleton className="h-8 w-20 rounded-lg" />
          <Skeleton className="h-8 w-20 rounded-lg" />
        </View>
      </View>

      <View className="flex-row flex-wrap justify-between gap-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <View
            key={i}
            style={{ width: cardWidth }}
            className="bg-surface p-3 rounded-xl border border-line gap-2.5"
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
    </View>
  );
}

export default function ProductsScreen() {
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { items: compareItems, isCollapsed: compareCollapsed } = useCompare();

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setRefreshSignal((prev) => prev + 1);
  }, []);

  const handleRefreshDone = useCallback(() => {
    setIsRefreshing(false);
  }, []);

  const handleScrollToTop = useCallback(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  const compareBottomPadding =
    compareItems.length > 0 ? (compareCollapsed ? 64 : 184) : 0;

  return (
    <ScrollView
      ref={scrollViewRef}
      className="flex-1 bg-canvas"
      contentContainerStyle={{ flexGrow: 1, paddingBottom: compareBottomPadding }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor="#1E1E24"
          colors={["#1E1E24"]}
        />
      }
    >
      <View className="flex-1">
        <ProductsCatalog
          refreshSignal={refreshSignal}
          onRefreshDone={handleRefreshDone}
          onScrollToTop={handleScrollToTop}
        />
      </View>

      <CustomerFooter />
    </ScrollView>
  );
}
