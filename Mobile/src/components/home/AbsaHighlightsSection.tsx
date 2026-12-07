import React, { useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Smartphone } from "lucide-react-native";
import { AspectScorePill } from "@/components/absa/AspectScorePill";
import { resolveMediaUrl } from "@/lib/media";
import { AspectLeader } from "@/types/absa";

export interface AbsaHighlightsSectionProps {
  aspectLeaders: AspectLeader[];
  className?: string;
}

function RankedProductRow({
  product,
  rank,
  aspectKey,
  onPress,
}: {
  product: AspectLeader["products"][number];
  rank: number;
  aspectKey: string;
  onPress: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const aspectScore =
    product.aspects.find((a) => a.aspectKey === aspectKey) ||
    product.aspects[0];
  const scoreValue = aspectScore ? aspectScore.score : product.absaOverall.score;
  const mentionCount = aspectScore ? aspectScore.mentionCount : undefined;

  const imageUri = resolveMediaUrl(product.image, "/images/phones");
  const showImage = Boolean(imageUri) && !imgError;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${product.name} xếp hạng ${rank + 1}`}
      className="flex-row items-center gap-2.5 p-2 rounded-xl bg-surface-subtle/40 active:bg-surface-subtle"
    >
      <Text className="text-xs font-bold text-ink-3 w-5 text-center">
        #{rank + 1}
      </Text>

      <View className="w-11 h-11 rounded-lg bg-surface border border-line/60 items-center justify-center overflow-hidden p-0.5">
        {showImage ? (
          <Image
            source={{ uri: imageUri }}
            resizeMode="contain"
            className="w-full h-full rounded-md"
            onError={() => setImgError(true)}
          />
        ) : (
          <Smartphone size={20} color="#8E9099" strokeWidth={1.6} />
        )}
      </View>

      <View className="flex-1 min-w-0 gap-1">
        <Text numberOfLines={1} className="text-xs font-semibold text-ink">
          {product.name}
        </Text>

        <View className="flex-row items-center gap-1.5 flex-wrap">
          <AspectScorePill
            score={scoreValue}
            size="sm"
            mentionCount={mentionCount}
          />
          {mentionCount !== undefined ? (
            <Text numberOfLines={1} className="text-[10px] text-ink-3">
              {mentionCount} lượt nhắc
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function AbsaHighlightsSection({
  aspectLeaders,
  className = "",
}: AbsaHighlightsSectionProps) {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();

  if (!aspectLeaders || aspectLeaders.length === 0) {
    return null;
  }

  const cardWidth = Math.max(screenWidth - 64, 260);
  const leaders = aspectLeaders.slice(0, 3);

  return (
    <View className={`px-4 py-2 ${className}`}>
      <View className="bg-surface rounded-2xl border border-line/70 py-3.5 gap-3">
        <View className="px-3 pb-2 border-b border-line gap-1">
          <Text className="text-lg font-bold tracking-tight text-ink">
            Được cộng đồng đánh giá cao theo từng khía cạnh
          </Text>
          <Text className="text-xs text-ink-2">
            Tổng hợp khách quan từ hàng nghìn phản hồi thực tế của người dùng đã
            mua máy
          </Text>
        </View>

        <FlatList
          data={leaders}
          keyExtractor={(item) => item.aspectKey}
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={cardWidth + 12}
          snapToAlignment="start"
          contentContainerStyle={{ paddingHorizontal: 12 }}
          ItemSeparatorComponent={() => <View className="w-3" />}
          renderItem={({ item: leader }) => (
            <View
              style={{ width: cardWidth }}
              className="bg-surface border border-line rounded-xl p-3.5 gap-3"
            >
              <View className="pb-2.5 border-b border-line/60">
                <Text className="text-[10px] font-semibold uppercase tracking-wider text-ink-3 mb-0.5">
                  Khía cạnh đánh giá
                </Text>
                <Text className="text-base font-bold text-ink">
                  {leader.displayName}
                </Text>
              </View>

              <View className="gap-2.5">
                {leader.products.slice(0, 3).map((product, rank) => (
                  <RankedProductRow
                    key={product.id}
                    product={product}
                    rank={rank}
                    aspectKey={leader.aspectKey}
                    onPress={() =>
                      router.push(`/products/${product.slug}` as any)
                    }
                  />
                ))}
              </View>
            </View>
          )}
        />
      </View>
    </View>
  );
}
