import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, ChevronRight } from "lucide-react-native";
import {
  AdminOrderStatusBadge,
  AdminPaymentBadge,
} from "@/components/admin/orders";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatVND } from "@/lib/formatters";
import { formatOrderDateTime } from "@/types/customer-order";
import type { RecentOrderResponse } from "@/types/admin-dashboard";
import {
  DashboardCard,
  InlineEmpty,
  InlineError,
  SectionHeader,
  Segmented,
} from "./DashboardShared";
import { ADMIN_ROUTES, DASHBOARD_LIMIT_OPTIONS, safeNumber } from "./dashboard-utils";

export interface DashboardRecentOrdersProps {
  data: RecentOrderResponse[];
  loading: boolean;
  error: string | null;
  limit: number;
  onLimitChange: (limit: number) => void;
  onRetry: () => void;
}

export function DashboardRecentOrders({
  data,
  loading,
  error,
  limit,
  onLimitChange,
  onRetry,
}: DashboardRecentOrdersProps) {
  const router = useRouter();
  const orders = data ?? [];

  const openOrder = (id: number) =>
    router.push({
      pathname: ADMIN_ROUTES.orderDetail,
      params: { id: String(id), mode: "active" },
    } as never);

  return (
    <DashboardCard>
      <SectionHeader title="Đơn hàng gần nhất" />

      <Segmented
        options={DASHBOARD_LIMIT_OPTIONS.map((v) => ({ value: v, label: `${v} đơn` }))}
        value={limit}
        onChange={onLimitChange}
      />

      {loading && orders.length === 0 ? (
        <View className="gap-3">
          {[1, 2, 3].map((i) => (
            <View key={i} className="gap-2 rounded-xl border border-line bg-canvas p-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48" />
              <Skeleton className="h-5 w-24" />
            </View>
          ))}
        </View>
      ) : error && orders.length === 0 ? (
        <InlineError message={error} onRetry={onRetry} />
      ) : orders.length === 0 ? (
        <InlineEmpty
          title="Chưa có đơn hàng"
          description="Danh sách đơn hàng gần đây sẽ xuất hiện khi có khách đặt mua."
        />
      ) : (
        <View className="gap-2.5">
          {error ? (
            <Text className="text-[11px] text-danger">Không làm mới được danh sách: {error}</Text>
          ) : null}
          {orders.map((o) => (
            <Pressable
              key={o.id}
              onPress={() => openOrder(o.id)}
              accessibilityRole="button"
              accessibilityLabel={`Xem chi tiết đơn ${o.codeCart || o.id}`}
              className="gap-2 rounded-xl border border-line bg-canvas p-3 active:bg-surface-subtle"
            >
              <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1 min-w-0">
                  <Text className="text-sm font-bold text-ink" numberOfLines={1}>
                    {`#${o.codeCart || o.id}`}
                  </Text>
                  <Text className="mt-0.5 text-xs text-ink-2" numberOfLines={1}>
                    {o.customerName || "Không rõ"}
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-ink-3">
                    {formatOrderDateTime(o.createdAt)}
                  </Text>
                </View>
                <View className="items-end gap-1">
                  <Text className="text-sm font-bold text-ink">
                    {formatVND(safeNumber(o.totalAmount))}
                  </Text>
                  <ChevronRight size={16} color="#8E9099" />
                </View>
              </View>
              <View className="flex-row flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
                <AdminOrderStatusBadge status={o.status} customLabel={o.statusLabel} size="sm" />
                <AdminPaymentBadge
                  payment={o.paymentMethod}
                  statusPayment={o.paymentStatus}
                  compact
                />
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <Pressable
        onPress={() => router.push(ADMIN_ROUTES.orders as never)}
        accessibilityRole="button"
        className="flex-row items-center justify-center gap-1 rounded-xl border border-line bg-canvas py-2.5 active:bg-surface-subtle"
      >
        <Text className="text-xs font-semibold text-ink">Xem tất cả đơn hàng</Text>
        <ArrowRight size={13} color="#1E1E24" />
      </Pressable>
    </DashboardCard>
  );
}
