import React from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { ProductCard } from "@/components/product/ProductCard";
import { ReasonChip } from "@/components/recommendation/ReasonChip";
import { Skeleton } from "@/components/ui/Skeleton";
import { Recommendation } from "@/types/home";

export interface ForYouSectionProps {
  recommendations: Recommendation[];
  profile?: "ready" | "cold";
  loading?: boolean;
  className?: string;
}

const RAIL_CARD_WIDTH = 224;

export function ForYouSection({
  recommendations,
  profile = "ready",
  loading = false,
  className = "",
}: ForYouSectionProps) {
  const router = useRouter();
  const isReady = profile === "ready";

  if (!loading && (!recommendations || recommendations.length === 0)) {
    return null;
  }

  return (
    <View className={`px-4 py-2 ${className}`}>
      <View className="bg-surface rounded-2xl border border-line/70 py-3.5 gap-3">
        {/* Header */}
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
                Dựa trên các máy bạn đã xem •{" "}
              </Text>
              <Pressable
                onPress={() => router.push("/recommendation" as any)}
                hitSlop={6}
              >
                <Text className="text-xs font-semibold text-ink underline">
                  Xem vì sao gợi ý
                </Text>
              </Pressable>
            </View>
          ) : (
            <Text className="text-xs text-ink-2">
              Xem thêm vài máy để chúng tôi gợi ý đúng ý bạn hơn
            </Text>
          )}
        </View>

        {/* Horizontal FlatList */}
        {loading ? (
          <FlatList
            data={[1, 2, 3]}
            keyExtractor={(item) => String(item)}
            horizontal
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
            data={recommendations}
            keyExtractor={(item) => item.product.id}
            horizontal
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
                  matchPercent={isReady ? rec.matchPercent : undefined}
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
