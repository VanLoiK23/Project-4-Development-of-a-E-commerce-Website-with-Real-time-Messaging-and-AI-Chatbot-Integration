import React from "react";
import { Pressable, Text, View } from "react-native";
import { AlertTriangle, RefreshCw } from "lucide-react-native";

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = "Đã có lỗi xảy ra",
  message = "Không thể tải dữ liệu vào lúc này. Vui lòng thử lại.",
  onRetry,
  className = "",
}: ErrorStateProps) {
  return (
    <View
      className={`items-center justify-center p-6 bg-surface rounded-xl border border-line ${className}`}
    >
      <View className="w-12 h-12 rounded-full bg-danger-soft items-center justify-center mb-3">
        <AlertTriangle size={24} color="#B91C1C" strokeWidth={2} />
      </View>
      <Text className="text-base font-semibold text-ink text-center mb-1">
        {title}
      </Text>
      <Text className="text-xs text-ink-2 text-center leading-5 mb-4 max-w-[280px]">
        {message}
      </Text>
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          className="flex-row items-center gap-2 px-4 py-2.5 rounded-lg bg-brand active:bg-brand-hover"
        >
          <RefreshCw size={14} color="#FFFFFF" strokeWidth={2} />
          <Text className="text-xs font-semibold text-ink-inverse">
            Thử lại
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
