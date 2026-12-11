import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, Smartphone } from "lucide-react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatVND } from "@/lib/formatters";
import type { DashboardPeriod, TopProductResponse } from "@/types/admin-dashboard";
import {
  CustomRangeEditor,
  DashboardCard,
  InlineEmpty,
  InlineError,
  SectionHeader,
  Segmented,
} from "./DashboardShared";
import {
  DASHBOARD_LIMIT_OPTIONS,
  DASHBOARD_PERIOD_OPTIONS,
  formatInt,
  safeNumber,
  withNavStamp,
  ADMIN_ROUTES,
} from "./dashboard-utils";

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

function ProductThumb({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <View className="h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface-subtle">
        <Smartphone size={18} color="#8E9099" />
      </View>
    );
  }
  return (
    <Image
      source={{ uri: src }}
      onError={() => setFailed(true)}
      resizeMode="contain"
      className="h-11 w-11 rounded-lg border border-line bg-canvas"
    />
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
  const router = useRouter();
  const products = data ?? [];

  return (
    <DashboardCard>
      <SectionHeader title="Top sản phẩm bán chạy" />

      <Segmented options={DASHBOARD_PERIOD_OPTIONS} value={period} onChange={onPeriodChange} />
      <Segmented
        options={DASHBOARD_LIMIT_OPTIONS.map((v) => ({ value: v, label: `Top ${v}` }))}
        value={limit}
        onChange={onLimitChange}
      />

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

      {loading && products.length === 0 ? (
        <View className="gap-3">
          {[1, 2, 3].map((i) => (
            <View key={i} className="flex-row items-center gap-3">
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-11 w-11 rounded-lg" />
              <View className="flex-1 gap-1.5">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </View>
            </View>
          ))}
        </View>
      ) : error && products.length === 0 ? (
        <InlineError message={error} onRetry={onRetry} />
      ) : products.length === 0 ? (
        <InlineEmpty
          title="Chưa có sản phẩm bán ra"
          description="Không có dữ liệu bán hàng trong khoảng thời gian đã chọn."
        />
      ) : (
        <View className="gap-1">
          {error ? (
            <Text className="mb-1 text-[11px] text-danger">Không làm mới được danh sách: {error}</Text>
          ) : null}
          {products.map((p, idx) => {
            const stock = safeNumber(p.remainingStock);
            const out = stock <= 0;
            const low = stock > 0 && stock <= 5;
            return (
              <Pressable
                key={`${p.id}-${idx}`}
                onPress={() =>
                  router.push({ pathname: ADMIN_ROUTES.products, params: withNavStamp({ keyword: p.name }) } as never)
                }
                accessibilityRole="button"
                accessibilityLabel={`Xem sản phẩm ${p.name}`}
                className={`flex-row items-center gap-2.5 py-2.5 active:opacity-70 ${
                  idx > 0 ? "border-t border-line" : ""
                }`}
              >
                <View
                  className={`h-6 w-6 items-center justify-center rounded-full ${
                    idx === 0 ? "bg-brand" : idx === 1 ? "bg-ai-soft" : "bg-surface-subtle"
                  }`}
                >
                  <Text className={`text-[11px] font-bold ${idx === 0 ? "text-ink-inverse" : "text-ink"}`}>
                    {idx + 1}
                  </Text>
                </View>
                <ProductThumb src={p.thumbnail} />
                <View className="flex-1 min-w-0 gap-1">
                  <Text className="text-sm font-semibold text-ink" numberOfLines={2}>
                    {p.name}
                  </Text>
                  <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
                    <Text className="text-[11px] text-ink-2">
                      Đã bán <Text className="font-bold text-ink">{formatInt(p.soldCount)}</Text>
                    </Text>
                    <View
                      className={`rounded-full px-1.5 py-0.5 ${
                        out ? "bg-danger-soft" : low ? "bg-warn-soft" : "bg-surface-subtle"
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-semibold ${
                          out ? "text-danger" : low ? "text-warn" : "text-ink-2"
                        }`}
                      >
                        {out ? "Hết hàng" : `Tồn kho: ${formatInt(stock)}`}
                      </Text>
                    </View>
                  </View>
                </View>
                <View className="items-end">
                  <Text className="text-xs font-bold text-ink" numberOfLines={1}>
                    {formatVND(safeNumber(p.revenue))}
                  </Text>
                  <Text className="text-[10px] text-ink-3">Doanh thu</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <Pressable
        onPress={() => router.push(ADMIN_ROUTES.products as never)}
        accessibilityRole="button"
        className="flex-row items-center justify-center gap-1 rounded-xl border border-line bg-canvas py-2.5 active:bg-surface-subtle"
      >
        <Text className="text-xs font-semibold text-ink">Xem tất cả sản phẩm</Text>
        <ArrowRight size={13} color="#1E1E24" />
      </Pressable>
    </DashboardCard>
  );
}
