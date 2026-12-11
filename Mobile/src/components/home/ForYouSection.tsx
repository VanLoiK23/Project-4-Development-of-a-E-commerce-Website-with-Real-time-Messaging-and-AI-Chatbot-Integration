import React, { memo, useEffect, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { Sparkles } from "lucide-react-native";
import { fetchPersonalizedRecommendations } from "@/api/recommendation";
import { ProductCard } from "@/components/product/ProductCard";
import { ReasonChip } from "@/components/recommendation/ReasonChip";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { Recommendation } from "@/types/home";

export interface ForYouSectionProps {
  recommendations?: Recommendation[];
  profile?: "ready" | "cold";
  loading?: boolean;
  skipClientFetch?: boolean;
  className?: string;
}
const RAIL_CARD_WIDTH = 224;
const EMPTY_RECS: Recommendation[] = [];

function ForYouSectionComponent({
  recommendations = EMPTY_RECS,
  profile = "ready",
  loading = false,
  skipClientFetch = false,
  className = "",
}: ForYouSectionProps) {
  const { auth, isAppLoading } = useAuth();
  const [clientState, setClientState] = useState<{
    userId: string | number | null;
    items: Recommendation[];
  }>({ userId: null, items: [] });

  const isReady = profile === "ready";
  const isEligibleCustomer =
    auth.isAuthenticated && auth.user?.role?.toUpperCase() !== "ADMIN";

  const currentUserId = auth.user?.id ?? "customer";

  const hasFetchedForCurrentUser = clientState.userId === currentUserId;

  const shouldFetchClientRecs =
    !skipClientFetch &&
    !loading &&
    !isAppLoading &&
    isEligibleCustomer &&
    recommendations.length === 0 &&
    !hasFetchedForCurrentUser;

  useEffect(() => {
    if (!shouldFetchClientRecs) return;

    let cancelled = false;
    fetchPersonalizedRecommendations(8).then((res) => {
      if (cancelled) return;
      setClientState({
        userId: currentUserId,
        items: res.ok ? res.data : [],
      });
    });

    return () => {
      cancelled = true;
    };
  }, [shouldFetchClientRecs, currentUserId]);

  const activeRecommendations = !isEligibleCustomer
    ? EMPTY_RECS
    : recommendations.length > 0
      ? recommendations
      : hasFetchedForCurrentUser
        ? clientState.items
        : EMPTY_RECS;

  const isLoading =
    loading || (shouldFetchClientRecs && !hasFetchedForCurrentUser);

  if (!isLoading && activeRecommendations.length === 0) {
    return null;
  }

  return (
    <View className={`px-4 py-2 ${className}`}>
      <View className="bg-surface rounded-2xl border border-line/70 py-3.5 gap-3">
        <View className="px-3 gap-1">
          <View className="flex-row items-center gap-2 flex-wrap">
            <Text className="text-lg font-bold tracking-tight text-ink">
              {isReady ? "Dành cho bạn" : "Được đánh giá cao nhất"}
            </Text>
            {isReady ? (
              <View className="flex-row items-center gap-1 px-2.5 py-0.5 rounded-full bg-ai-soft border border-ai/30">
                <Sparkles size={11} color="#C26D0A" />
                <Text className="text-[11px] font-semibold text-ai-ink">
                  AI Đề xuất
                </Text>
              </View>
            ) : null}
          </View>

          {isReady ? (
            <View className="flex-row items-center flex-wrap">
              <Text className="text-xs text-ink-2">
                Dựa trên các máy bạn đã xem
              </Text>
            </View>
          ) : (
            <Text className="text-xs text-ink-2">
              Xem thêm vài máy để chúng tôi gợi ý đúng ý bạn hơn
            </Text>
          )}
        </View>

        {isLoading ? (
          <FlatList
            data={[1, 2, 3]}
            keyExtractor={(item) => String(item)}
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12 }}
            ItemSeparatorComponent={() => <View className="w-3" />}
            renderItem={() => (
              <View
                style={{ width: RAIL_CARD_WIDTH }}
                className="bg-surface rounded-xl border border-line p-3 gap-3"
              >
                <Skeleton className="w-full aspect-square rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-full" />
              </View>
            )}
          />
        ) : (
          <FlatList
            data={activeRecommendations}
            keyExtractor={(item) => item.product.id}
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={RAIL_CARD_WIDTH + 12}
            snapToAlignment="start"
            contentContainerStyle={{ paddingHorizontal: 12 }}
            ItemSeparatorComponent={() => <View className="w-3" />}
            renderItem={({ item: rec }) => (
              <View style={{ width: RAIL_CARD_WIDTH }} className="gap-1.5">
                <ProductCard
                  product={rec.product}
                  matchPercent={
                    isReady && rec.matchPercent > 0 ? rec.matchPercent : undefined
                  }
                  requestId={rec.requestId}
                  className="flex-1"
                />
                {isReady && rec.reasons.length > 0 ? (
                  <ReasonChip>{rec.reasons[0].text}</ReasonChip>
                ) : null}
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

export const ForYouSection = memo(ForYouSectionComponent);