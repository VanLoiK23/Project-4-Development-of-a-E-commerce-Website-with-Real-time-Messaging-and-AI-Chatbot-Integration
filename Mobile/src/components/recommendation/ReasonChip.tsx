import React from "react";
import { Text, View } from "react-native";

export interface ReasonChipProps {
  children: React.ReactNode;
  className?: string;
}

export function ReasonChip({ children, className = "" }: ReasonChipProps) {
  return (
    <View
      className={`px-2.5 py-1.5 rounded-lg bg-surface-subtle border border-line/60 ${className}`}
    >
      <Text numberOfLines={1} className="text-[11px] text-ink-2 font-medium">
        {children}
      </Text>
    </View>
  );
}
