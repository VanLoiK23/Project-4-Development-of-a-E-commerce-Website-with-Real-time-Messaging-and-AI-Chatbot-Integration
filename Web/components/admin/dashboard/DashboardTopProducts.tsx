"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Package, Smartphone } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  DashboardPeriod,
  TopProductResponse,
} from "@/types/admin-dashboard";
import { DASHBOARD_PERIOD_OPTIONS } from "@/components/admin/dashboard/dashboard-utils";

export interface DashboardTopProductsProps {
  data: TopProductResponse[];
  loading: boolean;
  error: string | null;
  period: DashboardPeriod;
  limit: number;
  customFromDate: string;
  customToDate: string;
  customDateError: string | null;
  onPeriodChange: (period: DashboardPeriod) => void;
  onLimitChange: (limit: number) => void;
  onCustomFromDateChange: (value: string) => void;
  onCustomToDateChange: (value: string) => void;
  onApplyCustomRange: () => void;
  onRetry: () => void;
}

function ProductThumb({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink-3">
        <Icon icon={Smartphone} size={18} />
      </div>
    );
  }

  return (
    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
      <Image
        src={src}
        alt={alt}
        fill
        sizes="44px"
        unoptimized
        className="object-contain p-1"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function DashboardTopProducts({
  data,
  loading,
  error,
  period,
  limit,
  customFromDate,
  customToDate,
  customDateError,
  onPeriodChange,
  onLimitChange,
  onCustomFromDateChange,
  onCustomToDateChange,
  onApplyCustomRange,
  onRetry,
}: DashboardTopProductsProps) {
  return (
    <section
      aria-label="Top sản phẩm bán chạy"
      className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-sm"
    >
      <div>
        <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-ink">
              Top sản phẩm bán chạy
            </h2>
            <p className="mt-0.5 text-xs text-ink-2">
              Xếp hạng theo số lượng bán ra từ đơn có hiệu lực
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Mốc thời gian top sản phẩm"
              value={period}
              onChange={(e) => onPeriodChange(e.target.value as DashboardPeriod)}
              className="h-8 rounded-md border border-line bg-canvas px-2.5 text-xs font-semibold text-ink outline-none focus:border-brand"
            >
              {DASHBOARD_PERIOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Số lượng sản phẩm hiển thị"
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="h-8 rounded-md border border-line bg-canvas px-2.5 text-xs font-semibold text-ink outline-none focus:border-brand"
            >
              {[5, 10, 20].map((val) => (
                <option key={val} value={val}>
                  Top {val}
                </option>
              ))}
            </select>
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
              {[1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 rounded-lg border border-line p-3"
                >
                  <Skeleton className="h-11 w-11 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                  <Skeleton className="h-5 w-20" />
                </div>
              ))}
            </div>
          ) : error ? (
            <ErrorState
              title="Không thể tải top sản phẩm"
              message={error}
              onRetry={onRetry}
              className="py-6"
            />
          ) : data.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Chưa có sản phẩm bán ra"
              description="Không có đơn hàng phát sinh sản phẩm trong khoảng thời gian này."
              className="py-8"
            />
          ) : (
            <div className="divide-y divide-line">
              {data.map((product, idx) => {
                const isOutOfStock = product.remainingStock <= 0;
                const isLowStock =
                  product.remainingStock > 0 && product.remainingStock <= 5;
                const productHref = `/admin/products?keyword=${encodeURIComponent(product.name)}`;

                return (
                  <div
                    key={`${product.id}-${idx}`}
                    className="flex items-center gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                        idx === 0
                          ? "bg-brand text-ink-inverse"
                          : idx === 1
                            ? "bg-ai-soft text-ai-ink"
                            : idx === 2
                              ? "bg-surface-subtle text-ink"
                              : "bg-canvas text-ink-2"
                      )}
                    >
                      {idx + 1}
                    </span>

                    <ProductThumb src={product.thumbnail} alt={product.name} />

                    <div className="min-w-0 flex-1">
                      <Link
                        href={productHref}
                        className="block truncate text-sm font-semibold text-ink hover:text-ai-ink hover:underline"
                        title={product.name}
                      >
                        {product.name}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="text-ink-2 tabular-nums">
                          Đã bán{" "}
                          <strong className="text-ink">
                            {product.soldCount.toLocaleString("vi-VN")}
                          </strong>
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                            isOutOfStock
                              ? "bg-danger-soft text-danger"
                              : isLowStock
                                ? "bg-warn-soft text-warn"
                                : "bg-surface-subtle text-ink-2"
                          )}
                        >
                          {isOutOfStock
                            ? "Hết hàng"
                            : `Tồn kho: ${product.remainingStock.toLocaleString("vi-VN")}`}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-ink tabular-nums">
                        {formatVND(product.revenue)}
                      </p>
                      <p className="text-[11px] text-ink-3">Doanh thu</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-3 text-right">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2 hover:text-ink hover:underline"
        >
          <span>Quản lý tất cả sản phẩm</span>
          <Icon icon={ArrowRight} size={13} />
        </Link>
      </div>
    </section>
  );
}
