import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { AlertOctagon, ArrowRight, MessageSquareText } from "lucide-react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import type {
  AbsaOverviewResponse,
  DashboardRangePeriod,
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
  formatDateRangeDisplay,
  formatInt,
  formatPercent,
  safeNumber,
  withNavStamp,
  ADMIN_ROUTES,
} from "./dashboard-utils";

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

const POS = "#15803D";
const NEU = "#0369A1";
const NEG = "#B91C1C";

const clampPct = (v: number | null | undefined) =>
  Math.max(0, Math.min(100, safeNumber(v)));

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
  const router = useRouter();
  const aspects = data?.aspects ?? [];
  const painPoints = data?.topPainPoints ?? [];
  const rangeLabel = formatDateRangeDisplay(data?.fromDate, data?.toDate);

  const openComments = (aspect: string, sentiment: string) => {
    if (!aspect) return;
    router.push({
      pathname: ADMIN_ROUTES.comments,
      params: withNavStamp({ aspect, sentiment: sentiment || "NEGATIVE" }),
    } as never);
  };

  return (
    <DashboardCard>
      <SectionHeader
        title="Cảm xúc khách hàng (ABSA)"
        subtitle={rangeLabel || "Phân tích theo khía cạnh sản phẩm"}
      />

      <Segmented options={DASHBOARD_RANGE_PERIOD_OPTIONS} value={period} onChange={onPeriodChange} />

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
        <View className="gap-3">
          {[1, 2, 3, 4].map((i) => (
            <View key={i} className="gap-1.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-2.5 w-full rounded-full" />
            </View>
          ))}
        </View>
      ) : error && !data ? (
        <InlineError message={error} onRetry={onRetry} />
      ) : aspects.length === 0 && painPoints.length === 0 ? (
        <InlineEmpty
          title="Chưa có dữ liệu cảm xúc"
          description="Chưa có bình luận được phân tích ABSA trong khoảng thời gian này."
        />
      ) : (
        <>
          {error ? (
            <Text className="text-[11px] text-danger">Không làm mới được ABSA: {error}</Text>
          ) : null}

          {painPoints.length > 0 ? (
            <View className="gap-2">
              <View className="flex-row items-center gap-1.5">
                <AlertOctagon size={14} color={NEG} />
                <Text className="text-xs font-bold text-ink">Điểm đau lớn nhất</Text>
              </View>
              {painPoints.map((pp, idx) => (
                <Pressable
                  key={`${pp.aspect}-${idx}`}
                  onPress={() =>
                    openComments(pp.filter?.aspect || pp.aspect, pp.filter?.sentiment || "NEGATIVE")
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Xem bình luận tiêu cực về ${pp.aspectLabel}`}
                  className="flex-row items-center gap-3 rounded-xl border border-danger/25 bg-danger-soft/50 px-3 py-2.5 active:opacity-80"
                >
                  <View className="h-6 w-6 items-center justify-center rounded-full bg-danger">
                    <Text className="text-[11px] font-bold text-ink-inverse">{idx + 1}</Text>
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text className="text-sm font-semibold text-ink" numberOfLines={1}>
                      {pp.aspectLabel || pp.aspect}
                    </Text>
                    <Text className="text-[11px] text-ink-2">
                      {formatPercent(safeNumber(pp.negativeRate))} tiêu cực ·{" "}
                      {formatInt(pp.negativeCount)}/{formatInt(pp.totalCount)} bình luận
                    </Text>
                  </View>
                  <ArrowRight size={14} color="#B91C1C" />
                </Pressable>
              ))}
            </View>
          ) : null}

          {aspects.length > 0 ? (
            <View className="gap-3 border-t border-line pt-3">
              <View className="flex-row items-center gap-1.5">
                <MessageSquareText size={14} color="#5A5D68" />
                <Text className="text-xs font-bold text-ink">
                  Phân bổ theo khía cạnh ({aspects.length})
                </Text>
              </View>

              {aspects.map((item) => {
                const pos = clampPct(item.positiveRate);
                const neu = clampPct(item.neutralRate);
                const neg = clampPct(item.negativeRate);
                const highNeg = safeNumber(item.negativeRate) >= 25;
                return (
                  <View key={item.aspect} className="gap-1.5">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="flex-1 text-xs font-semibold text-ink" numberOfLines={1}>
                        {item.aspectLabel || item.aspect}
                        <Text className="font-normal text-ink-3">{`  (${formatInt(item.totalCount)})`}</Text>
                      </Text>
                      {safeNumber(item.negativeRate) > 0 ? (
                        <Pressable
                          onPress={() => openComments(item.aspect, "NEGATIVE")}
                          hitSlop={8}
                          accessibilityRole="button"
                          className={`rounded-full px-2 py-0.5 ${highNeg ? "bg-danger-soft" : "bg-surface-subtle"}`}
                        >
                          <Text className={`text-[10px] font-bold ${highNeg ? "text-danger" : "text-ink-2"}`}>
                            Xem tiêu cực →
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                    <View className="h-2.5 w-full flex-row overflow-hidden rounded-full bg-surface-subtle">
                      {pos > 0 ? <View style={{ width: `${pos}%`, backgroundColor: POS }} /> : null}
                      {neu > 0 ? <View style={{ width: `${neu}%`, backgroundColor: NEU }} /> : null}
                      {neg > 0 ? <View style={{ width: `${neg}%`, backgroundColor: NEG }} /> : null}
                    </View>
                    <View className="flex-row justify-between">
                      <Text style={{ color: POS }} className="text-[10px] font-semibold">
                        Tích cực {formatPercent(safeNumber(item.positiveRate))}
                      </Text>
                      <Text style={{ color: NEU }} className="text-[10px] font-semibold">
                        Trung tính {formatPercent(safeNumber(item.neutralRate))}
                      </Text>
                      <Text style={{ color: NEG }} className="text-[10px] font-semibold">
                        Tiêu cực {formatPercent(safeNumber(item.negativeRate))}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}
        </>
      )}
    </DashboardCard>
  );
}
