import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import {
  Ban,
  CheckCircle2,
  ClipboardList,
  Clock,
  Package,
  PackageCheck,
  RotateCcw,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react-native";
import {
  ORDER_STATUS_TABS,
  type OrderStatusCounts,
  type OrderStatusFilterKey,
} from "@/types/customer-order";
import { cn } from "@/lib/utils";

const STATUS_ICONS: Record<OrderStatusFilterKey, LucideIcon> = {
  all: ClipboardList,
  "0": Clock,
  "1": Package,
  "2": PackageCheck,
  "3": Truck,
  "4": CheckCircle2,
  "-2": RotateCcw,
  "-1": Ban,
  "-3": XCircle,
};

export interface OrderStatusTabsProps {
  activeStatus: OrderStatusFilterKey;
  counts: OrderStatusCounts;
  onSelect: (status: OrderStatusFilterKey) => void;
}

export function OrderStatusTabs({
  activeStatus,
  counts,
  onSelect,
}: OrderStatusTabsProps) {
  return (
    <View className="bg-surface border-b border-line">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingVertical: 10,
          gap: 6,
        }}
        accessibilityRole="tablist"
        accessibilityLabel="Trạng thái đơn hàng"
      >
        {ORDER_STATUS_TABS.map((tab) => {
          const isActive = tab.key === activeStatus;
          const IconComponent = STATUS_ICONS[tab.key];
          const count = counts[tab.key] ?? 0;
          const badgeLabel = count > 99 ? "99+" : String(count);

          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelect(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={
                count > 0 ? `${tab.label}, ${count} đơn hàng` : tab.label
              }
              className={cn(
                "w-[82px] items-center rounded-xl border px-1.5 py-2 active:opacity-80",
                isActive
                  ? "border-brand bg-brand/5"
                  : "border-transparent bg-surface active:bg-surface-subtle"
              )}
            >
              <View className="relative">
                <View
                  className={cn(
                    "w-11 h-11 rounded-2xl items-center justify-center",
                    isActive ? "bg-brand" : "bg-surface-subtle"
                  )}
                >
                  <IconComponent
                    size={20}
                    color={isActive ? "#FFFFFF" : "#5A5D68"}
                    strokeWidth={isActive ? 2.2 : 1.9}
                  />
                </View>

                {count > 0 ? (
                  <View
                    className={cn(
                      "absolute -top-1 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full items-center justify-center border-2 border-surface",
                      isActive ? "bg-ai" : "bg-sale"
                    )}
                  >
                    <Text className="text-[10px] font-bold text-ink-inverse leading-none">
                      {badgeLabel}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text
                numberOfLines={2}
                className={cn(
                  "mt-1.5 text-center text-[11px] leading-tight",
                  isActive
                    ? "font-bold text-ink"
                    : "font-medium text-ink-2"
                )}
              >
                {tab.shortLabel}
              </Text>

              <View
                className={cn(
                  "mt-1.5 h-0.5 w-8 rounded-full",
                  isActive ? "bg-brand" : "bg-transparent"
                )}
              />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
