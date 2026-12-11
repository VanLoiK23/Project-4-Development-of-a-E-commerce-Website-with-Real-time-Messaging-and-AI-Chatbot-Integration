import React from "react";
import { Text, View } from "react-native";
import {
  CircleDollarSign,
  Minus,
  ShoppingBag,
  Star,
  TrendingDown,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatVND } from "@/lib/formatters";
import type { DashboardKpisResponse } from "@/types/admin-dashboard";
import { InlineError } from "./DashboardShared";
import {
  formatGrowthPercent,
  formatInt,
  getPeriodLabel,
  safeNumber,
} from "./dashboard-utils";

export interface DashboardKpiGridProps {
  data: DashboardKpisResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

function GrowthBadge({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return (
      <View className="self-start rounded-full border border-line bg-canvas px-2 py-0.5">
        <Text className="text-[10px] font-medium text-ink-3">Chưa có mốc so sánh</Text>
      </View>
    );
  }
  const positive = value > 0;
  const negative = value < 0;
  const Icon: LucideIcon = positive ? TrendingUp : negative ? TrendingDown : Minus;
  const color = positive ? "#15803D" : negative ? "#B91C1C" : "#5A5D68";
  return (
    <View
      className={`flex-row items-center gap-1 self-start rounded-full px-2 py-0.5 ${
        positive ? "bg-success-soft" : negative ? "bg-danger-soft" : "bg-surface-subtle"
      }`}
    >
      <Icon size={12} color={color} />
      <Text style={{ color }} className="text-[11px] font-bold">
        {formatGrowthPercent(value)}
      </Text>
    </View>
  );
}

function KpiCard({
  title,
  hint,
  icon: IconComp,
  iconBg,
  iconColor,
  children,
}: {
  title: string;
  hint: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  children: React.ReactNode;
}) {
  return (
    <View className="flex-1 basis-[47%] gap-2 rounded-2xl border border-line bg-surface p-3.5">
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1 min-w-0">
          <Text className="text-[10px] font-bold uppercase tracking-wide text-ink-2" numberOfLines={2}>
            {title}
          </Text>
          <Text className="mt-0.5 text-[10px] text-ink-3" numberOfLines={2}>
            {hint}
          </Text>
        </View>
        <View
          style={{ backgroundColor: iconBg }}
          className="h-8 w-8 items-center justify-center rounded-lg"
        >
          <IconComp size={16} color={iconColor} />
        </View>
      </View>
      {children}
    </View>
  );
}

function BigValue({ children }: { children: string }) {
  return (
    <Text
      className="text-xl font-bold text-ink"
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
    >
      {children}
    </Text>
  );
}

export function DashboardKpiGrid({ data, loading, error, onRetry }: DashboardKpiGridProps) {
  if (loading && !data) {
    return (
      <View className="flex-row flex-wrap gap-3">
        {[1, 2, 3, 4].map((i) => (
          <View key={i} className="flex-1 basis-[47%] gap-2.5 rounded-2xl border border-line bg-surface p-3.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-4 w-20" />
          </View>
        ))}
      </View>
    );
  }

  if (error && !data) {
    return <InlineError message={error} onRetry={onRetry} />;
  }

  const kpis: DashboardKpisResponse = data ?? {
    period: "TODAY",
    fromDate: null,
    toDate: null,
    netRevenue: 0,
    netRevenueGrowthPercent: null,
    totalOrders: 0,
    ordersGrowthPercent: null,
    averageOrderValue: 0,
    estimatedProfit: null,
    averageRating: null,
    totalReviews: 0,
  };
  const periodText = getPeriodLabel(kpis.period);
  const rating = kpis.averageRating;
  const profit = kpis.estimatedProfit;

  return (
    <View className="gap-2">
      {error ? (
        <Text className="text-[11px] text-danger">
          Không làm mới được KPI: {error}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap gap-3">
        <KpiCard
          title="Doanh thu thuần"
          hint={`${periodText} · chưa gồm phí ship`}
          icon={CircleDollarSign}
          iconBg="#1E1E24"
          iconColor="#FFFFFF"
        >
          <BigValue>{formatVND(safeNumber(kpis.netRevenue))}</BigValue>
          <GrowthBadge value={kpis.netRevenueGrowthPercent} />
        </KpiCard>

        <KpiCard
          title="Tổng đơn hàng"
          hint={`${periodText} · đơn có hiệu lực`}
          icon={ShoppingBag}
          iconBg="#E0F2FE"
          iconColor="#0369A1"
        >
          <BigValue>{`${formatInt(kpis.totalOrders)} đơn`}</BigValue>
          <GrowthBadge value={kpis.ordersGrowthPercent} />
        </KpiCard>

        <KpiCard
          title="Giá trị đơn TB (AOV)"
          hint="Trung bình mỗi đơn hợp lệ"
          icon={Wallet}
          iconBg="#EDE9FE"
          iconColor="#6D28D9"
        >
          <BigValue>{formatVND(safeNumber(kpis.averageOrderValue))}</BigValue>
          <View className="flex-row items-center justify-between gap-1 border-t border-line pt-1.5">
            <Text className="text-[10px] text-ink-2">Lợi nhuận ước tính</Text>
            <Text
              className={`text-[11px] font-bold ${
                profit === null || profit === undefined
                  ? "text-ink-3"
                  : profit >= 0
                    ? "text-success"
                    : "text-danger"
              }`}
              numberOfLines={1}
            >
              {profit === null || profit === undefined ? "—" : formatVND(profit)}
            </Text>
          </View>
        </KpiCard>

        <KpiCard
          title="Đánh giá trung bình"
          hint="Từ phản hồi khách hàng hợp lệ"
          icon={Star}
          iconBg="#FFEDD5"
          iconColor="#B45309"
        >
          <View className="flex-row items-baseline gap-1.5">
            <Text className="text-xl font-bold text-ink">
              {rating === null || rating === undefined || !Number.isFinite(rating)
                ? "—"
                : rating.toFixed(1).replace(".", ",")}
            </Text>
            <Text className="text-xs font-medium text-ink-2">/ 5,0</Text>
          </View>
          <View className="flex-row items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => {
              const filled = rating != null && s <= Math.round(rating);
              return (
                <Star
                  key={s}
                  size={12}
                  color={filled ? "#F59E0B" : "#C9CBD1"}
                  fill={filled ? "#F59E0B" : "transparent"}
                />
              );
            })}
          </View>
          <Text className="text-[10px] text-ink-2">
            {formatInt(kpis.totalReviews)} lượt đánh giá trong kỳ
          </Text>
        </KpiCard>
      </View>
    </View>
  );
}
