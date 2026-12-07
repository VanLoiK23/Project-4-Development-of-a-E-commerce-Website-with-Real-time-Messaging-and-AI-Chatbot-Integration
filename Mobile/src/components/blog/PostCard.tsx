import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, BookOpen, Calendar } from "lucide-react-native";
import { formatDate } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import { Post } from "@/types/home";

export interface PostCardProps {
  post: Post;
  className?: string;
}

export function PostCard({ post, className = "" }: PostCardProps) {
  const router = useRouter();
  const [imgError, setImgError] = useState(false);

  const coverUri = resolveMediaUrl(post.cover, "/images/blog");
  const showImage = Boolean(coverUri) && !imgError;

  const handleOpenPost = () => {
    router.push(`/blog/${post.slug}` as any);
  };

  return (
    <Pressable
      onPress={handleOpenPost}
      accessibilityRole="button"
      accessibilityLabel={post.title}
      className={`bg-surface border border-line rounded-xl overflow-hidden active:opacity-95 ${className}`}
    >
      <View className="relative aspect-video w-full bg-surface-subtle items-center justify-center border-b border-line overflow-hidden">
        {showImage ? (
          <Image
            source={{ uri: coverUri }}
            resizeMode="cover"
            className="w-full h-full"
            onError={() => setImgError(true)}
          />
        ) : (
          <BookOpen size={32} color="#8E9099" strokeWidth={1.6} />
        )}

        <View className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-brand">
          <Text className="text-[10px] font-semibold text-ink-inverse">
            {post.category}
          </Text>
        </View>
      </View>

      <View className="p-3.5 gap-2">
        <View className="flex-row items-center gap-1.5">
          <Calendar size={12} color="#6B6E78" />
          <Text className="text-[11px] text-ink-3">
            {formatDate(post.publishedAt)}
          </Text>
        </View>

        <Text
          numberOfLines={2}
          className="text-sm font-semibold text-ink leading-snug"
        >
          {post.title}
        </Text>

        {post.excerpt ? (
          <Text
            numberOfLines={2}
            className="text-xs text-ink-2 leading-relaxed"
          >
            {post.excerpt}
          </Text>
        ) : null}

        <View className="pt-2.5 mt-1 border-t border-line/60 flex-row items-center gap-1">
          <Text className="text-xs font-semibold text-ink">Đọc bài viết</Text>
          <ArrowRight size={13} color="#1E1E24" />
        </View>
      </View>
    </Pressable>
  );
}
