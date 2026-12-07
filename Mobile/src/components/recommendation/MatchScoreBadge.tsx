import React from "react";
import { Text, View } from "react-native";
import { Sparkles } from "lucide-react-native";

export interface MatchScoreBadgeProps {
  matchPercent: number;
  className?: string;
}

export function MatchScoreBadge({
  matchPercent,
  className = "",
}: MatchScoreBadgeProps) {
  return (
    <View
      className={`flex-row items-center gap-1 h-6 px-2 rounded-full bg-ai-soft border border-ai/30 ${className}`}
    >
      <Sparkles size={11} color="#C26D0A" strokeWidth={2.2} />
      <Text className="text-[11px] font-semibold text-ai-ink leading-none">
        {matchPercent}% Phù hợp
      </Text>
    </View>
  );
}
