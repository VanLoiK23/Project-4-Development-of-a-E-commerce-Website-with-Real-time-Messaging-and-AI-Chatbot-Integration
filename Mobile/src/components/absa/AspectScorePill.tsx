import React from "react";
import { Text, View } from "react-native";
import { AlertCircle, Star } from "lucide-react-native";
import { getSentimentLevel } from "@/lib/absa";

export interface AspectScorePillProps {
  score: number;
  label?: string;
  showStar?: boolean;
  size?: "sm" | "md";
  mentionCount?: number;
  className?: string;
}

const SENTIMENT_ICON_COLOR = {
  pos: "#15803D",
  neu: "#0369A1",
  neg: "#B91C1C",
} as const;

export function AspectScorePill({
  score,
  label,
  showStar = true,
  size = "md",
  mentionCount,
  className = "",
}: AspectScorePillProps) {
  const sentiment = getSentimentLevel(score);
  const isLowData = mentionCount !== undefined && mentionCount < 30;
  const iconColor = SENTIMENT_ICON_COLOR[sentiment.level];

  const padClass = size === "sm" ? "px-1.5 py-0.5 gap-1" : "px-2.5 py-1 gap-1.5";
  const textSizeClass = size === "sm" ? "text-[10px]" : "text-xs";

  return (
    <View className={`flex-row items-center flex-wrap gap-1 ${className}`}>
      <View
        className={`flex-row items-center rounded-md border ${padClass} ${sentiment.bgSoftClass} ${sentiment.borderClass || "border-line"}`}
      >
        {showStar ? (
          <Star
            size={size === "sm" ? 10 : 12}
            color={iconColor}
            fill={iconColor}
          />
        ) : null}
        <Text className={`${textSizeClass} font-bold ${sentiment.textClass}`}>
          {score.toFixed(1)}
        </Text>
        <Text className={`${textSizeClass} font-medium ${sentiment.textClass}`}>
          {label || sentiment.label}
        </Text>
      </View>

      {isLowData ? (
        <View className="flex-row items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-surface-subtle border border-line">
          <AlertCircle size={10} color="#6B6E78" />
          <Text className="text-[10px] text-ink-3">Ít dữ liệu</Text>
        </View>
      ) : null}
    </View>
  );
}
