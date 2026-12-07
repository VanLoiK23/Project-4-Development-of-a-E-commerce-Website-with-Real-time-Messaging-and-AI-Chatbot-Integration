import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  MessageSquarePlus,
  Sparkles,
  Star,
} from "lucide-react-native";
import { Icon } from "@/components/ui/Icon";
import { getProductReviews } from "@/api/products";
import {
  ProductDetailData,
  ProductReview,
  ReviewAspectTag,
} from "@/types/product-detail";
import { SentimentType } from "@/types/absa";
import { cn } from "@/lib/utils";

interface ProductAbsaReviewsProps {
  product: ProductDetailData;
  className?: string;
}

const RATING_FILTERS = [
  { value: null, label: "Tất cả" },
  { value: 5, label: "5 sao" },
  { value: 4, label: "4 sao" },
  { value: 3, label: "3 sao" },
  { value: 2, label: "2 sao" },
  { value: 1, label: "1 sao" },
];

const sentimentColors: Record<
  SentimentType,
  { bg: string; text: string; border: string }
> = {
  POSITIVE: { bg: "bg-pos-soft", text: "text-pos", border: "border-pos/30" },
  NEUTRAL: { bg: "bg-neu-soft", text: "text-neu", border: "border-neu/30" },
  NEGATIVE: { bg: "bg-neg-soft", text: "text-neg", border: "border-neg/30" },
};

function getRatingLabel(rate: number): string {
  if (rate >= 5) return "Tuyệt vời";
  if (rate >= 4) return "Hài lòng";
  if (rate >= 3) return "Bình thường";
  if (rate >= 2) return "Chưa hài lòng";
  return "Rất tệ";
}

function ReviewStars({ rate, size = 14 }: { rate: number; size?: number }) {
  return (
    <View className="flex-row items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, index) => (
        <Icon
          key={index}
          icon={Star}
          size={size}
          className={
            index < Math.round(rate)
              ? "text-amber-500 fill-amber-500"
              : "text-line fill-line"
          }
        />
      ))}
    </View>
  );
}

export function ProductAbsaReviews({
  product,
  className,
}: ProductAbsaReviewsProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(product.reviewCount || 0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeRating, setActiveRating] = useState<number | null>(null);
  const [activeAspect, setActiveAspect] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const validAspects = useMemo(
    () => (product.aspects || []).filter((aspect) => aspect.mentionCount > 0),
    [product.aspects],
  );

  useEffect(() => {
    let isCancelled = false;

    async function loadReviews() {
      setIsLoading(true);
      setLoadError(null);
      const result = await getProductReviews({
        slug: product.slug,
        page: currentPage,
        limit: 5,
        rating: activeRating,
        aspect: activeAspect,
      });

      if (isCancelled) return;
      if (result.ok) {
        setReviews(result.data.reviews);
        setTotalPages(result.data.totalPages);
        setTotalElements(result.data.totalElements);
      } else {
        setLoadError(result.error);
        setReviews([]);
        setTotalPages(1);
      }
      setIsLoading(false);
    }

    void loadReviews();
    return () => {
      isCancelled = true;
    };
  }, [product.slug, currentPage, activeRating, activeAspect, reloadKey]);

  const totalReviewsCount = totalElements || product.reviewCount || 0;
  const distributionTotal = totalReviewsCount || 77;
  const averageScore = product.diemTrungBinhSao || 5;

  const starCounts = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    if (product.comments.length > 0) {
      product.comments.forEach((review) => {
        const score = Math.min(5, Math.max(1, Math.round(review.rate))) as
          | 1
          | 2
          | 3
          | 4
          | 5;
        counts[score] += 1;
      });
      return counts;
    }

    const score = product.diemTrungBinhSao || 4.8;
    if (score >= 4.5) {
      counts[5] = Math.round(distributionTotal * 0.89);
      counts[4] = Math.round(distributionTotal * 0.05);
      counts[3] = Math.round(distributionTotal * 0.02);
      counts[2] = Math.round(distributionTotal * 0.02);
    } else {
      counts[5] = Math.round(distributionTotal * 0.6);
      counts[4] = Math.round(distributionTotal * 0.25);
      counts[3] = Math.round(distributionTotal * 0.1);
      counts[2] = Math.round(distributionTotal * 0.03);
    }
    counts[1] = Math.max(
      0,
      distributionTotal -
        counts[5] -
        counts[4] -
        counts[3] -
        counts[2],
    );
    return counts;
  }, [product.comments, product.diemTrungBinhSao, distributionTotal]);

  const changeRating = (rating: number | null) => {
    setActiveRating(rating);
    setCurrentPage(1);
  };

  const changeAspect = (aspect: string) => {
    setActiveAspect((current) => (current === aspect ? null : aspect));
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setActiveRating(null);
    setActiveAspect(null);
    setCurrentPage(1);
  };

  return (
    <View className={cn("space-y-5 pt-4", className)}>
      <Text className="text-2xl font-bold text-ink">
        Đánh giá {product.name}
      </Text>

      <View className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
        <View className="gap-7 lg:flex-row">
          <View className="flex-1 gap-5">
            <View>
              <View className="flex-row items-baseline gap-1">
                <Text className="text-5xl font-black tracking-tight text-ink">
                  {averageScore.toFixed(1)}
                </Text>
                <Text className="text-xl font-bold text-ink-3">/5</Text>
              </View>
              <ReviewStars rate={averageScore} size={18} />
              <Text className="mt-1 text-xs text-ink-2">
                {totalReviewsCount} lượt đánh giá
              </Text>
            </View>

            <View className="max-w-md gap-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = starCounts[star as keyof typeof starCounts];
                const percentage =
                  totalReviewsCount > 0 ? (count / totalReviewsCount) * 100 : 0;
                return (
                  <View
                    key={star}
                    className="flex-row items-center gap-2"
                  >
                    <View className="w-9 flex-row items-center gap-0.5">
                      <Text className="text-xs font-semibold text-ink">
                        {star}
                      </Text>
                      <Star size={11} color="#F59E0B" fill="#F59E0B" />
                    </View>
                    <View className="h-2 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                      <View
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${percentage}%` }}
                      />
                    </View>
                    <Text className="w-20 text-right text-[11px] text-ink-3">
                      {count} đánh giá
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View className="flex-1 gap-4 lg:border-l lg:border-line lg:pl-6">
            <View className="flex-row items-center gap-2">
              <Icon icon={Sparkles} size={18} className="text-ai-ink" />
              <Text className="text-lg font-bold text-ink">
                Đánh giá theo trải nghiệm
              </Text>
            </View>
            {validAspects.length > 0 ? (
              validAspects.map((aspect) => (
                <View
                  key={aspect.aspectKey}
                  className="flex-row items-center justify-between gap-2 border-b border-line/40 py-2 last:border-b-0"
                >
                  <Text className="flex-1 text-sm font-semibold text-ink">
                    {aspect.displayName}
                  </Text>
                  <View className="items-end gap-1">
                    <ReviewStars rate={aspect.score} size={12} />
                    <Text className="text-[11px] font-bold text-ink">
                      {aspect.score.toFixed(1)}/5 ({aspect.mentionCount} đánh giá)
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text className="py-2 text-xs text-ink-3">
                Chưa có dữ liệu phân tích khía cạnh
              </Text>
            )}
          </View>
        </View>
      </View>

      <View className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
        <View className="gap-4">
          <View className="flex-row items-center gap-2">
            <Icon icon={Filter} size={15} className="text-ink-2" />
            <Text className="text-xs font-bold uppercase tracking-wider text-ink">
              Lọc đánh giá theo:
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {RATING_FILTERS.map((filter) => {
              const isActive = activeRating === filter.value;
              return (
                <Pressable
                  key={String(filter.value)}
                  onPress={() => changeRating(filter.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5",
                    isActive
                      ? "border-brand bg-brand/10"
                      : "border-line bg-surface",
                  )}
                >
                  <Text
                    className={cn(
                      "text-xs",
                      isActive
                        ? "font-semibold text-brand"
                        : "text-ink-2",
                    )}
                  >
                    {filter.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {validAspects.length > 0 && (
            <View className="flex-row flex-wrap items-center gap-2">
              <Text className="text-xs text-ink-3">Khía cạnh:</Text>
              {validAspects.map((aspect) => {
                const isActive = activeAspect === aspect.aspectKey;
                return (
                  <Pressable
                    key={aspect.aspectKey}
                    onPress={() => changeAspect(aspect.aspectKey)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    className={cn(
                      "rounded-md border px-2.5 py-1",
                      isActive
                        ? "border-ai/40 bg-ai-soft"
                        : "border-line/70 bg-surface-subtle",
                    )}
                  >
                    <Text
                      className={cn(
                        "text-[11px]",
                        isActive
                          ? "font-semibold text-ai-ink"
                          : "text-ink-2",
                      )}
                    >
                      {aspect.displayName}
                    </Text>
                  </Pressable>
                );
              })}
              {activeAspect && (
                <Pressable onPress={() => changeAspect(activeAspect)}>
                  <Text className="text-[11px] font-semibold text-danger">
                    Bỏ lọc
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        <View className="my-5 border-t border-line/60" />

        {isLoading ? (
          <View className="items-center gap-3 py-8">
            <ActivityIndicator size="small" color="#A56A00" />
            <Text className="text-sm text-ink-3">Đang tải đánh giá...</Text>
          </View>
        ) : loadError ? (
          <View className="items-center gap-3 py-8">
            <Text className="text-sm text-danger">{loadError}</Text>
            <Pressable
              onPress={() => setReloadKey((key) => key + 1)}
              className="rounded-lg bg-brand px-4 py-2"
            >
              <Text className="text-sm font-semibold text-white">Thử lại</Text>
            </Pressable>
          </View>
        ) : reviews.length > 0 ? (
          <View className="gap-5">
            {reviews.map((review) => (
              <ReviewItem key={review.id} review={review} />
            ))}
          </View>
        ) : (
          <View className="items-center gap-3 py-10">
            <Icon
              icon={MessageSquarePlus}
              size={36}
              className="text-ink-3"
            />
            <Text className="text-center text-sm font-medium text-ink-2">
              Không tìm thấy bình luận nào phù hợp với bộ lọc hiện tại.
            </Text>
            <Pressable onPress={resetFilters}>
              <Text className="text-xs font-semibold text-brand">
                Đặt lại bộ lọc
              </Text>
            </Pressable>
          </View>
        )}

        {!isLoading && !loadError && totalPages > 1 && (
          <View className="mt-5 flex-row items-center justify-between border-t border-line pt-4">
            <Text className="flex-1 text-xs text-ink-3">
              Trang {currentPage} / {totalPages} (Tổng cộng {totalElements} đánh giá)
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage <= 1}
                accessibilityRole="button"
                accessibilityLabel="Trang trước"
                className="h-9 w-9 items-center justify-center rounded-lg border border-line disabled:opacity-40"
              >
                <Icon icon={ChevronLeft} size={18} className="text-ink" />
              </Pressable>
              <Pressable
                onPress={() =>
                  setCurrentPage((page) => Math.min(totalPages, page + 1))
                }
                disabled={currentPage >= totalPages}
                accessibilityRole="button"
                accessibilityLabel="Trang tiếp theo"
                className="h-9 w-9 items-center justify-center rounded-lg border border-line disabled:opacity-40"
              >
                <Icon icon={ChevronRight} size={18} className="text-ink" />
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

function ReviewItem({ review }: { review: ProductReview }) {
  const initial = review.userName.trim().charAt(0).toUpperCase() || "K";

  return (
    <View className="border-b border-line/60 pb-5 last:border-b-0 last:pb-0">
      <View className="gap-3">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-full border border-amber-200/80 bg-amber-100">
            {review.userAvatar ? (
              <Image source={{ uri: review.userAvatar }} style={styles.avatar} />
            ) : (
              <Text className="text-sm font-bold text-amber-900">{initial}</Text>
            )}
          </View>
          <View className="flex-1">
            <View className="flex-row flex-wrap items-center gap-2">
              <Text className="text-sm font-bold text-ink">
                {review.userName}
              </Text>
              {review.verified && (
                <View className="flex-row items-center gap-1 rounded-full border border-pos/30 bg-pos-soft px-2 py-0.5">
                  <Icon
                    icon={CheckCircle2}
                    size={11}
                    className="text-pos"
                  />
                  <Text className="text-[11px] font-semibold text-pos">
                    Đã mua hàng
                  </Text>
                </View>
              )}
            </View>
            {review.variantLabel ? (
              <Text className="mt-0.5 text-[11px] text-ink-3">
                Phân loại: {review.variantLabel}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <ReviewStars rate={review.rate} />
          <Text className="text-xs font-semibold text-ink">
            {getRatingLabel(review.rate)}
          </Text>
        </View>

        {review.aspects.length > 0 && (
          <View className="flex-row flex-wrap gap-2">
            {review.aspects.map((aspect) => (
              <ReviewAspect key={`${aspect.aspect}-${aspect.label}`} aspect={aspect} />
            ))}
          </View>
        )}

        <Text className="text-sm leading-relaxed text-ink">
          {review.content}
        </Text>

        {review.img ? (
          <Image
            source={{ uri: review.img }}
            accessibilityLabel="Ảnh đính kèm từ khách hàng"
            style={styles.reviewImage}
            resizeMode="cover"
          />
        ) : null}

        <View className="flex-row items-center gap-1.5 pt-1">
          <Icon icon={Clock} size={13} className="text-ink-3" />
          <Text className="text-xs text-ink-3">
            Đánh giá đã đăng vào {review.createdAt}
          </Text>
        </View>
      </View>
    </View>
  );
}

function ReviewAspect({ aspect }: { aspect: ReviewAspectTag }) {
  const colors = sentimentColors[aspect.sentiment];
  return (
    <View
      className={cn(
        "flex-row items-center gap-1.5 rounded-md border px-2.5 py-1",
        colors.bg,
        colors.border,
      )}
    >
      <Text className="text-xs font-semibold text-ink">{aspect.aspect}</Text>
      <Text className={cn("text-xs", colors.text)}>{aspect.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  reviewImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#D8DCE2",
  },
});
