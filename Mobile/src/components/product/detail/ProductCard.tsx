import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Product } from "@/types/product";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { Star } from "lucide-react-native";
import { Icon } from "@/components/ui/Icon";

interface ProductCardProps {
  product: Product;
  className?: string;
  onPress?: () => void;
}

export function ProductCard({ product, className, onPress }: ProductCardProps) {
  const handlePress = () => {
    if (onPress) onPress();
  };

  return (
    <TouchableOpacity onPress={handlePress} className={cn("bg-surface rounded-2xl border border-line overflow-hidden shadow-xs", className)}>
      {/* Image */}
      <View className="relative aspect-square bg-surface-subtle">
        {product.image ? (
          <Image
            source={{ uri: product.image }}
            style={styles.image}
            resizeMode="contain"
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Text className="text-ink-3">📱</Text>
          </View>
        )}

        {/* Discount Badge */}
        {product.discountPercent && product.discountPercent > 0 && (
          <View className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-danger">
            <Text className="text-[10px] font-bold text-white">-{product.discountPercent}%</Text>
          </View>
        )}

        {/* Out of Stock Badge */}
        {!product.inStock && (
          <View className="absolute inset-0 bg-black/50 items-center justify-center">
            <Text className="text-white font-semibold px-3 py-1 rounded bg-danger/90">Hết hàng</Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View className="p-3 space-y-2">
        <Text className="text-xs font-semibold text-ink-2 uppercase tracking-wide">{product.brand}</Text>

        <Text className="text-sm font-bold text-ink line-clamp-2">{product.name}</Text>

        <View className="flex-row items-center gap-1">
          <View className="flex-row">
            {Array.from({ length: 5 }).map((_, i) => (
              <Icon
                key={i}
                icon={Star}
                size={10}
                className={
                  i < Math.round(product.absaOverall?.score || 0)
                    ? "text-warning fill-warning"
                    : "text-line fill-line"
                }
              />
            ))}
          </View>
          <Text className="text-xs text-ink-3">({product.reviewCount})</Text>
        </View>

        <View className="flex-row items-baseline gap-2">
          <Text className="text-lg font-bold text-danger">{formatVND(product.price)}</Text>
          {product.originalPrice && product.originalPrice > product.price && (
            <Text className="text-sm text-ink-3 line-through">{formatVND(product.originalPrice)}</Text>
          )}
        </View>

        {/* Key Specs */}
        {product.keySpecs && product.keySpecs.length > 0 && (
          <View className="flex-row flex-wrap gap-1 pt-1">
            {product.keySpecs.slice(0, 3).map((spec, i) => (
              <View key={i} className="px-2 py-0.5 rounded bg-surface-subtle border border-line/50">
                <Text className="text-[10px] text-ink-2">{spec}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  image: {
    width: "100%",
    height: "100%",
  },
});