import React, { useState } from "react";
import { Image, Platform, Pressable, Text, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowRight,
  ChevronDown,
  GitCompare,
  Plus,
  Smartphone,
  X,
} from "lucide-react-native";
import { useCompare, type CompareItem } from "@/context/CompareContext";
import { formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";

export interface CompareBarProps {
  bottomOffset?: number;
}

function CompareItemThumb({ item }: { item: CompareItem }) {
  const [imgError, setImgError] = useState(false);
  const imageUri = resolveMediaUrl(item.image, "/images/phones");
  const showImage = Boolean(imageUri) && !imgError;

  if (showImage) {
    return (
      <Image
        source={{ uri: imageUri }}
        resizeMode="contain"
        className="w-full h-full rounded-md"
        onError={() => setImgError(true)}
      />
    );
  }

  return <Smartphone size={18} color="#8E9099" strokeWidth={1.6} />;
}

export function CompareBar({ bottomOffset }: CompareBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    items,
    isCollapsed,
    removeFromCompare,
    clearCompare,
    toggleCollapse,
    maxCompare,
  } = useCompare();

  if (
    pathname.includes("compare") ||
    pathname === "/chat" ||
    pathname === "/cart" ||
    pathname === "/profile"
  ) {
    return null;
  }

  if (items.length === 0) {
    return null;
  }

  const resolvedBottom = bottomOffset ?? 64 + insets.bottom + 8;

  const slugs = items.map((i) => i.slug).join("-vs-");
  const variantIds = items.map((i) => i.variantId ?? "").join(",");
  const productIds = items.map((i) => i.productId).join(",");
  const hasValidVariants = variantIds.replace(/,/g, "").trim().length > 0;
  const canCompare = items.length >= 2;

  const handleOpenCompare = () => {
    if (!canCompare) return;
    router.push({
      pathname: "/products/compare" as any,
      params: {
        slugs,
        ids: productIds,
        ...(hasValidVariants ? { variants: variantIds } : {}),
      },
    });
  };

  const handleAddMorePress = () => {
    if (pathname !== "/products") {
      router.navigate("/products" as any);
    } else {
      toggleCollapse();
    }
  };

  const shadowStyle = Platform.select({
    ios: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.16,
      shadowRadius: 12,
    },
    android: {
      elevation: 10,
    },
  });

  if (isCollapsed) {
    return (
      <View
        pointerEvents="box-none"
        style={{ position: "absolute", left: 16, bottom: resolvedBottom, zIndex: 50 }}
      >
        <View
          style={shadowStyle}
          className="flex-row items-center gap-1.5 bg-brand pl-3.5 pr-1.5 py-1.5 rounded-full border border-white/20"
        >
          <Pressable
            onPress={toggleCollapse}
            accessibilityRole="button"
            accessibilityLabel={`Mở thanh so sánh, đang có ${items.length} sản phẩm`}
            className="flex-row items-center gap-2 pr-1 active:opacity-80"
          >
            <GitCompare size={16} color="#C26D0A" strokeWidth={2.2} />
            <Text className="text-xs font-semibold text-ink-inverse">
              So sánh ({items.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={clearCompare}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Xóa tất cả sản phẩm so sánh"
            className="w-6 h-6 rounded-full bg-white/15 items-center justify-center active:bg-white/25"
          >
            <X size={13} color="#FFFFFF" strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>
    );
  }

  const emptySlotsCount = Math.max(0, maxCompare - items.length);

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 12,
        right: 12,
        bottom: resolvedBottom,
        zIndex: 50,
      }}
    >
      <View
        style={shadowStyle}
        className="bg-surface border border-line rounded-2xl p-3 gap-2.5"
      >
        <View className="flex-row items-center justify-between pb-2 border-b border-line/60">
          <View className="flex-row items-center gap-1.5 flex-1">
            <GitCompare size={16} color="#1E1E24" strokeWidth={2.2} />
            <Text className="text-xs font-bold text-ink">
              So sánh ({items.length}/{maxCompare})
            </Text>
            <Pressable
              onPress={clearCompare}
              hitSlop={6}
              accessibilityRole="button"
              className="ml-2 px-1.5 py-0.5 active:opacity-70"
            >
              <Text className="text-[11px] font-medium text-ink-3 underline">
                Xóa tất cả
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={toggleCollapse}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Thu gọn thanh so sánh"
            className="flex-row items-center gap-1 px-2 py-1 rounded-md active:bg-surface-subtle"
          >
            <Text className="text-xs font-medium text-ink-2">Thu gọn</Text>
            <ChevronDown size={14} color="#5A5D68" strokeWidth={2} />
          </Pressable>
        </View>

        <View className="flex-row gap-2">
          {items.map((item) => (
            <View
              key={item.productId}
              className="flex-1 bg-canvas/80 border border-line rounded-xl p-1.5 relative gap-1"
            >
              <Pressable
                onPress={() => removeFromCompare(item.productId)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Xóa ${item.name} khỏi so sánh`}
                style={{ zIndex: 10 }}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-surface border border-line items-center justify-center active:bg-danger-soft"
              >
                <X size={11} color="#6B6E78" strokeWidth={2.2} />
              </Pressable>

              <View className="flex-row items-center gap-1.5 pr-4">
                <View className="w-8 h-8 rounded-lg bg-surface border border-line/50 items-center justify-center overflow-hidden p-0.5 shrink-0">
                  <CompareItemThumb item={item} />
                </View>
                <View className="flex-1 min-w-0">
                  <Text
                    numberOfLines={1}
                    className="text-[11px] font-semibold text-ink"
                  >
                    {item.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-[10px] text-ink-3 mt-0.5"
                  >
                    {item.storageLabel} • {formatVND(item.price)}
                  </Text>
                </View>
              </View>
            </View>
          ))}

          {Array.from({ length: emptySlotsCount }).map((_, idx) => (
            <Pressable
              key={`empty-${idx}`}
              onPress={handleAddMorePress}
              accessibilityRole="button"
              accessibilityLabel="Thêm máy để so sánh"
              className="flex-1 min-h-[46px] border border-dashed border-line rounded-xl bg-surface-subtle/40 items-center justify-center flex-row gap-1 px-1 active:bg-surface-subtle"
            >
              <Plus size={13} color="#6B6E78" strokeWidth={2} />
              <Text
                numberOfLines={1}
                className="text-[11px] font-medium text-ink-3"
              >
                Thêm máy
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={handleOpenCompare}
          disabled={!canCompare}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canCompare }}
          className={`h-10 rounded-xl bg-brand flex-row items-center justify-center gap-2 px-4 ${
            canCompare ? "active:bg-brand-hover" : "opacity-55"
          }`}
        >
          <Text className="text-xs font-bold text-ink-inverse">
            {canCompare ? "So sánh ngay" : "So sánh ngay (cần ≥ 2 máy)"}
          </Text>
          <ArrowRight size={15} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
      </View>
    </View>
  );
}
