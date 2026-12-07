import React from "react";
import { Text, View } from "react-native";

export interface BadgeProps {
  variant?:
    | "default"
    | "sale"
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "ai";
  size?: "sm" | "md";
  children: React.ReactNode;
  className?: string;
  textClassName?: string;
}

const SIZE_CONTAINER: Record<"sm" | "md", string> = {
  sm: "px-2 py-0.5 min-h-[20px]",
  md: "px-2.5 py-1 min-h-[24px]",
};

const VARIANT_CONTAINER: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-surface-subtle border border-line",
  sale: "bg-sale-soft",
  success: "bg-success-soft",
  warning: "bg-warn-soft",
  danger: "bg-danger-soft",
  info: "bg-info-soft",
  ai: "bg-ai-soft border border-ai/30",
};

const VARIANT_TEXT: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "text-ink-2 font-medium",
  sale: "text-sale font-semibold",
  success: "text-success font-semibold",
  warning: "text-warn font-semibold",
  danger: "text-danger font-semibold",
  info: "text-info font-semibold",
  ai: "text-ai-ink font-semibold",
};

export function Badge({
  variant = "default",
  size = "md",
  className = "",
  textClassName = "",
  children,
}: BadgeProps) {
  return (
    <View
      className={`flex-row items-center rounded-full self-start ${SIZE_CONTAINER[size]} ${VARIANT_CONTAINER[variant]} ${className}`}
    >
      {typeof children === "string" || typeof children === "number" ? (
        <Text
          className={`text-[11px] leading-none ${VARIANT_TEXT[variant]} ${textClassName}`}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}
