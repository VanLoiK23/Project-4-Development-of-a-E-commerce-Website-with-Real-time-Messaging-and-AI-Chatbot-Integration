import React, { useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Smartphone, Star } from "lucide-react-native";
import { formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";
import { Product } from "@/types/product";

interface ProductCardProps {
  product: Product;
  className?: string;
  onPress?: () => void;
}

export function ProductCard({ product, className, onPress }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const imageUri = resolveMediaUrl(product.image, "/images/phones");
  const showImage = Boolean(imageUri) && !imgError;
  const discountPercent = product.discountPercent ?? 0;

  return (
    <TouchableOpacity
      onPress={onPress}
      className={cn(
        "bg-surface rounded-2xl border border-line overflow-hidden",
        className
      )}
    >
      <View className="relative aspect-square bg-surface-subtle">
        {showImage ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            resizeMode="contain"
            onError={() => setImgError(true)}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Smartphone size={32} color="#8E9099" />
          </View>
        )}

        {/* Discount Badge */}
        {discountPercent > 0 ? (
          <View className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-danger">
            <Text className="text-[10px] font-bold text-white">
              -{discountPercent}%
            </Text>
          </View>
        ) : null}

        {!product.inStock ? (
          <View className="absolute inset-0 bg-black/50 items-center justify-center">
            <Text className="text-white font-semibold px-3 py-1 rounded bg-danger/90">
              Hết hàng
            </Text>
          </View>
        ) : null}
      </View>

      <View className="p-3 gap-2">
        {product.brand ? (
          <Text className="text-xs font-semibold text-ink-2 uppercase tracking-wide">
            {product.brand}
          </Text>
        ) : null}

        <Text numberOfLines={2} className="text-sm font-bold text-ink">
          {product.name}
        </Text>

        <View className="flex-row items-center gap-1">
          <View className="flex-row">
            {Array.from({ length: 5 }).map((_, i) => {
              const filled = i < Math.round(product.absaOverall?.score || 0);
              return (
                <Star
                  key={i}
                  size={10}
                  color={filled ? "#F59E0B" : "#D8DCE2"}
                  fill={filled ? "#F59E0B" : "#D8DCE2"}
                />
              );
            })}
          </View>
          <Text className="text-xs text-ink-3">({product.reviewCount ?? 0})</Text>
        </View>

        <View className="flex-row items-baseline flex-wrap gap-2">
          <Text className="text-base font-bold text-danger">
            {formatVND(product.price)}
          </Text>
          {product.originalPrice && product.originalPrice > product.price ? (
            <Text className="text-xs text-ink-3 line-through">
              {formatVND(product.originalPrice)}
            </Text>
          ) : null}
        </View>

        {product.keySpecs && product.keySpecs.length > 0 ? (
          <View className="flex-row flex-wrap gap-1 pt-1">
            {product.keySpecs.slice(0, 3).map((spec, i) => (
              <View
                key={`${spec}-${i}`}
                className="px-2 py-0.5 rounded bg-surface-subtle border border-line/50"
              >
                <Text className="text-[10px] text-ink-2">{spec}</Text>
              </View>
            ))}
          </View>
        ) : null}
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
