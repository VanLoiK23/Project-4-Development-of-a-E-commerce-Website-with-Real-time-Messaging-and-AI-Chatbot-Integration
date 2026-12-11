import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Calendar, RefreshCw } from "lucide-react-native";
import type { DashboardPeriod } from "@/types/admin-dashboard";
import { CustomRangeEditor, Segmented } from "./DashboardShared";
import {
  DASHBOARD_PERIOD_OPTIONS,
  formatDateRangeDisplay,
} from "./dashboard-utils";

export interface DashboardFilterBarProps {
  period: DashboardPeriod;
  draftFromDate: string;
  draftToDate: string;
  appliedFromDate?: string | null;
  appliedToDate?: string | null;
  dateError: string | null;
  isRefreshing: boolean;
  lastUpdatedText: string | null;
  onSelectPeriod: (period: DashboardPeriod) => void;
  onDraftFromDateChange: (value: string) => void;
  onDraftToDateChange: (value: string) => void;
  onApplyCustomRange: () => void;
  onRefreshAll: () => void;
}

export function DashboardFilterBar({
  period,
  draftFromDate,
  draftToDate,
  appliedFromDate,
  appliedToDate,
  dateError,
  isRefreshing,
  lastUpdatedText,
  onSelectPeriod,
  onDraftFromDateChange,
  onDraftToDateChange,
  onApplyCustomRange,
  onRefreshAll,
}: DashboardFilterBarProps) {
  const rangeDisplay = formatDateRangeDisplay(appliedFromDate, appliedToDate);

  return (
    <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 min-w-0 gap-1">
          <Text className="text-lg font-bold text-ink">Tổng quan kinh doanh</Text>
          <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
            {rangeDisplay ? (
              <View className="flex-row items-center gap-1 rounded-full border border-line bg-canvas px-2 py-0.5">
                <Calendar size={11} color="#5A5D68" />
                <Text className="text-[11px] font-medium text-ink-2">{rangeDisplay}</Text>
              </View>
            ) : null}
            {lastUpdatedText ? (
              <Text className="text-[11px] text-ink-3">
                Cập nhật lúc {lastUpdatedText}
              </Text>
            ) : null}
          </View>
        </View>

        <Pressable
          onPress={onRefreshAll}
          disabled={isRefreshing}
          accessibilityRole="button"
          accessibilityLabel="Làm mới toàn bộ dashboard"
          className={`min-h-[38px] flex-row items-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3 py-2 ${
            isRefreshing ? "opacity-60" : "active:opacity-80"
          }`}
        >
          {isRefreshing ? (
            <ActivityIndicator size="small" color="#1E1E24" />
          ) : (
            <RefreshCw size={14} color="#1E1E24" strokeWidth={2} />
          )}
          <Text className="text-xs font-semibold text-ink">Làm mới</Text>
        </Pressable>
      </View>

      <Segmented
        options={DASHBOARD_PERIOD_OPTIONS}
        value={period}
        onChange={onSelectPeriod}
      />

      {period === "CUSTOM" ? (
        <CustomRangeEditor
          fromDate={draftFromDate}
          toDate={draftToDate}
          error={dateError}
          onFromChange={onDraftFromDateChange}
          onToChange={onDraftToDateChange}
          onApply={onApplyCustomRange}
        />
      ) : null}
    </View>
  );
}
