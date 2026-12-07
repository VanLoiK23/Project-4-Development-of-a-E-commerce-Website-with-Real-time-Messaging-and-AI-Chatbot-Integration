import React from "react";
import { Text, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { formatVND } from "@/lib/formatters";

export interface PriceBlockProps {
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function PriceBlock({
  price,
  originalPrice,
  discountPercent,
  size = "md",
  className = "",
}: PriceBlockProps) {
  const hasDiscount = Boolean(originalPrice && originalPrice > price);

  const currentPriceSizes: Record<"sm" | "md" | "lg", string> = {
    sm: "text-sm font-bold",
    md: "text-base font-bold",
    lg: "text-xl font-bold",
  };

  return (
    <View className={`flex-row flex-wrap items-center gap-x-1.5 gap-y-1 ${className}`}>
      <Text className={`text-ink tracking-tight ${currentPriceSizes[size]}`}>
        {formatVND(price)}
      </Text>

      {hasDiscount && originalPrice ? (
        <Text className="text-[11px] text-ink-3 line-through">
          {formatVND(originalPrice)}
        </Text>
      ) : null}

      {hasDiscount && discountPercent && discountPercent > 0 ? (
        <Badge variant="sale" size="sm">
          -{discountPercent}%
        </Badge>
      ) : null}
    </View>
  );
}
