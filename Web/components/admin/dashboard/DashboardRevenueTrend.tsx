"use client";

import React, { useMemo, useState } from "react";
import { BarChart3, Calendar } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  DashboardRangePeriod,
  RevenueTrendPointResponse,
  RevenueTrendResponse,
  TrendGroupBy,
} from "@/types/admin-dashboard";
import {
  DASHBOARD_RANGE_PERIOD_OPTIONS,
  formatCompactVND,
  formatDateRangeDisplay,
  formatPercent,
} from "@/components/admin/dashboard/dashboard-utils";

export interface DashboardRevenueTrendProps {
  data: RevenueTrendResponse | null;
  loading: boolean;
  error: string | null;
  period: DashboardRangePeriod;
  groupBy: TrendGroupBy;
  customFromDate: string;
  customToDate: string;
  customDateError: string | null;
  onPeriodChange: (period: DashboardRangePeriod) => void;
  onGroupByChange: (groupBy: TrendGroupBy) => void;
  onCustomFromDateChange: (value: string) => void;
  onCustomToDateChange: (value: string) => void;
  onApplyCustomRange: () => void;
  onRetry: () => void;
}

function niceCeil(value: number, ticks = 4): number {
  if (value <= 0) return ticks;
  const roughStep = value / ticks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  let stepFactor = 1;
  if (normalized <= 1) stepFactor = 1;
  else if (normalized <= 2) stepFactor = 2;
  else if (normalized <= 2.5) stepFactor = 2.5;
  else if (normalized <= 5) stepFactor = 5;
  else stepFactor = 10;
  return stepFactor * magnitude * ticks;
}

function niceIntegerCeil(value: number, ticks = 4): number {
  if (value <= 0) return ticks;
  const step = Math.ceil(value / ticks);
  return Math.max(ticks, step * ticks);
}

interface ComboChartProps {
  series: RevenueTrendPointResponse[];
}

function RevenueOrdersComboChart({ series }: ComboChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const chart = useMemo(() => {
    const width = 720;
    const height = 264;
    const padLeft = 58;
    const padRight = 46;
    const padTop = 22;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const rawMaxRev = Math.max(...series.map((s) => s.revenue), 0);
    const rawMaxOrders = Math.max(...series.map((s) => s.orderCount), 0);

    const maxRev = rawMaxRev > 0 ? niceCeil(rawMaxRev, 4) : 1_000_000;
    const maxOrders = rawMaxOrders > 0 ? niceIntegerCeil(rawMaxOrders, 4) : 4;

    const slotW = series.length > 0 ? plotW / series.length : plotW;
    const barW = Math.min(34, Math.max(8, slotW * 0.48));

    const points = series.map((item, idx) => {
      const cx = padLeft + slotW * idx + slotW / 2;
      const revHeight = (item.revenue / maxRev) * plotH;
      const barY = padTop + plotH - revHeight;
      const lineY = padTop + plotH - (item.orderCount / maxOrders) * plotH;
      return {
        item,
        idx,
        cx,
        barX: cx - barW / 2,
        barY,
        barH: Math.max(revHeight, item.revenue > 0 ? 2 : 0),
        lineY,
      };
    });

    const polylinePoints = points
      .map((p) => `${p.cx.toFixed(1)},${p.lineY.toFixed(1)}`)
      .join(" ");

    const labelStep =
      series.length <= 10 ? 1 : series.length <= 20 ? 2 : Math.ceil(series.length / 8);

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      ratio,
      y: padTop + plotH * (1 - ratio),
      revValue: maxRev * ratio,
      orderValue: Math.round(maxOrders * ratio),
    }));

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      slotW,
      barW,
      points,
      polylinePoints,
      labelStep,
      ticks,
    };
  }, [series]);

  const hovered =
    hoveredIndex !== null && chart.points[hoveredIndex]
      ? chart.points[hoveredIndex]
      : null;

  return (
    <div className="relative w-full">
      <div className="overflow-x-auto pb-1">
        <div className="relative min-w-[540px]">
          <svg
            viewBox={`0 0 ${chart.width} ${chart.height}`}
            className="h-auto w-full select-none overflow-visible"
            role="img"
            aria-label="Biểu đồ kết hợp doanh thu thuần và số đơn hàng"
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {/* Horizontal grid lines & Y axes */}
            {chart.ticks.map((tick) => (
              <g key={tick.ratio}>
                <line
                  x1={chart.padLeft}
                  x2={chart.width - chart.padRight}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="#E5E7EB"
                  strokeDasharray={tick.ratio === 0 ? undefined : "3 3"}
                  strokeWidth={1}
                />
                <text
                  x={chart.padLeft - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-ink-3 text-[10px] font-medium"
                >
                  {formatCompactVND(tick.revValue)}
                </text>
                <text
                  x={chart.width - chart.padRight + 8}
                  y={tick.y + 4}
                  textAnchor="start"
                  className="fill-[#0369A1] text-[10px] font-medium"
                >
                  {tick.orderValue}
                </text>
              </g>
            ))}

            {/* Axis captions */}
            <text
              x={chart.padLeft}
              y={12}
              textAnchor="start"
              className="fill-ink-2 text-[10px] font-semibold"
            >
              Doanh thu (₫)
            </text>
            <text
              x={chart.width - chart.padRight}
              y={12}
              textAnchor="end"
              className="fill-[#0369A1] text-[10px] font-semibold"
            >
              Số đơn
            </text>

            {/* Hover column guide */}
            {hovered && (
              <rect
                x={chart.padLeft + hovered.idx * chart.slotW}
                y={chart.padTop}
                width={chart.slotW}
                height={chart.plotH}
                fill="#1E1E24"
                fillOpacity={0.04}
                rx={4}
              />
            )}

            {/* Revenue Bars */}
            {chart.points.map((pt) => {
              const isActive = hoveredIndex === pt.idx;
              return (
                <rect
                  key={`bar-${pt.idx}`}
                  x={pt.barX}
                  y={pt.barY}
                  width={chart.barW}
                  height={pt.barH}
                  rx={4}
                  fill={isActive ? "#C26D0A" : "#1E1E24"}
                  fillOpacity={isActive ? 0.95 : 0.85}
                  className="transition-colors duration-150"
                />
              );
            })}

            {/* Orders Line */}
            {chart.points.length > 1 && (
              <polyline
                fill="none"
                stroke="#0369A1"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chart.polylinePoints}
              />
            )}

            {/* Orders Dots */}
            {chart.points.map((pt) => {
              const isActive = hoveredIndex === pt.idx;
              return (
                <circle
                  key={`dot-${pt.idx}`}
                  cx={pt.cx}
                  cy={pt.lineY}
                  r={isActive ? 5.5 : 3.5}
                  fill={isActive ? "#0369A1" : "#FFFFFF"}
                  stroke="#0369A1"
                  strokeWidth={2.2}
                />
              );
            })}

            {/* X-axis Labels */}
            {chart.points.map((pt) => {
              const showLabel =
                pt.idx === 0 ||
                pt.idx === chart.points.length - 1 ||
                pt.idx % chart.labelStep === 0;
              if (!showLabel) return null;
              return (
                <text
                  key={`x-${pt.idx}`}
                  x={pt.cx}
                  y={chart.height - 10}
                  textAnchor="middle"
                  className="fill-ink-2 text-[10px] font-medium"
                >
                  {pt.item.label}
                </text>
              );
            })}

            {/* Invisible interactive hover zones */}
            {chart.points.map((pt) => (
              <rect
                key={`hit-${pt.idx}`}
                x={chart.padLeft + pt.idx * chart.slotW}
                y={chart.padTop}
                width={chart.slotW}
                height={chart.plotH + chart.padBottom}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(pt.idx)}
                onFocus={() => setHoveredIndex(pt.idx)}
              />
            ))}
          </svg>

          {hovered && (
            <div
              className="pointer-events-none absolute top-2 z-20 w-48 rounded-lg border border-line bg-surface p-2.5 text-xs shadow-lg"
              style={{
                left: `clamp(8px, calc(${(hovered.cx / chart.width) * 100}% - 96px), calc(100% - 200px))`,
              }}
            >
              <p className="font-bold text-ink">{hovered.item.label}</p>
              <div className="mt-1.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-ink-2">
                    <span className="h-2 w-2 rounded-xs bg-brand" />
                    Doanh thu
                  </span>
                  <span className="font-bold text-ink tabular-nums">
                    {formatVND(hovered.item.revenue)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-ink-2">
                    <span className="h-2 w-2 rounded-full bg-info" />
                    Số đơn
                  </span>
                  <span className="font-bold text-info tabular-nums">
                    {hovered.item.orderCount.toLocaleString("vi-VN")} đơn
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-5 text-xs text-ink-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-brand" />
          <span>Doanh thu thuần (₫)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-info bg-surface" />
          <span>Số đơn hàng (đơn)</span>
        </span>
      </div>
    </div>
  );
}

export function DashboardRevenueTrend({
  data,
  loading,
  error,
  period,
  groupBy,
  customFromDate,
  customToDate,
  customDateError,
  onPeriodChange,
  onGroupByChange,
  onCustomFromDateChange,
  onCustomToDateChange,
  onApplyCustomRange,
  onRetry,
}: DashboardRevenueTrendProps) {
  const series = data?.series ?? [];
  const ratio = data?.orderStatusRatio ?? {
    completed: 0,
    shipping: 0,
    cancelled: 0,
    other: 0,
  };
  const counts = data?.orderStatusCount ?? {
    completed: 0,
    shipping: 0,
    cancelled: 0,
    other: 0,
  };

  const totalStatusOrders =
    counts.completed + counts.shipping + counts.cancelled + counts.other;
  const totalRevenueInSeries = series.reduce((acc, s) => acc + s.revenue, 0);
  const totalOrdersInSeries = series.reduce((acc, s) => acc + s.orderCount, 0);
  const rangeLabel = formatDateRangeDisplay(data?.fromDate, data?.toDate);

  const statusItems = [
    {
      key: "completed",
      label: "Hoàn thành",
      ratio: ratio.completed,
      count: counts.completed,
      barClass: "bg-pos",
      dotClass: "bg-pos",
      textClass: "text-pos",
    },
    {
      key: "shipping",
      label: "Đang giao",
      ratio: ratio.shipping,
      count: counts.shipping,
      barClass: "bg-info",
      dotClass: "bg-info",
      textClass: "text-info",
    },
    {
      key: "cancelled",
      label: "Đã hủy",
      ratio: ratio.cancelled,
      count: counts.cancelled,
      barClass: "bg-neg",
      dotClass: "bg-neg",
      textClass: "text-neg",
    },
    {
      key: "other",
      label: "Khác",
      ratio: ratio.other,
      count: counts.other,
      barClass: "bg-ink-3",
      dotClass: "bg-ink-3",
      textClass: "text-ink-2",
    },
  ];

  return (
    <section
      aria-label="Xu hướng doanh thu và đơn hàng"
      className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-sm"
    >
      <div>
        <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-ink">
                Xu hướng Doanh thu & Đơn hàng
              </h2>
              {rangeLabel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-2">
                  <Icon icon={Calendar} size={11} />
                  {rangeLabel}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-ink-2">
              Tổng hợp{" "}
              <strong className="text-ink tabular-nums">
                {formatVND(totalRevenueInSeries)}
              </strong>{" "}
              qua{" "}
              <strong className="text-ink tabular-nums">
                {totalOrdersInSeries.toLocaleString("vi-VN")}
              </strong>{" "}
              đơn có hiệu lực
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Period switcher */}
            <div
              role="group"
              aria-label="Khoảng thời gian biểu đồ"
              className="inline-flex items-center rounded-lg border border-line bg-canvas p-0.5"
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

            {/* GroupBy switcher */}
            <div
              role="group"
              aria-label="Nhóm dữ liệu theo"
              className="inline-flex items-center rounded-lg border border-line bg-canvas p-0.5"
            >
              {(
                [
                  { value: "DAY", label: "Theo ngày" },
                  { value: "WEEK", label: "Theo tuần" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onGroupByChange(opt.value)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                    groupBy === opt.value
                      ? "bg-ai text-ink-inverse"
                      : "text-ink-2 hover:text-ink"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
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
            <div className="space-y-3 py-4">
              <Skeleton className="h-52 w-full rounded-xl" />
              <Skeleton className="h-4 w-48 mx-auto" />
            </div>
          ) : error ? (
            <ErrorState
              title="Không thể tải biểu đồ xu hướng"
              message={error}
              onRetry={onRetry}
              className="py-6"
            />
          ) : series.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="Chưa có dữ liệu xu hướng"
              description="Không tìm thấy đơn hàng nào trong khoảng thời gian đã chọn."
              className="py-8"
            />
          ) : (
            <RevenueOrdersComboChart series={series} />
          )}
        </div>
      </div>

      {/* Order Status Ratio */}
      {!loading && !error && (
        <div className="mt-5 border-t border-line pt-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">
              Tỷ lệ trạng thái đơn hàng trong kỳ
            </span>
            <span className="text-ink-2 tabular-nums">
              Tổng {totalStatusOrders.toLocaleString("vi-VN")} đơn đặt
            </span>
          </div>

          <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-subtle">
            {totalStatusOrders > 0 ? (
              statusItems.map(
                (item) =>
                  item.ratio > 0 && (
                    <div
                      key={item.key}
                      style={{ width: `${Math.max(0, Math.min(100, item.ratio))}%` }}
                      title={`${item.label}: ${formatPercent(item.ratio)} (${item.count} đơn)`}
                      className={cn("h-full transition-all", item.barClass)}
                    />
                  )
              )
            ) : (
              <div className="h-full w-full bg-surface-subtle" />
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {statusItems.map((item) => (
              <div
                key={item.key}
                className="rounded-lg border border-line bg-canvas px-3 py-2"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-2">
                  <span className={cn("h-2 w-2 rounded-full", item.dotClass)} />
                  <span>{item.label}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-1">
                  <span className={cn("text-sm font-bold tabular-nums", item.textClass)}>
                    {formatPercent(item.ratio)}
                  </span>
                  <span className="text-[11px] text-ink-3 tabular-nums">
                    {item.count.toLocaleString("vi-VN")} đơn
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
