import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Check,
  GitCompare,
  Heart,
  ShoppingCart,
  Smartphone,
  Zap,
} from "lucide-react-native";
import { AspectScorePill } from "@/components/absa/AspectScorePill";
import { PriceBlock } from "@/components/product/PriceBlock";
import { MatchScoreBadge } from "@/components/recommendation/MatchScoreBadge";
import {
  logRecommendationEvent,
  normalizeRecRequestId,
} from "@/api/recommendation";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useCompare } from "@/context/CompareContext";
import { useFavorites } from "@/hooks/use-favorites";
import { saveBuyNowItem } from "@/lib/checkout-storage";
import { formatSoldCount } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import { ColorSwatch, Product, StorageVariant } from "@/types/product";

export interface ProductCardProps {
  product: Product;
  matchPercent?: number;
  requestId?: string | null;
  className?: string;
  onAddToCart?: (
    product: Product,
    variant: StorageVariant,
    color?: ColorSwatch
  ) => void;
  onBuyNow?: (
    product: Product,
    variant: StorageVariant,
    color?: ColorSwatch
  ) => void;
}

export function ProductCard({
  product,
  matchPercent,
  requestId,
  className = "",
  onAddToCart,
  onBuyNow,
}: ProductCardProps) {
  const router = useRouter();
  const { auth } = useAuth();
  const { addToCart } = useCart();
  const { isInCompare, addToCompare } = useCompare();
  const { isFavorite, toggleFavorite } = useFavorites();

  const normalizedRequestId = normalizeRecRequestId(requestId);

  const defaultVariant: StorageVariant = product.variants[0] || {
    id: "default",
    storageLabel: "256 GB",
    price: product.price,
    originalPrice: product.originalPrice,
    discountPercent: product.discountPercent,
    inStock: product.inStock,
    colors: [],
  };

  const [selectedVariant, setSelectedVariant] =
    useState<StorageVariant>(defaultVariant);
  const [selectedColor, setSelectedColor] = useState<ColorSwatch | undefined>(
    defaultVariant.colors[0]
  );
  const isFavorited = isFavorite(product.id);
  const isCompared = isInCompare(product.id);
  const [imgError, setImgError] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const imageUri = resolveMediaUrl(product.image, "/images/phones");
  const showImage = Boolean(imageUri) && !imgError;

  const getSelectedVariantId = (): number => {
    if (selectedColor?.maPhienBanSp) return Number(selectedColor.maPhienBanSp);
    if (selectedVariant.maPhienBanSp)
      return Number(selectedVariant.maPhienBanSp);
    const parsedId = Number(selectedVariant.id);
    if (!isNaN(parsedId) && parsedId > 0) return parsedId;
    return 1;
  };

  const navigateToDetail = () => {
    router.push({
      pathname: "/products/[slug]",
      params: normalizedRequestId
        ? { slug: product.slug, requestId: normalizedRequestId }
        : { slug: product.slug },
    } as any);
  };

  const handleToggleFavorite = () => {
    if (!auth.isAuthenticated) return;

    const wasFavorited = isFavorited;
    const nextSaved = toggleFavorite(product.id);
    if (!wasFavorited && nextSaved) {
      void logRecommendationEvent({
        idSp: product.id,
        event: "save",
        requestId: normalizedRequestId,
        isAuthenticated: auth.isAuthenticated,
        userRole: auth.user?.role,
      });
    }
  };

  const handleSelectVariant = (variant: StorageVariant) => {
    setSelectedVariant(variant);
    setSelectedColor(variant.colors[0]);
  };

  const handleToggleCompare = () => {
    const resolvedVariantId =
      selectedColor?.maPhienBanSp ??
      selectedVariant.maPhienBanSp ??
      selectedVariant.id;
    addToCompare(
      product,
      selectedVariant.storageLabel,
      selectedColor?.name,
      resolvedVariantId
    );
  };

  const handleAddToCart = async () => {
    if (!auth.isAuthenticated) {
      router.push("/(auth)/login");
      return;
    }

    const variantId = getSelectedVariantId();
    setIsAdding(true);
    try {
      const res = await addToCart(variantId, 1);
      if (res.ok) {
        setIsAdded(true);
        setTimeout(() => setIsAdded(false), 2000);
        void logRecommendationEvent({
          idSp: product.id,
          event: "add_to_cart",
          requestId: normalizedRequestId,
          isAuthenticated: auth.isAuthenticated,
          userRole: auth.user?.role,
        });
        onAddToCart?.(product, selectedVariant, selectedColor);
      } else {
        Alert.alert(
          "Thông báo",
          res.message || "Không thể thêm sản phẩm vào giỏ hàng lúc này."
        );
      }
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        "Không thể thêm sản phẩm vào giỏ hàng lúc này.";
      Alert.alert("Thông báo", msg);
    } finally {
      setIsAdding(false);
    }
  };

  const handleBuyNow = async () => {
    if (!auth.isAuthenticated) {
      router.push("/(auth)/login");
      return;
    }
    if (!selectedVariant.inStock) return;

    const variantId = getSelectedVariantId();
    const unitPrice = selectedVariant.price ?? product.price;
    const parsedProductId = Number(product.id);

    await saveBuyNowItem({
      maPhienBanSp: variantId,
      soluong: 1,
      productId: Number.isFinite(parsedProductId) ? parsedProductId : undefined,
      productName: product.name,
      productSlug: product.slug,
      image: product.image || "",
      price: unitPrice,
      romLabel: selectedVariant.storageLabel,
      colorName: selectedColor?.name,
    });

    onBuyNow?.(product, selectedVariant, selectedColor);
    router.push({
      pathname: "/checkout" as never,
      params: {
        mode: "buy_now",
        maPhienBanSp: String(variantId),
        soluong: "1",
        ...(Number.isFinite(parsedProductId)
          ? { productId: String(parsedProductId) }
          : {}),
        productName: product.name,
        productSlug: product.slug,
        image: product.image || "",
        price: String(unitPrice),
        ...(selectedVariant.storageLabel
          ? { romLabel: selectedVariant.storageLabel }
          : {}),
        ...(selectedColor?.name ? { colorName: selectedColor.name } : {}),
      },
    });
  };

  return (
    <View
      className={`bg-surface border border-line rounded-xl overflow-hidden flex-col ${className}`}
    >
      <View className="flex-row items-center justify-between px-2.5 pt-2.5">
        <View className="flex-1 mr-1">
          {matchPercent !== undefined && matchPercent > 0 ? (
            <MatchScoreBadge matchPercent={matchPercent} />
          ) : null}
        </View>

        {auth.isAuthenticated ? (
          <Pressable
            onPress={handleToggleFavorite}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityState={{ selected: isFavorited }}
            accessibilityLabel={
              isFavorited
                ? `Bỏ lưu sản phẩm ${product.name}`
                : `Lưu sản phẩm ${product.name}`
            }
            className={`w-8 h-8 rounded-full items-center justify-center border ${
              isFavorited
                ? "bg-danger-soft border-danger/20"
                : "bg-surface border-line/70"
            }`}
          >
            <Heart
              size={15}
              color={isFavorited ? "#B91C1C" : "#6B6E78"}
              fill={isFavorited ? "#B91C1C" : "transparent"}
            />
          </Pressable>
        ) : null}
      </View>

      <Pressable
        onPress={navigateToDetail}
        accessibilityRole="button"
        accessibilityLabel={product.name}
        className="px-2.5 pt-1.5 active:opacity-90"
      >
        <View className="w-full aspect-square rounded-lg bg-surface-subtle/50 mb-2.5 overflow-hidden items-center justify-center">
          {showImage ? (
            <Image
              source={{ uri: imageUri }}
              resizeMode="contain"
              className="w-full h-full"
              onError={() => setImgError(true)}
            />
          ) : (
            <View className="items-center justify-center p-3 gap-1.5">
              <Smartphone size={34} color="#8E9099" strokeWidth={1.6} />
              <Text
                numberOfLines={1}
                className="text-[10px] font-semibold text-ink-3 uppercase"
              >
                {product.brand || "Smartphone"}
              </Text>
            </View>
          )}
        </View>

        <View className="flex-row flex-wrap gap-1 mb-2">
          {product.keySpecs.slice(0, 2).map((spec, idx) => (
            <View
              key={`${product.id}-spec-${idx}`}
              className="px-1.5 py-0.5 rounded bg-surface-subtle max-w-full"
            >
              <Text
                numberOfLines={1}
                className="text-[10px] font-medium text-ink-2"
              >
                {spec}
              </Text>
            </View>
          ))}
        </View>

        <Text
          numberOfLines={2}
          className="text-[13px] font-semibold text-ink leading-snug min-h-[36px]"
        >
          {product.name}
        </Text>
      </Pressable>

      <View className="px-2.5 py-2 gap-2">
        {product.variants.length > 0 ? (
          <View className="flex-row flex-wrap gap-1">
            {product.variants.slice(0, 3).map((v) => {
              const active = v.id === selectedVariant.id;
              return (
                <Pressable
                  key={v.id}
                  onPress={() => handleSelectVariant(v)}
                  accessibilityRole="button"
                  className={`px-2 py-1 rounded-md border ${
                    active
                      ? "bg-brand border-brand"
                      : "bg-surface border-line"
                  }`}
                >
                  <Text
                    className={`text-[10px] ${
                      active
                        ? "text-ink-inverse font-semibold"
                        : "text-ink-2 font-medium"
                    }`}
                  >
                    {v.storageLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {selectedVariant.colors && selectedVariant.colors.length > 0 ? (
          <View className="flex-row items-center gap-1.5">
            {selectedVariant.colors.slice(0, 4).map((color) => {
              const active = selectedColor?.key === color.key;
              return (
                <Pressable
                  key={color.key}
                  onPress={() => setSelectedColor(color)}
                  hitSlop={4}
                  accessibilityRole="button"
                  accessibilityLabel={color.name}
                  className={`w-4 h-4 rounded-full border ${color.tokenOrClass} ${
                    active ? "border-brand border-2" : "border-line"
                  }`}
                />
              );
            })}
            {selectedColor ? (
              <Text
                numberOfLines={1}
                className="text-[10px] text-ink-3 ml-0.5 flex-1"
              >
                {selectedColor.name}
              </Text>
            ) : null}
          </View>
        ) : null}

        <PriceBlock
          price={selectedVariant.price}
          originalPrice={selectedVariant.originalPrice}
          discountPercent={selectedVariant.discountPercent}
          size="sm"
        />

        <View className="flex-row items-center justify-between pt-1.5 border-t border-line/60 gap-1">
          <AspectScorePill score={product.absaOverall.score} size="sm" />
          <Text
            numberOfLines={1}
            className="text-[10px] text-ink-3 font-medium"
          >
            {formatSoldCount(product.soldCount)}
          </Text>
        </View>
      </View>

      <View className="px-2.5 pb-2.5 pt-2 mt-auto border-t border-line/60 gap-2">
        <View className="flex-row items-center justify-between">
          <Pressable onPress={navigateToDetail} hitSlop={6}>
            <Text className="text-[11px] font-semibold text-ink-2 underline">
              Chi tiết
            </Text>
          </Pressable>

          <Pressable
            onPress={handleToggleCompare}
            accessibilityRole="button"
            accessibilityState={{ selected: isCompared }}
            accessibilityLabel={
              isCompared
                ? `Bỏ so sánh ${product.name}`
                : `Thêm ${product.name} vào so sánh`
            }
            className={`flex-row items-center gap-1 px-2.5 py-1 rounded-md border ${
              isCompared
                ? "bg-brand border-brand"
                : "bg-surface border-line active:bg-surface-subtle"
            }`}
          >
            {isCompared ? (
              <Check size={12} color="#FFFFFF" strokeWidth={2.5} />
            ) : (
              <GitCompare size={12} color="#5A5D68" strokeWidth={2} />
            )}
            <Text
              numberOfLines={1}
              className={`text-[10px] ${
                isCompared
                  ? "text-ink-inverse font-semibold"
                  : "text-ink-2 font-medium"
              }`}
            >
              {isCompared ? "Đã so sánh" : "So sánh"}
            </Text>
          </Pressable>
        </View>

        <View className="flex-row gap-1.5">
          <Pressable
            onPress={() => void handleAddToCart()}
            disabled={!selectedVariant.inStock || isAdding}
            accessibilityRole="button"
            className={`flex-1 h-9 rounded-lg border flex-row items-center justify-center gap-1 px-1.5 ${
              isAdded
                ? "border-success bg-success-soft"
                : "border-line bg-surface active:bg-surface-subtle"
            } ${!selectedVariant.inStock || isAdding ? "opacity-50" : ""}`}
          >
            {isAdding ? (
              <ActivityIndicator size="small" color="#1E1E24" />
            ) : isAdded ? (
              <Check size={13} color="#15803D" />
            ) : (
              <ShoppingCart size={13} color="#5A5D68" />
            )}
            <Text
              numberOfLines={1}
              className={`text-[11px] font-semibold ${
                isAdded ? "text-success" : "text-ink-2"
              }`}
            >
              {isAdded ? "Đã thêm" : "+ Giỏ"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void handleBuyNow()}
            disabled={!selectedVariant.inStock || isAdding}
            accessibilityRole="button"
            className={`flex-1 h-9 rounded-lg bg-brand flex-row items-center justify-center gap-1 px-1.5 active:bg-brand-hover ${
              !selectedVariant.inStock || isAdding ? "opacity-50" : ""
            }`}
          >
            <Zap size={13} color="#FFFFFF" />
            <Text
              numberOfLines={1}
              className="text-[11px] font-semibold text-ink-inverse"
            >
              Mua ngay
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
