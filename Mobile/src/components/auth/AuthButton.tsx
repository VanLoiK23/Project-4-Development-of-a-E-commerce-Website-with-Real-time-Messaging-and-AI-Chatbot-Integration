import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

export interface AuthButtonProps {
  variant?: "primary" | "secondary" | "ai" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  children: React.ReactNode;
  className?: string;
  accessibilityLabel?: string;
}

const SIZE_CLASSES = {
  sm: "min-h-[38px] px-3 py-1.5",
  md: "min-h-[46px] px-4 py-2.5",
  lg: "min-h-[50px] px-6 py-3",
} as const;

const VARIANT_CLASSES = {
  primary: "bg-brand active:bg-brand-hover",
  secondary: "bg-surface border border-line active:bg-surface-subtle",
  ai: "bg-ai active:bg-ai-hover",
  ghost: "bg-transparent active:bg-surface-subtle",
  danger: "bg-danger active:opacity-90",
} as const;

const TEXT_CLASSES = {
  primary: "text-ink-inverse font-semibold",
  secondary: "text-ink font-medium",
  ai: "text-ink font-semibold",
  ghost: "text-ink-2 font-medium",
  danger: "text-ink-inverse font-semibold",
} as const;

const SPINNER_COLORS = {
  primary: "#FFFFFF",
  secondary: "#1E1E24",
  ai: "#1E1E24",
  ghost: "#5A5D68",
  danger: "#FFFFFF",
} as const;

export function AuthButton({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  onPress,
  children,
  className = "",
  accessibilityLabel,
}: AuthButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      className={`flex-row items-center justify-center rounded-md ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${
        isDisabled ? "opacity-50" : ""
      } ${className}`}
    >
      {loading ? (
        <View className="mr-2">
          <ActivityIndicator size="small" color={SPINNER_COLORS[variant]} />
        </View>
      ) : null}
      {typeof children === "string" ? (
        <Text
          className={`${size === "sm" ? "text-sm" : "text-base"} ${TEXT_CLASSES[variant]}`}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}
