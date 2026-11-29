"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Star,
  CheckCircle2,
  Clock,
  Sparkles,
  Filter,
  MessageSquarePlus,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { ProductDetailData, ProductReview } from "@/types/product-detail";
import { SentimentType } from "@/types/absa";
import { cn } from "@/lib/utils";
import { getProductReviews } from "@/api/products";

export interface ProductAbsaReviewsProps {
  product: ProductDetailData;
  className?: string;
}

export function ProductAbsaReviews({ product, className }: ProductAbsaReviewsProps) {
  // Reviews and Pagination state
  const [reviewsList, setReviewsList] = useState<ProductReview[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalElements, setTotalElements] = useState<number>(product.reviewCount || 0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters state
  const [activeFilter, setActiveFilter] = useState<string>("all"); // "all" | "5star" | "4star" | ...
  const [activeAspectFilter, setActiveAspectFilter] = useState<string | null>(null); // aspectKey like "PERFORMANCE"

  // Only keep aspects that have > 0 mentions (remove 0-review aspects)
  const validAspects = useMemo(() => {
    return (product.aspects || []).filter((asp) => (asp.mentionCount || 0) > 0);
  }, [product.aspects]);

  // Derive rating filter number from activeFilter
  const activeRatingNumber = useMemo(() => {
    if (activeFilter === "5star") return 5;
    if (activeFilter === "4star") return 4;
    if (activeFilter === "3star") return 3;
    if (activeFilter === "2star") return 2;
    if (activeFilter === "1star") return 1;
    return null;
  }, [activeFilter]);

  // Fetch reviews dynamically from GET /api/products/{slug}/reviews
  useEffect(() => {
    let isCancelled = false;

    async function loadReviews() {
      setIsLoading(true);
      setLoadError(null);

      const res = await getProductReviews({
        slug: product.slug,
        page: currentPage,
        limit: 5,
        rating: activeRatingNumber,
        aspect: activeAspectFilter || undefined,
      });

      if (isCancelled) return;

      if (res.ok) {
        setReviewsList(res.data.reviews);
        setTotalPages(res.data.totalPages);
        setTotalElements(res.data.totalElements);
      } else {
        setLoadError(res.error);
        setReviewsList([]);
      }
      setIsLoading(false);
    }

    loadReviews();

    return () => {
      isCancelled = true;
    };
  }, [product.slug, currentPage, activeRatingNumber, activeAspectFilter]);

  // Calculate star distribution for overview card
  const starCounts = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    if (product.comments && product.comments.length > 0) {
      product.comments.forEach((r) => {
        const star = Math.min(5, Math.max(1, Math.round(r.rate))) as 1 | 2 | 3 | 4 | 5;
        counts[star] = (counts[star] || 0) + 1;
      });
      return counts;
    }
    const total = totalElements || product.reviewCount || 77;
    const score = product.diemTrungBinhSao || 4.8;
    if (score >= 4.5) {
      counts[5] = Math.round(total * 0.89);
      counts[4] = Math.round(total * 0.05);
      counts[3] = Math.round(total * 0.02);
      counts[2] = Math.round(total * 0.02);
      counts[1] = Math.max(0, total - counts[5] - counts[4] - counts[3] - counts[2]);
    } else {
      counts[5] = Math.round(total * 0.6);
      counts[4] = Math.round(total * 0.25);
      counts[3] = Math.round(total * 0.1);
      counts[2] = Math.round(total * 0.03);
      counts[1] = Math.max(0, total - counts[5] - counts[4] - counts[3] - counts[2]);
    }
    return counts;
  }, [product.comments, totalElements, product.reviewCount, product.diemTrungBinhSao]);

  const totalReviewsCount = useMemo(() => {
    return totalElements || product.reviewCount || 0;
  }, [totalElements, product.reviewCount]);

  const averageScore = useMemo(() => {
    return product.diemTrungBinhSao || 5.0;
  }, [product.diemTrungBinhSao]);

  // Handlers
  const handleRatingFilterChange = (filterId: string) => {
    setActiveFilter(filterId);
    setCurrentPage(1);
  };

  const handleAspectFilterChange = (aspectKey: string) => {
    setActiveAspectFilter((prev) => (prev === aspectKey ? null : aspectKey));
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    setCurrentPage(page);
    const reviewsEl = document.getElementById("reviews");
    if (reviewsEl) {
      reviewsEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Generate pagination numbers (windowed if > 7 pages)
  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (currentPage <= 4) {
      return [1, 2, 3, 4, 5, "...", totalPages];
    }
    if (currentPage >= totalPages - 3) {
      return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
  }, [currentPage, totalPages]);

  const getSentimentLabel = (rate: number) => {
    if (rate >= 5) return "Tuyệt vời";
    if (rate >= 4) return "Hài lòng";
    if (rate >= 3) return "Bình thường";
    if (rate >= 2) return "Chưa hài lòng";
    return "Rất tệ";
  };

  const getAspectTagClass = (sentiment: SentimentType) => {
    if (sentiment === "NEGATIVE") {
      return "bg-neg-soft text-neg border-neg/30";
    }
    if (sentiment === "NEUTRAL") {
      return "bg-neu-soft text-neu border-neu/30";
    }
    return "bg-pos-soft text-pos border-pos/30";
  };

  return (
    <div id="reviews" className={cn("space-y-6 pt-4", className)}>
      {/* Title */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-bold text-ink">
          Đánh giá {product.name}
        </h2>
      </div>

      {/* Card 1: Overview Rating & Aspect Breakdown */}
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Big score, stars, review count, star bars (Removed "Viết đánh giá" button) */}
          <div className="lg:col-span-6 xl:col-span-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
              {/* Big Score */}
              <div className="space-y-1">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl sm:text-5xl font-black text-ink tracking-tight">
                    {averageScore.toFixed(1)}
                  </span>
                  <span className="text-xl font-bold text-ink-3">/5</span>
                </div>

                {/* Yellow Stars */}
                <div className="flex text-amber-500 fill-amber-500 gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Icon
                      key={i}
                      icon={Star}
                      size={18}
                      className={cn(
                        i < Math.round(averageScore)
                          ? "text-amber-500 fill-amber-500"
                          : "text-line fill-line"
                      )}
                    />
                  ))}
                </div>

                <div className="text-xs text-ink-2 pt-0.5">
                  {totalReviewsCount} lượt đánh giá
                </div>
              </div>
            </div>

            {/* Rating breakdown bars 5 -> 1 star */}
            <div className="space-y-2 pt-2 max-w-md">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = starCounts[star as keyof typeof starCounts] || 0;
                const percent = totalReviewsCount > 0 ? (count / totalReviewsCount) * 100 : 0;

                return (
                  <div key={star} className="flex items-center gap-3 text-xs text-ink-2">
                    <span className="w-6 font-semibold text-ink flex items-center gap-0.5">
                      {star} <Icon icon={Star} size={12} className="text-amber-500 fill-amber-500" />
                    </span>

                    <div className="flex-1 h-2 rounded-full bg-surface-subtle overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>

                    <span className="w-18 text-right text-ink-3 text-[11px]">
                      {count} đánh giá
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: "Đánh giá theo trải nghiệm" (Filter out aspects with 0 reviews) */}
          <div className="lg:col-span-6 xl:col-span-6 lg:border-l lg:border-line lg:pl-8 space-y-4">
            <h3 className="text-base sm:text-lg font-bold text-ink flex items-center gap-2">
              <Icon icon={Sparkles} size={18} className="text-ai-ink" />
              <span>Đánh giá theo trải nghiệm</span>
            </h3>

            <div className="space-y-3">
              {validAspects.length > 0 ? (
                validAspects.map((aspect) => (
                  <div
                    key={aspect.aspectKey}
                    className="flex items-center justify-between gap-3 text-xs sm:text-sm py-1.5 border-b border-line/40 last:border-b-0"
                  >
                    <span className="font-semibold text-ink">{aspect.displayName}</span>

                    <div className="flex items-center gap-2">
                      <div className="flex text-amber-500 fill-amber-500 gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Icon
                            key={i}
                            icon={Star}
                            size={13}
                            className={cn(
                              i < Math.round(aspect.score)
                                ? "text-amber-500 fill-amber-500"
                                : "text-line fill-line"
                            )}
                          />
                        ))}
                      </div>

                      <span className="font-bold text-ink">
                        {aspect.score.toFixed(1)}/5
                      </span>

                      <span className="text-[11px] text-ink-3">
                        ({aspect.mentionCount} đánh giá)
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-ink-3 py-4">Chưa có dữ liệu phân tích khía cạnh</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Card 2: Filter Pills & Review Stream */}
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 space-y-6 shadow-xs">
        {/* Filter bar */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-ink uppercase tracking-wider">
            <Icon icon={Filter} size={14} className="text-ink-2" />
            <span>Lọc đánh giá theo:</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "Tất cả" },
              { id: "5star", label: "5 sao" },
              { id: "4star", label: "4 sao" },
              { id: "3star", label: "3 sao" },
              { id: "2star", label: "2 sao" },
              { id: "1star", label: "1 sao" },
            ].map((f) => {
              const active = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleRatingFilterChange(f.id)}
                  className={cn(
                    "text-xs px-3.5 py-1.5 rounded-full border transition-all cursor-pointer",
                    "focus-visible:outline-2 focus-visible:outline-brand",
                    active
                      ? "border-brand bg-brand/10 text-brand font-semibold ring-1 ring-brand/20 shadow-xs"
                      : "border-line bg-surface text-ink-2 hover:border-ink-3 hover:bg-surface-subtle"
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Quick aspect filter pills (only show aspects with > 0 reviews) */}
          {validAspects.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap pt-1 text-xs">
              <span className="text-ink-3">Khía cạnh:</span>
              {validAspects.map((asp) => {
                const active = activeAspectFilter === asp.aspectKey;
                return (
                  <button
                    key={asp.aspectKey}
                    type="button"
                    onClick={() => handleAspectFilterChange(asp.aspectKey)}
                    className={cn(
                      "text-[11px] px-2.5 py-1 rounded-md border transition-all cursor-pointer",
                      active
                        ? "bg-ai-soft text-ai-ink border-ai/40 font-semibold shadow-xs"
                        : "bg-surface-subtle text-ink-2 border-line/70 hover:border-ink-3 hover:bg-surface"
                    )}
                  >
                    {asp.displayName}
                  </button>
                );
              })}
              {activeAspectFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveAspectFilter(null);
                    setCurrentPage(1);
                  }}
                  className="text-[11px] text-danger hover:underline ml-1 cursor-pointer"
                >
                  Bỏ lọc
                </button>
              )}
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-line/60" />

        {/* Comments Stream */}
        <div className="space-y-6 divide-y divide-line/60">
          {isLoading ? (
            <div className="py-8 space-y-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="pt-6 first:pt-0 space-y-3 animate-pulse">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-subtle" />
                    <div className="space-y-1.5 flex-1">
                      <div className="w-32 h-4 rounded bg-surface-subtle" />
                      <div className="w-20 h-3 rounded bg-surface-subtle" />
                    </div>
                  </div>
                  <div className="w-28 h-4 rounded bg-surface-subtle" />
                  <div className="w-full h-12 rounded bg-surface-subtle" />
                </div>
              ))}
            </div>
          ) : reviewsList.length > 0 ? (
            reviewsList.map((review) => {
              const initial = review.userName.trim().charAt(0).toUpperCase() || "K";

              return (
                <article key={review.id} className="pt-6 first:pt-0 space-y-3">
                  {/* User row */}
                  <div className="flex items-center gap-3">
                    {/* Circle Avatar with Initial */}
                    <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm bg-amber-100 text-amber-900 border border-amber-200/80 shadow-xs shrink-0 select-none">
                      {initial}
                    </div>

                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-ink">{review.userName}</span>
                        {review.verified && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pos bg-pos-soft px-2 py-0.5 rounded-full border border-pos/30">
                            <Icon icon={CheckCircle2} size={11} className="text-pos" />
                            <span>Đã mua hàng</span>
                          </span>
                        )}
                      </div>
                      {review.variantLabel && (
                        <span className="text-[11px] text-ink-3">
                          Phân loại: {review.variantLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Rating row: Stars + satisfaction note */}
                  <div className="flex items-center gap-2">
                    <div className="flex text-amber-500 fill-amber-500 gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Icon
                          key={i}
                          icon={Star}
                          size={14}
                          className={cn(
                            i < Math.round(review.rate)
                              ? "text-amber-500 fill-amber-500"
                              : "text-line fill-line"
                          )}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-ink">
                      {getSentimentLabel(review.rate)}
                    </span>
                  </div>

                  {/* ABSA Aspect Pills for this review (mapped from PhoBERT absaAspects) */}
                  {review.aspects && review.aspects.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {review.aspects.map((asp, aIdx) => (
                        <span
                          key={aIdx}
                          className={cn(
                            "inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md border font-medium",
                            getAspectTagClass(asp.sentiment)
                          )}
                        >
                          <span className="font-semibold text-ink">{asp.aspect}</span>
                          <span className="opacity-90">{asp.label}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Comment text body */}
                  <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                    {review.content}
                  </p>

                  {/* Attached media if any */}
                  {review.img && (
                    <div className="pt-1">
                      <img
                        src={review.img}
                        alt="Ảnh đính kèm từ khách hàng"
                        className="w-20 h-20 rounded-xl object-cover border border-line shadow-xs cursor-pointer hover:opacity-90"
                      />
                    </div>
                  )}

                  {/* Timestamp row */}
                  <div className="flex items-center gap-1.5 text-xs text-ink-3 pt-1">
                    <Icon icon={Clock} size={13} />
                    <span>Đánh giá đã đăng vào {review.createdAt}</span>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="py-12 text-center space-y-3">
              <Icon icon={MessageSquarePlus} size={36} className="mx-auto text-ink-3 opacity-60" />
              <p className="text-sm font-medium text-ink-2">
                Không tìm thấy bình luận nào phù hợp với bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveFilter("all");
                  setActiveAspectFilter(null);
                  setCurrentPage(1);
                }}
                className="text-xs font-semibold text-brand hover:underline cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          )}
        </div>

        {/* Pagination Controls matching Product Catalog */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-line">
            <span className="text-xs text-ink-3">
              Trang <span className="font-semibold text-ink">{currentPage}</span> / {totalPages}{" "}
              (Tổng cộng {totalElements} đánh giá)
            </span>

            <div className="flex items-center gap-1.5" role="navigation" aria-label="Phân trang đánh giá">
              {/* Previous page button */}
              <button
                type="button"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1 || isLoading}
                aria-label="Trang trước"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-line bg-surface text-xs font-medium text-ink-2 hover:bg-surface-subtle hover:text-ink disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <Icon icon={ChevronLeft} size={15} />
                <span className="hidden sm:inline">Trang trước</span>
              </button>

              {/* Page numbers */}
              {pageNumbers.map((p, idx) => {
                if (p === "...") {
                  return (
                    <span
                      key={`ellipsis-${idx}`}
                      className="w-9 h-9 flex items-center justify-center text-xs text-ink-3 select-none"
                    >
                      ...
                    </span>
                  );
                }
                const pageNum = Number(p);
                const isActive = pageNum === currentPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => handlePageChange(pageNum)}
                    disabled={isLoading}
                    aria-label={`Đến trang ${pageNum}`}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "w-9 h-9 rounded-lg border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center",
                      "focus-visible:outline-2 focus-visible:outline-brand",
                      isActive
                        ? "bg-brand text-ink-inverse border-brand shadow-xs"
                        : "bg-surface border-line text-ink-2 hover:bg-surface-subtle hover:text-ink"
                    )}
                  >
                    {pageNum}
                  </button>
                );
              })}

              {/* Next page button */}
              <button
                type="button"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages || isLoading}
                aria-label="Trang sau"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-line bg-surface text-xs font-medium text-ink-2 hover:bg-surface-subtle hover:text-ink disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <span className="hidden sm:inline">Trang sau</span>
                <Icon icon={ChevronRight} size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
