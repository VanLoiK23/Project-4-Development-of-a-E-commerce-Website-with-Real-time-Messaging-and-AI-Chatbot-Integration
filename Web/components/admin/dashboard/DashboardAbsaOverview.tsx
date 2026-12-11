"use client";

import React from "react";
import Link from "next/link";
import { AlertOctagon, ArrowRight, MessageSquareText, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import type {
  AbsaOverviewResponse,
  DashboardRangePeriod,
} from "@/types/admin-dashboard";
import {
  DASHBOARD_RANGE_PERIOD_OPTIONS,
  formatDateRangeDisplay,
  formatPercent,
} from "@/components/admin/dashboard/dashboard-utils";

export interface DashboardAbsaOverviewProps {
  data: AbsaOverviewResponse | null;
  loading: boolean;
  error: string | null;
  period: DashboardRangePeriod;
  customFromDate: string;
  customToDate: string;
  customDateError: string | null;
  onPeriodChange: (period: DashboardRangePeriod) => void;
  onCustomFromDateChange: (value: string) => void;
  onCustomToDateChange: (value: string) => void;
  onApplyCustomRange: () => void;
  onRetry: () => void;
}

function buildNegativeCommentsHref(aspect: string, sentiment = "NEGATIVE"): string {
  const params = new URLSearchParams({
    aspect,
    sentiment,
  });
  return `/admin/comments?${params.toString()}`;
}

export function DashboardAbsaOverview({
  data,
  loading,
  error,
  period,
  customFromDate,
  customToDate,
  customDateError,
  onPeriodChange,
  onCustomFromDateChange,
  onCustomToDateChange,
  onApplyCustomRange,
  onRetry,
}: DashboardAbsaOverviewProps) {
  const aspects = data?.aspects ?? [];
  const painPoints = data?.topPainPoints ?? [];
  const rangeLabel = formatDateRangeDisplay(data?.fromDate, data?.toDate);

  return (
    <section
      aria-label="Tổng quan cảm xúc đa khía cạnh ABSA"
      className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-sm"
    >
      <div>
        <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ai-soft text-ai-ink">
                <Icon icon={Sparkles} size={14} />
              </span>
              <h2 className="text-base font-bold text-ink">
                Cảm xúc đa khía cạnh (ABSA)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-ink-2">
              Phân tích AI từ bình luận sản phẩm
              {rangeLabel ? ` (${rangeLabel})` : ""}
            </p>
          </div>

          <div
            role="group"
            aria-label="Khoảng thời gian ABSA"
            className="inline-flex items-center self-start rounded-lg border border-line bg-canvas p-0.5"
          >
            {DASHBOARD_RANGE_PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onPeriodChange(opt.value)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  period === opt.value
                    ? "bg-brand text-ink-inverse"
                    : "text-ink-2 hover:text-ink"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {period === "CUSTOM" && (
          <div className="mt-3 flex flex-wrap items-end gap-2 rounded-lg border border-line bg-canvas p-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-ink-2">
                Từ ngày
              </label>
              <input
                type="date"
                value={customFromDate}
                max={customToDate || undefined}
                onChange={(e) => onCustomFromDateChange(e.target.value)}
                className="h-8 rounded-md border border-line bg-surface px-2.5 text-xs text-ink outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-ink-2">
                Đến ngày
              </label>
              <input
                type="date"
                value={customToDate}
                min={customFromDate || undefined}
                onChange={(e) => onCustomToDateChange(e.target.value)}
                className="h-8 rounded-md border border-line bg-surface px-2.5 text-xs text-ink outline-none focus:border-brand"
              />
            </div>
            <button
              type="button"
              onClick={onApplyCustomRange}
              className="h-8 rounded-md bg-brand px-3 text-xs font-semibold text-ink-inverse hover:bg-brand-hover cursor-pointer"
            >
              Áp dụng
            </button>
            {customDateError && (
              <p className="text-xs font-medium text-danger">{customDateError}</p>
            )}
          </div>
        )}

        <div className="mt-4">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="space-y-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-2.5 w-full rounded-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <ErrorState
              title="Không thể tải phân tích ABSA"
              message={error}
              onRetry={onRetry}
              className="py-6"
            />
          ) : aspects.length === 0 ? (
            <EmptyState
              icon={MessageSquareText}
              title="Chưa có dữ liệu cảm xúc"
              description="Chưa có đánh giá nào được phân tích khía cạnh trong khoảng thời gian này."
              className="py-8"
            />
          ) : (
            <div className="space-y-4">
              {/* Top Pain Points Spotlight */}
              {painPoints.length > 0 && (
                <div className="rounded-xl border border-danger/25 bg-neg-soft/55 p-3.5">
                  <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-neg">
                    <Icon icon={AlertOctagon} size={15} />
                    <span>Điểm cần cải thiện (Top Pain Points)</span>
                  </div>
                  <div className="space-y-2">
                    {painPoints.map((pp) => {
                      const targetHref = buildNegativeCommentsHref(
                        pp.filter?.aspect || pp.aspect,
                        pp.filter?.sentiment || "NEGATIVE"
                      );
                      return (
                        <Link
                          key={pp.aspect}
                          href={targetHref}
                          className="group flex items-center justify-between gap-3 rounded-lg border border-danger/20 bg-surface px-3 py-2.5 transition-colors hover:border-danger"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-ink">
                                {pp.aspectLabel}
                              </span>
                              <span className="rounded-full bg-neg-soft px-2 py-0.5 text-[11px] font-bold text-neg tabular-nums">
                                {formatPercent(pp.negativeRate)} tiêu cực
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-ink-2 tabular-nums">
                              {pp.negativeCount.toLocaleString("vi-VN")} /{" "}
                              {pp.totalCount.toLocaleString("vi-VN")} lượt nhắc tiêu cực
                            </p>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-neg group-hover:underline">
                            <span>Xem bình luận</span>
                            <Icon icon={ArrowRight} size={13} />
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-2">
                <span className="font-semibold text-ink">
                  Phân bổ theo từng khía cạnh ({aspects.length})
                </span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-pos" />
                    Tích cực
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-neu" />
                    Trung tính
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-neg" />
                    Tiêu cực
                  </span>
                </div>
              </div>

              {/* Aspect Distribution Bars */}
              <div className="space-y-3">
                {aspects.map((item) => {
                  const posW = Math.max(0, Math.min(100, item.positiveRate));
                  const neuW = Math.max(0, Math.min(100, item.neutralRate));
                  const negW = Math.max(0, Math.min(100, item.negativeRate));
                  const isHighNeg = item.negativeRate >= 25;

                  return (
                    <div
                      key={item.aspect}
                      className="rounded-lg border border-line bg-canvas/70 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-ink">
                            {item.aspectLabel}
                          </span>
                          <span className="text-[11px] text-ink-3 tabular-nums">
                            ({item.totalCount.toLocaleString("vi-VN")} lượt)
                          </span>
                        </div>
                        {item.negativeRate > 0 && (
                          <Link
                            href={buildNegativeCommentsHref(item.aspect, "NEGATIVE")}
                            className={cn(
                              "text-[11px] font-semibold hover:underline",
                              isHighNeg ? "text-neg" : "text-ink-2"
                            )}
                          >
                            Lọc tiêu cực
                          </Link>
                        )}
                      </div>

                      <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                        {posW > 0 && (
                          <div
                            style={{ width: `${posW}%` }}
                            title={`Tích cực: ${formatPercent(item.positiveRate)}`}
                            className="h-full bg-pos"
                          />
                        )}
                        {neuW > 0 && (
                          <div
                            style={{ width: `${neuW}%` }}
                            title={`Trung tính: ${formatPercent(item.neutralRate)}`}
                            className="h-full bg-neu"
                          />
                        )}
                        {negW > 0 && (
                          <div
                            style={{ width: `${negW}%` }}
                            title={`Tiêu cực: ${formatPercent(item.negativeRate)}`}
                            className="h-full bg-neg"
                          />
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tabular-nums">
                        <span className="font-medium text-pos">
                          Tích cực {formatPercent(item.positiveRate)}
                        </span>
                        <span className="font-medium text-neu">
                          Trung tính {formatPercent(item.neutralRate)}
                        </span>
                        <span className="font-medium text-neg">
                          Tiêu cực {formatPercent(item.negativeRate)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
