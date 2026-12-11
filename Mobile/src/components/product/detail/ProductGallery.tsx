import React, { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Smartphone,
} from "lucide-react-native";
import { resolveMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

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
  const validImages = useMemo(
    () =>
      Array.isArray(images)
        ? images
            .map((img) => resolveMediaUrl(img, "/images/phones"))
            .filter(Boolean)
        : [],
    [images]
  );

  const resolvedVariantImage = useMemo(
    () =>
      selectedVariantImage
        ? resolveMediaUrl(selectedVariantImage, "/images/phones")
        : "",
    [selectedVariantImage]
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});
  const [prevVariantImage, setPrevVariantImage] = useState(resolvedVariantImage);

  if (resolvedVariantImage !== prevVariantImage) {
    setPrevVariantImage(resolvedVariantImage);
    if (resolvedVariantImage && validImages.length > 0) {
      const idx = validImages.findIndex((img) => img === resolvedVariantImage);
      if (idx !== -1) {
        setSelectedIndex(idx);
      }
    }
  }

  const activeImage = validImages[selectedIndex] || validImages[0] || "";
  const isCurrentFailed = Boolean(imageErrors[selectedIndex]);

  const handlePrev = () => {
    setSelectedIndex((prev) => (prev > 0 ? prev - 1 : validImages.length - 1));
  };

  const handleNext = () => {
    setSelectedIndex((prev) => (prev < validImages.length - 1 ? prev + 1 : 0));
  };

  const handleImageError = (index: number) => {
    setImageErrors((prev) => ({ ...prev, [index]: true }));
  };

  return (
    <View className={cn("gap-3.5", className)}>
      <View
        className="relative items-center justify-center bg-surface rounded-2xl border border-line p-4 overflow-hidden"
        style={styles.imageFrame}
      >
        <View
          pointerEvents="none"
          className="absolute top-3.5 left-3.5 z-10 flex-col gap-1.5 items-start"
        >
          <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-full bg-surface/90 border border-line/80">
            <ShieldCheck size={13} color="#15803D" />
            <Text className="text-[11px] font-semibold text-ink">
              Chính hãng 100%
            </Text>
          </View>

          {selectedColorName ? (
            <View className="flex-row items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-subtle">
              <View className="w-2 h-2 rounded-full bg-brand" />
              <Text className="text-[11px] font-medium text-ink-2">
                {selectedColorName}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Display Main Image or Fallback */}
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

        {validImages.length > 1 ? (
          <>
            <Pressable
              onPress={handlePrev}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Xem ảnh trước"
              className="absolute left-3 top-1/2 w-9 h-9 rounded-full bg-surface/90 border border-line/80 items-center justify-center active:bg-surface-subtle"
              style={styles.navArrow}
            >
              <ChevronLeft size={20} color="#1E1E24" />
            </Pressable>
            <Pressable
              onPress={handleNext}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Xem ảnh tiếp theo"
              className="absolute right-3 top-1/2 w-9 h-9 rounded-full bg-surface/90 border border-line/80 items-center justify-center active:bg-surface-subtle"
              style={styles.navArrow}
            >
              <ChevronRight size={20} color="#1E1E24" />
            </Pressable>
          </>
        ) : null}

        {validImages.length > 1 ? (
          <View className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-ink/75">
            <Text className="text-[11px] font-medium text-white">
              {selectedIndex + 1} / {validImages.length}
            </Text>
          </View>
        ) : null}
      </View>

      {validImages.length > 1 ? (
        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbnailsContainer}
        >
          {validImages.map((img, idx) => {
            const isSelected = idx === selectedIndex;
            const hasError = Boolean(imageErrors[idx]);

            return (
              <Pressable
                key={`${img}-${idx}`}
                onPress={() => setSelectedIndex(idx)}
                accessibilityRole="button"
                accessibilityLabel={`Chọn ảnh ${idx + 1}`}
                accessibilityState={{ selected: isSelected }}
                className={cn(
                  "w-16 h-16 rounded-xl border-2 bg-surface p-1.5 items-center justify-center overflow-hidden",
                  isSelected ? "border-brand" : "border-line opacity-75"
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
                  <Text className="text-[10px] text-ink-3 text-center">
                    Ảnh {idx + 1}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  imageFrame: {
    width: "100%",
    aspectRatio: 1,
    maxHeight: 460,
  },
  mainImage: {
    width: "100%",
    height: "100%",
    maxWidth: 400,
    maxHeight: 400,
  },
  navArrow: {
    marginTop: -18,
  },
  thumbnail: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  thumbnailsContainer: {
    paddingVertical: 2,
  },
});
