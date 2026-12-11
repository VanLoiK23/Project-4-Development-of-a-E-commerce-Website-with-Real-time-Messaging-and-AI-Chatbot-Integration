"use client";

import React from "react";
import {
  CircleDollarSign,
  Minus,
  ShoppingBag,
  Star,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { DashboardKpisResponse } from "@/types/admin-dashboard";
import {
  formatGrowthPercent,
  getPeriodLabel,
} from "@/components/admin/dashboard/dashboard-utils";

export interface DashboardKpiGridProps {
  data: DashboardKpisResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

function GrowthBadge({ value }: { value: number | null }) {
  if (value === null || !Number.isFinite(value)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-3">
        Chưa có mốc so sánh
      </span>
    );
  }

  const isPositive = value > 0;
  const isNegative = value < 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
        isPositive
          ? "bg-success-soft text-success"
          : isNegative
            ? "bg-danger-soft text-danger"
            : "bg-surface-subtle text-ink-2"
      )}
    >
      <Icon
        icon={isPositive ? TrendingUp : isNegative ? TrendingDown : Minus}
        size={13}
      />
      <span>{formatGrowthPercent(value)}</span>
    </span>
  );
}

export function DashboardKpiGrid({
  data,
  loading,
  error,
  onRetry,
}: DashboardKpiGridProps) {
  if (loading) {
    return (
      <section aria-label="Đang tải chỉ số KPI" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="rounded-xl border border-line bg-surface p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-9 w-9 rounded-lg" />
            </div>
            <Skeleton className="mt-4 h-8 w-36" />
            <Skeleton className="mt-3 h-5 w-24" />
          </div>
        ))}
      </section>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Không thể tải chỉ số KPI"
        message={error}
        onRetry={onRetry}
        className="py-6"
      />
    );
  }

  const kpis: DashboardKpisResponse = data ?? {
    period: "TODAY",
    fromDate: null,
    toDate: null,
    netRevenue: 0,
    netRevenueGrowthPercent: 0,
    totalOrders: 0,
    ordersGrowthPercent: 0,
    averageOrderValue: 0,
    estimatedProfit: null,
    averageRating: null,
    totalReviews: 0,
  };

  const periodText = getPeriodLabel(kpis.period);

  return (
    <section
      aria-label="Chỉ số hiệu suất chính"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* 1. Doanh thu thuần */}
      <article className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
              Doanh thu thuần
            </p>
            <p className="mt-0.5 text-[11px] text-ink-3">{periodText} · chưa gồm phí ship</p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-ink-inverse">
            <Icon icon={CircleDollarSign} size={20} />
          </div>
        </div>
        <div className="mt-4">
          <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">
            {formatVND(kpis.netRevenue)}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <GrowthBadge value={kpis.netRevenueGrowthPercent} />
            <span className="text-[11px] text-ink-3">so với kỳ trước</span>
          </div>
        </div>
      </article>

      {/* 2. Tổng đơn hàng */}
      <article className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
              Tổng đơn hàng
            </p>
            <p className="mt-0.5 text-[11px] text-ink-3">{periodText} · đơn có hiệu lực</p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
            <Icon icon={ShoppingBag} size={20} />
          </div>
        </div>
        <div className="mt-4">
          <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">
            {kpis.totalOrders.toLocaleString("vi-VN")}
            <span className="ml-1.5 text-sm font-medium text-ink-2">đơn</span>
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <GrowthBadge value={kpis.ordersGrowthPercent} />
            <span className="text-[11px] text-ink-3">so với kỳ trước</span>
          </div>
        </div>
      </article>

      {/* 3. AOV & Lợi nhuận ước tính */}
      <article className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
              Giá trị đơn TB (AOV)
            </p>
            <p className="mt-0.5 text-[11px] text-ink-3">Trung bình mỗi đơn hợp lệ</p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ai-soft text-ai-ink">
            <Icon icon={Wallet} size={20} />
          </div>
        </div>
        <div className="mt-4">
          <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">
            {formatVND(kpis.averageOrderValue)}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-line pt-2 text-xs">
            <span className="text-ink-2">Lợi nhuận ước tính:</span>
            {kpis.estimatedProfit !== null ? (
              <span
                className={cn(
                  "font-bold tabular-nums",
                  kpis.estimatedProfit >= 0 ? "text-success" : "text-danger"
                )}
              >
                {formatVND(kpis.estimatedProfit)}
              </span>
            ) : (
              <span className="text-ink-3">—</span>
            )}
          </div>
        </div>
      </article>

      {/* 4. Đánh giá trung bình */}
      <article className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
              Đánh giá trung bình
            </p>
            <p className="mt-0.5 text-[11px] text-ink-3">
              Từ phản hồi khách hàng hợp lệ
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warn-soft text-warn">
            <Icon icon={Star} size={20} />
          </div>
        </div>
        <div className="mt-4">
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">
              {kpis.averageRating !== null
                ? kpis.averageRating.toFixed(1).replace(".", ",")
                : "—"}
            </p>
            <span className="text-sm font-medium text-ink-2">/ 5.0</span>
            {kpis.averageRating !== null && (
              <div className="ml-auto flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={14}
                    className={
                      star <= Math.round(kpis.averageRating ?? 0)
                        ? "fill-amber-400 text-amber-400"
                        : "text-line"
                    }
                  />
                ))}
              </div>
            )}
          </div>
          <p className="mt-2.5 text-xs text-ink-2">
            Tổng cộng{" "}
            <strong className="font-semibold text-ink tabular-nums">
              {kpis.totalReviews.toLocaleString("vi-VN")}
            </strong>{" "}
            lượt đánh giá trong kỳ
          </p>
        </div>
      </article>
    </section>
  );
}
