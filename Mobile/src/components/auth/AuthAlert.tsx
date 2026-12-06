import React from "react";
import { Text, View } from "react-native";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
} from "lucide-react-native";

export interface AuthAlertProps {
  variant?: "info" | "success" | "warn" | "danger";
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const ALERT_STYLES = {
  info: {
    container: "bg-info-soft border-info",
    iconColor: "#0369A1",
    Icon: Info,
  },
  success: {
    container: "bg-success-soft border-success",
    iconColor: "#15803D",
    Icon: CheckCircle2,
  },
  warn: {
    container: "bg-warn-soft border-warn",
    iconColor: "#B45309",
    Icon: AlertTriangle,
  },
  danger: {
    container: "bg-danger-soft border-danger",
    iconColor: "#B91C1C",
    Icon: XCircle,
  },
} as const;

export function AuthAlert({
  variant = "info",
  title,
  children,
  className = "",
}: AuthAlertProps) {
  const { container, iconColor, Icon } = ALERT_STYLES[variant];

  return (
    <View
      accessibilityRole="alert"
      className={`flex-row items-start gap-3 p-3.5 rounded-lg border ${container} ${className}`}
    >
      <View className="mt-0.5">
        <Icon size={18} color={iconColor} strokeWidth={2} />
      </View>
      <View className="flex-1">
        {title ? (
          <Text className="text-sm font-semibold text-ink mb-0.5">{title}</Text>
        ) : null}
        {typeof children === "string" ? (
          <Text className="text-sm text-ink leading-5">{children}</Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
}
