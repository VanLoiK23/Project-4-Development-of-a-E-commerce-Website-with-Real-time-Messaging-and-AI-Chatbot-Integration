import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { AlertTriangle, RefreshCw } from "lucide-react-native";
import { Icon } from "./Icon";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title,
  message,
  onRetry,
  retryLabel = "Thử lại",
  className,
}: ErrorStateProps) {
  return (
    <View className={cn("flex-1 items-center justify-center p-6 bg-canvas", className)}>
      <View className="items-center space-y-4">
        <View className="w-16 h-16 rounded-full bg-danger-soft items-center justify-center">
          <Icon icon={AlertTriangle} size={32} className="text-danger" />
        </View>

        <Text className="text-lg font-bold text-ink text-center">{title}</Text>

        {message && (
          <Text className="text-sm text-ink-2 text-center max-w-md">{message}</Text>
        )}

        {onRetry && (
          <TouchableOpacity
            onPress={onRetry}
            className="flex-row items-center gap-2 px-6 py-2.5 rounded-xl bg-brand text-white font-semibold"
          >
            <Icon icon={RefreshCw} size={18} />
            <Text>{retryLabel}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}