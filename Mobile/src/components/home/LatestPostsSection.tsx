import React from "react";
import {
  FlatList,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { PostCard } from "@/components/blog/PostCard";
import { Post } from "@/types/home";

export interface LatestPostsSectionProps {
  posts: Post[];
  className?: string;
}

export function LatestPostsSection({
  posts,
  className = "",
}: LatestPostsSectionProps) {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();

  if (!posts || posts.length === 0) {
    return null;
  }

  const cardWidth = Math.max(screenWidth - 72, 250);

  return (
    <View className={`px-4 py-2 ${className}`}>
      <View className="bg-surface rounded-2xl border border-line/70 py-3.5 gap-3">
        {/* Header */}
        <View className="px-3 pb-2 border-b border-line flex-row items-end justify-between gap-2">
          <View className="flex-1 gap-0.5">
            <Text className="text-lg font-bold tracking-tight text-ink">
              Bài viết &amp; Cẩm nang công nghệ
            </Text>
            <Text className="text-xs text-ink-2">
              Góc nhìn chuyên sâu và dữ liệu thử nghiệm thực tế
            </Text>
          </View>

          <Pressable
            onPress={() => router.push("/blog" as any)}
            hitSlop={6}
            accessibilityRole="button"
            className="flex-row items-center gap-1 py-1 active:opacity-75"
          >
            <Text className="text-xs font-semibold text-ink">Xem tất cả</Text>
            <ArrowRight size={13} color="#1E1E24" />
          </Pressable>
        </View>

        {/* Horizontal Post Cards */}
        <FlatList
          data={posts.slice(0, 3)}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={cardWidth + 12}
          snapToAlignment="start"
          contentContainerStyle={{ paddingHorizontal: 12 }}
          ItemSeparatorComponent={() => <View className="w-3" />}
          renderItem={({ item }) => (
            <View style={{ width: cardWidth }}>
              <PostCard post={item} />
            </View>
          )}
        />
      </View>
    </View>
  );
}
