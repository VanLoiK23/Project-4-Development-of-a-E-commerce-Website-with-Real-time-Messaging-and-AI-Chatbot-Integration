import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  ScrollView,
  Image,
  StyleSheet,
  Text,
  Pressable,
} from "react-native";
import {
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Smartphone,
} from "lucide-react-native";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

const IMAGE_SIZE = 320;

interface ProductGalleryProps {
  images: string[];
  productName: string;
  brandName?: string;
  selectedColorName?: string;
  selectedVariantImage?: string;
  className?: string;
}

export function ProductGallery({
  images,
  productName,
  brandName = "Smartphone",
  selectedColorName,
  selectedVariantImage,
  className,
}: ProductGalleryProps) {
  const validImages = useMemo(() => Array.isArray(images) && images.length > 0 ? images : [], [images]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (selectedVariantImage && validImages.length > 0) {
      const idx = validImages.findIndex((img) => img === selectedVariantImage);
      if (idx !== -1) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSelectedIndex(idx);
      }
    }
  }, [selectedVariantImage, validImages]);

  const activeImage = validImages[selectedIndex] || validImages[0] || "";
  const isCurrentFailed = imageErrors[selectedIndex];

  const handlePrev = () => {
    setSelectedIndex((prev) => (prev > 0 ? prev - 1 : validImages.length - 1));
  };

  const handleNext = () => {
    setSelectedIndex((prev) => (prev < validImages.length - 1 ? prev + 1 : 0));
  };

  const handleImageError = (index: number) => {
    setImageErrors((prev) => ({ ...prev, [index]: true }));
  };

  if (validImages.length === 0) {
    return (
      <View className={cn("flex-1 items-center justify-center bg-surface rounded-2xl border border-line", className)} style={{ height: IMAGE_SIZE }}>
        <View className="flex-1 items-center justify-center p-8">
          <Icon icon={Sparkles} size={48} className="text-ink-3" />
        </View>
      </View>
    );
  }

  return (
    <View className={cn("flex flex-col gap-4", className)}>
      {/* Main Image Box */}
      <View
        className="relative items-center justify-center bg-surface rounded-2xl border border-line p-4 shadow-xs overflow-hidden"
        style={styles.imageFrame}
      >
        {/* Floating Badges */}
        <View className="absolute top-4 left-4 z-10 flex flex-col gap-1.5 items-start pointer-events-none">
          <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-full bg-surface/90 border border-line/80">
            <Icon icon={ShieldCheck} size={13} className="text-pos" />
            <Text className="text-[11px] font-semibold text-ink">
              Chính hãng 100%
            </Text>
          </View>
          {selectedColorName && (
            <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-md bg-surface-subtle">
              <View className="w-3 h-3 rounded-full bg-brand" />
              <Text className="text-[11px] text-ink-2">
                {selectedColorName}
              </Text>
            </View>
          )}
        </View>

        {/* Display Main Image */}
        {activeImage && !isCurrentFailed ? (
          <Image
            source={{ uri: activeImage }}
            accessibilityLabel={`${productName} - Ảnh ${selectedIndex + 1}`}
            style={styles.mainImage}
            onError={() => handleImageError(selectedIndex)}
            resizeMode="contain"
          />
        ) : (
          <View className="flex-1 items-center justify-center p-8">
            <Smartphone size={56} color="#8E9099" strokeWidth={1.5} />
            <Text className="mt-3 text-center text-sm font-semibold text-ink">
              {productName}
            </Text>
            <Text className="mt-1 text-xs text-ink-3">{brandName}</Text>
          </View>
        )}

        {/* Navigation arrows */}
        {validImages.length > 1 && (
          <>
            <Pressable
              onPress={handlePrev}
              accessibilityRole="button"
              accessibilityLabel="Xem ảnh trước"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/85 border border-line/80 items-center justify-center"
              style={{ transform: [{ translateY: -50 }] }}
            >
              <Icon icon={ChevronLeft} size={20} className="text-ink" />
            </Pressable>
            <Pressable
              onPress={handleNext}
              accessibilityRole="button"
              accessibilityLabel="Xem ảnh tiếp theo"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/85 border border-line/80 items-center justify-center"
              style={{ transform: [{ translateY: -50 }] }}
            >
              <Icon icon={ChevronRight} size={20} className="text-ink" />
            </Pressable>
          </>
        )}

        {/* Image Counter indicator */}
        {validImages.length > 1 && (
          <View className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-ink/70">
            <Text className="text-[11px] font-medium text-white">{selectedIndex + 1} / {validImages.length}</Text>
          </View>
        )}
      </View>

      {/* Thumbnails Row */}
      {validImages.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbnailsContainer}
        >
          {validImages.map((img, idx) => {
            const isSelected = idx === selectedIndex;
            const hasError = imageErrors[idx];

            return (
              <Pressable
                key={idx}
                onPress={() => setSelectedIndex(idx)}
                accessibilityRole="button"
                accessibilityLabel={`Chọn ảnh ${idx + 1}`}
                accessibilityState={{ selected: isSelected }}
                className={cn(
                  "relative w-18 h-18 rounded-xl border-2 bg-surface p-1.5 items-center justify-center shrink-0",
                  "focus-visible:outline-2 focus-visible:outline-brand",
                  isSelected
                    ? "border-brand shadow-xs"
                    : "border-line opacity-70"
                )}
                style={{ marginRight: 8 }}
              >
                {!hasError ? (
                  <Image
                    source={{ uri: img }}
                    style={styles.thumbnail}
                    onError={() => handleImageError(idx)}
                    resizeMode="contain"
                  />
                ) : (
                  <Text className="text-[10px] text-ink-3 text-center">Ảnh {idx + 1}</Text>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  imageFrame: {
    aspectRatio: 1,
    maxHeight: 520,
  },
  mainImage: {
    width: "100%",
    height: "100%",
    maxWidth: 440,
    maxHeight: 440,
  },
  thumbnail: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  thumbnailsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
});