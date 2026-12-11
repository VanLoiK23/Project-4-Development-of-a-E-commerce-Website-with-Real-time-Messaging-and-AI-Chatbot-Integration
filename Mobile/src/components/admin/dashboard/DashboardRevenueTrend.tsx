import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, Text, useWindowDimensions, View, Pressable } from "react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatVND } from "@/lib/formatters";
import type {
  DashboardRangePeriod,
  RevenueTrendResponse,
  TrendGroupBy,
} from "@/types/admin-dashboard";
import {
  CustomRangeEditor,
  DashboardCard,
  InlineEmpty,
  InlineError,
  SectionHeader,
  Segmented,
} from "./DashboardShared";
import {
  DASHBOARD_RANGE_PERIOD_OPTIONS,
  formatAxisLabel,
  formatCompactVND,
  formatDateRangeDisplay,
  formatInt,
  formatPercent,
  safeNumber,
} from "./dashboard-utils";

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

const GROUP_OPTIONS = [
  { value: "DAY", label: "Theo ngày" },
  { value: "WEEK", label: "Theo tuần" },
] as const;

const REVENUE_COLOR = "#1E1E24";
const ORDERS_COLOR = "#0369A1";
const CHART_HEIGHT = 130;

function ComboChart({ series }: { series: RevenueTrendResponse["series"] }) {
  const { width } = useWindowDimensions();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  useEffect(() => setActiveIdx(null), [series]);

  const maxRev = Math.max(1, ...series.map((s) => safeNumber(s.revenue)));
  const maxOrd = Math.max(1, ...series.map((s) => safeNumber(s.orderCount)));
  const available = Math.max(240, width - 32 - 32 - 8);
  const slot = Math.max(34, Math.floor(available / Math.max(series.length, 1)));
  const contentWidth = Math.max(available, slot * series.length);
  const labelEvery = slot >= 44 ? 1 : slot >= 34 ? 2 : 3;

  const active = activeIdx !== null ? series[activeIdx] : null;

  return (
    <View className="gap-2">
      <View className="min-h-[44px] justify-center rounded-xl border border-line bg-canvas px-3 py-2">
        {active ? (
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-xs font-bold text-ink" numberOfLines={1}>
              {formatAxisLabel(active.date, active.label)}
            </Text>
            <Text className="text-xs text-ink-2" numberOfLines={1}>
              {formatVND(safeNumber(active.revenue))} · {formatInt(active.orderCount)} đơn
            </Text>
          </View>
        ) : (
          <Text className="text-center text-[11px] text-ink-3">
            Chạm vào một cột để xem chi tiết
          </Text>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled>
        <View style={{ width: contentWidth }}>
          <View style={{ height: CHART_HEIGHT }} className="flex-row items-end border-b border-line">
            {series.map((pt, idx) => {
              const revH = Math.round((safeNumber(pt.revenue) / maxRev) * (CHART_HEIGHT - 8));
              const ordH = Math.round((safeNumber(pt.orderCount) / maxOrd) * (CHART_HEIGHT - 8));
              const isActive = idx === activeIdx;
              return (
                <Pressable
                  key={`${pt.date}-${idx}`}
                  onPress={() => setActiveIdx(isActive ? null : idx)}
                  accessibilityRole="button"
                  accessibilityLabel={`${pt.label}: ${formatVND(safeNumber(pt.revenue))}, ${safeNumber(pt.orderCount)} đơn`}
                  style={{ width: slot, height: CHART_HEIGHT }}
                  className={`flex-row items-end justify-center gap-[3px] ${isActive ? "bg-surface-subtle" : ""}`}
                >
                  <View
                    style={{
                      width: Math.min(14, Math.max(6, slot * 0.3)),
                      height: Math.max(revH, safeNumber(pt.revenue) > 0 ? 3 : 0),
                      backgroundColor: isActive ? "#C26D0A" : REVENUE_COLOR,
                      borderTopLeftRadius: 3,
                      borderTopRightRadius: 3,
                    }}
                  />
                  <View
                    style={{
                      width: Math.min(8, Math.max(4, slot * 0.18)),
                      height: Math.max(ordH, safeNumber(pt.orderCount) > 0 ? 3 : 0),
                      backgroundColor: ORDERS_COLOR,
                      borderTopLeftRadius: 3,
                      borderTopRightRadius: 3,
                    }}
                  />
                </Pressable>
              );
            })}
          </View>
          <View className="flex-row pt-1.5">
            {series.map((pt, idx) => (
              <View key={`l-${pt.date}-${idx}`} style={{ width: slot }} className="items-center">
                {idx % labelEvery === 0 ? (
                  <Text className="text-[10px] text-ink-3" numberOfLines={1}>
                    {formatAxisLabel(pt.date, pt.label)}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1">
        <View className="flex-row items-center gap-1.5">
          <View style={{ backgroundColor: REVENUE_COLOR }} className="h-2.5 w-2.5 rounded-sm" />
          <Text className="text-[11px] text-ink-2">Doanh thu (tối đa {formatCompactVND(maxRev)})</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View style={{ backgroundColor: ORDERS_COLOR }} className="h-2.5 w-2.5 rounded-sm" />
          <Text className="text-[11px] text-ink-2">Số đơn (tối đa {formatInt(maxOrd)})</Text>
        </View>
      </View>
    </View>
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
  const series = useMemo(() => data?.series ?? [], [data]);
  const ratio = data?.orderStatusRatio ?? { completed: 0, shipping: 0, cancelled: 0, other: 0 };
  const counts = data?.orderStatusCount ?? { completed: 0, shipping: 0, cancelled: 0, other: 0 };

  const totalRevenue = series.reduce((a, s) => a + safeNumber(s.revenue), 0);
  const totalOrders = series.reduce((a, s) => a + safeNumber(s.orderCount), 0);
  const totalStatus = counts.completed + counts.shipping + counts.cancelled + counts.other;
  const hasData = series.some((s) => safeNumber(s.revenue) > 0 || safeNumber(s.orderCount) > 0);
  const rangeLabel = formatDateRangeDisplay(data?.fromDate, data?.toDate);

  const statusItems = [
    { key: "completed", label: "Hoàn thành", color: "#15803D", ratio: ratio.completed, count: counts.completed },
    { key: "shipping", label: "Đang giao", color: "#0369A1", ratio: ratio.shipping, count: counts.shipping },
    { key: "cancelled", label: "Đã hủy", color: "#B91C1C", ratio: ratio.cancelled, count: counts.cancelled },
    { key: "other", label: "Khác", color: "#8E9099", ratio: ratio.other, count: counts.other },
  ];

  return (
    <DashboardCard>
      <SectionHeader title="Xu hướng doanh thu & đơn hàng" subtitle={rangeLabel || null} />

      <Segmented options={DASHBOARD_RANGE_PERIOD_OPTIONS} value={period} onChange={onPeriodChange} />
      <Segmented options={GROUP_OPTIONS} value={groupBy} onChange={onGroupByChange} />

      {period === "CUSTOM" ? (
        <CustomRangeEditor
          fromDate={customFromDate}
          toDate={customToDate}
          error={customDateError}
          onFromChange={onCustomFromDateChange}
          onToChange={onCustomToDateChange}
          onApply={onApplyCustomRange}
        />
      ) : null}

      {loading && !data ? (
        <View className="gap-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-[150px] w-full rounded-xl" />
        </View>
      ) : error && !data ? (
        <InlineError message={error} onRetry={onRetry} />
      ) : (
        <>
          {error ? (
            <Text className="text-[11px] text-danger">Không làm mới được biểu đồ: {error}</Text>
          ) : null}

          <View className="flex-row gap-2.5">
            <View className="flex-1 rounded-xl bg-canvas px-3 py-2">
              <Text className="text-[10px] text-ink-3">Tổng doanh thu</Text>
              <Text className="text-sm font-bold text-ink" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {formatVND(totalRevenue)}
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-canvas px-3 py-2">
              <Text className="text-[10px] text-ink-3">Tổng đơn</Text>
              <Text className="text-sm font-bold text-ink">{formatInt(totalOrders)} đơn</Text>
            </View>
          </View>

          {!hasData ? (
            <InlineEmpty
              title="Chưa có dữ liệu trong kỳ"
              description="Không tìm thấy đơn hàng nào trong khoảng thời gian đã chọn."
            />
          ) : (
            <ComboChart series={series} />
          )}

          <View className="gap-2 border-t border-line pt-3">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="flex-1 text-xs font-semibold text-ink">Tỷ lệ trạng thái đơn hàng</Text>
              <Text className="text-[11px] text-ink-2">Tổng {formatInt(totalStatus)} đơn đặt</Text>
            </View>
            <View className="h-3 w-full flex-row overflow-hidden rounded-full bg-surface-subtle">
              {totalStatus > 0
                ? statusItems.map((it) =>
                    safeNumber(it.ratio) > 0 ? (
                      <View
                        key={it.key}
                        style={{
                          width: `${Math.max(0, Math.min(100, safeNumber(it.ratio)))}%`,
                          backgroundColor: it.color,
                        }}
                      />
                    ) : null
                  )
                : null}
            </View>
            <View className="flex-row flex-wrap gap-2">
              {statusItems.map((it) => (
                <View key={it.key} className="flex-1 basis-[47%] rounded-lg border border-line bg-canvas px-3 py-2">
                  <View className="flex-row items-center gap-1.5">
                    <View style={{ backgroundColor: it.color }} className="h-2 w-2 rounded-full" />
                    <Text className="text-[11px] font-medium text-ink-2">{it.label}</Text>
                  </View>
                  <View className="mt-1 flex-row items-baseline justify-between gap-1">
                    <Text style={{ color: it.color }} className="text-sm font-bold">
                      {formatPercent(safeNumber(it.ratio))}
                    </Text>
                    <Text className="text-[11px] text-ink-3">{formatInt(it.count)} đơn</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </>
      )}
    </DashboardCard>
  );
}
