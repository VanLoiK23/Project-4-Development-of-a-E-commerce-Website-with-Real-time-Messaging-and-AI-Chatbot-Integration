import React from "react";
import { Pressable, Text, View } from "react-native";
import { Inbox, type LucideIcon } from "lucide-react-native";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: IconComponent = Inbox,
  title,
  description,
  actionLabel,
  onAction,
  className = "",
}: EmptyStateProps) {
  return (
    <View
      className={`items-center justify-center p-6 bg-surface rounded-xl border border-line ${className}`}
    >
      <View className="w-12 h-12 rounded-full bg-surface-subtle items-center justify-center mb-3">
        <IconComponent size={24} color="#6B6E78" strokeWidth={2} />
      </View>

      <Text className="text-base font-semibold text-ink text-center mb-1.5">
        {title}
      </Text>

      {description ? (
        <Text className="text-xs text-ink-2 text-center leading-5 mb-5 max-w-[280px]">
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          className="px-4 py-2.5 rounded-lg bg-surface-subtle border border-line active:opacity-80"
        >
          <Text className="text-xs font-semibold text-ink">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
