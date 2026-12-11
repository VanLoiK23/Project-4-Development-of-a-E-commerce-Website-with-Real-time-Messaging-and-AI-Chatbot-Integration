import React, { useCallback, useState } from "react";
import { AppState, Pressable, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Headset,
  MessageCircleWarning,
  PackageX,
  RefreshCw,
  XCircle,
  type LucideIcon,
} from "lucide-react-native";
import { getDashboardAlertsApi } from "@/api/admin-dashboard";
import { Skeleton } from "@/components/ui/Skeleton";
import { useDashboardQuery } from "@/hooks/use-dashboard-query";
import { DashboardCard, InlineError, Segmented } from "./DashboardShared";
import {
  DASHBOARD_LOW_STOCK_THRESHOLDS,
  formatInt,
  safeNumber,
  withNavStamp,
  ADMIN_ROUTES,
} from "./dashboard-utils";

const POLL_INTERVAL_MS = 45_000;

type Tone = "warn" | "danger" | "info";

interface AlertItem {
  key: string;
  label: string;
  count: number;
  description: string;
  icon: LucideIcon;
  tone: Tone;
  navigate: () => void;
}

const TONE = {
  danger: { border: "border-danger/35", bg: "bg-danger-soft", icon: "#B91C1C" },
  warn: { border: "border-warn/35", bg: "bg-warn-soft", icon: "#B45309" },
  info: { border: "border-info/35", bg: "bg-info-soft", icon: "#0369A1" },
} as const;

export interface DashboardAlertsBarProps {
  enabled: boolean;
  refreshSignal: number;
}

export function DashboardAlertsBar({ enabled, refreshSignal }: DashboardAlertsBarProps) {
  const router = useRouter();
  const [threshold, setThreshold] = useState<number>(5);

  const { data, loading, error, reload } = useDashboardQuery(
    () => getDashboardAlertsApi(threshold),
    [threshold],
    { enabled, refreshSignal }
  );

  // Poll nhẹ 45s: chỉ khi màn hình đang focus và app ở foreground.
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return undefined;
      let timer: ReturnType<typeof setInterval> | null = null;
      const stop = () => {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      };
      const start = () => {
        stop();
        timer = setInterval(() => {
          if (AppState.currentState === "active") reload();
        }, POLL_INTERVAL_MS);
      };
      start();
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") {
          reload();
          start();
        } else {
          stop();
        }
      });
      return () => {
        stop();
        sub.remove();
      };
    }, [enabled, reload])
  );

  const go = (pathname: string, params?: Record<string, string>) => () =>
    router.push({ pathname, params: withNavStamp(params) } as never);

  const lowThreshold = safeNumber(data?.lowStockThreshold, threshold);

  const items: AlertItem[] = data
    ? [
        {
          key: "pending-orders",
          label: "Đơn chờ xác nhận",
          count: safeNumber(data.pendingConfirmationOrders),
          description: "Đơn COD / đã thanh toán chờ duyệt",
          icon: Clock,
          tone: "warn",
          navigate: go(ADMIN_ROUTES.orders, { status: "0" }),
        },
        {
          key: "cancel-requests",
          label: "Yêu cầu hủy đơn",
          count: safeNumber(data.cancelRequests),
          description: "Khách đang chờ duyệt/từ chối hủy",
          icon: XCircle,
          tone: "danger",
          navigate: go(ADMIN_ROUTES.orders, { status: "-2" }),
        },
        {
          key: "low-stock",
          label: "Sắp hết kho",
          count: safeNumber(data.lowStockVariants),
          description: `Phiên bản còn ≤ ${lowThreshold} máy`,
          icon: PackageX,
          tone: "warn",
          navigate: go(ADMIN_ROUTES.products, { status: "1", lowStock: String(lowThreshold) }),
        },
        {
          key: "unreplied-reviews",
          label: "Bình luận chưa phản hồi",
          count: safeNumber(data.unrepliedReviews),
          description: "Đánh giá hợp lệ chưa trả lời",
          icon: MessageCircleWarning,
          tone: "info",
          navigate: go(ADMIN_ROUTES.comments, { replyStatus: "UNREPLIED" }),
        },
        ...(typeof data.unreadMessages === "number"
          ? [
              {
                key: "unread-messages",
                label: "Tin nhắn chưa đọc",
                count: safeNumber(data.unreadMessages),
                description: "Hội thoại khách hàng cần tư vấn",
                icon: Headset,
                tone: "info" as Tone,
                navigate: go(ADMIN_ROUTES.chat),
              },
            ]
          : []),
      ]
    : [];

  const total = items.reduce((sum, i) => sum + i.count, 0);

  return (
    <DashboardCard>
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row flex-wrap items-center gap-2">
          <View className="h-7 w-7 items-center justify-center rounded-lg bg-warn-soft">
            <AlertTriangle size={15} color="#B45309" />
          </View>
          <Text className="text-base font-bold text-ink">Việc cần xử lý ngay</Text>
          {data && !error ? (
            <View className={`rounded-full px-2 py-0.5 ${total > 0 ? "bg-warn-soft" : "bg-success-soft"}`}>
              <Text className={`text-[10px] font-bold ${total > 0 ? "text-warn" : "text-success"}`}>
                {total > 0 ? `${formatInt(total)} đầu việc` : "Không có việc tồn đọng"}
              </Text>
            </View>
          ) : null}
        </View>
        <Pressable
          onPress={reload}
          accessibilityRole="button"
          accessibilityLabel="Kiểm tra lại cảnh báo"
          className="h-8 w-8 items-center justify-center rounded-lg border border-line bg-canvas active:bg-surface-subtle"
        >
          <RefreshCw size={14} color="#5A5D68" />
        </Pressable>
      </View>

      <View className="flex-row flex-wrap items-center gap-2">
        <Text className="text-xs text-ink-2">Ngưỡng sắp hết:</Text>
        <Segmented
          options={DASHBOARD_LOW_STOCK_THRESHOLDS.map((v) => ({ value: v, label: `≤ ${v}` }))}
          value={threshold}
          onChange={setThreshold}
        />
      </View>

      {loading && !data ? (
        <View className="flex-row flex-wrap gap-2.5">
          {[1, 2, 3, 4].map((i) => (
            <View key={i} className="flex-1 basis-[47%] gap-2 rounded-xl border border-line bg-canvas p-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-12" />
              <Skeleton className="h-3 w-28" />
            </View>
          ))}
        </View>
      ) : error && !data ? (
        <InlineError message={error} onRetry={reload} />
      ) : (
        <View className="flex-row flex-wrap gap-2.5">
          {items.map((item) => {
            const has = item.count > 0;
            const tone = TONE[item.tone];
            return (
              <Pressable
                key={item.key}
                onPress={item.navigate}
                accessibilityRole="button"
                accessibilityLabel={`${item.label}: ${item.count}`}
                className={`flex-1 basis-[47%] gap-1.5 rounded-xl border p-3 active:opacity-80 ${
                  has ? `${tone.border} ${tone.bg}` : "border-line bg-canvas"
                }`}
              >
                <View className="flex-row items-start justify-between gap-2">
                  <Text className="flex-1 text-xs font-semibold text-ink" numberOfLines={2}>
                    {item.label}
                  </Text>
                  <item.icon size={16} color={has ? tone.icon : "#8E9099"} />
                </View>
                <View className="flex-row items-end justify-between">
                  <Text className="text-2xl font-bold text-ink">{formatInt(item.count)}</Text>
                  <View className="flex-row items-center gap-0.5 pb-1">
                    <Text className="text-[11px] font-semibold text-ink-2">Xử lý</Text>
                    <ArrowRight size={12} color="#5A5D68" />
                  </View>
                </View>
                <Text className="text-[10px] text-ink-2" numberOfLines={2}>
                  {item.description}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </DashboardCard>
  );
}
