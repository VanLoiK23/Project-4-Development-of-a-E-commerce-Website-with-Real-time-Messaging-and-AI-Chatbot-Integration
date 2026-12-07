import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Link, useRouter } from "expo-router";
import {
  Minus,
  Plus,
  ShoppingCart,
  Zap,
  GitCompare,
  Check,
  Star,
  Sparkles,
  ArrowDown,
} from "lucide-react-native";
import { Icon } from "@/components/ui/Icon";
import { ProductDetailData, ProductVariantDetail } from "@/types/product-detail";
import { formatVND, formatSoldCount } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

export interface ProductPurchaseInfoProps {
  product: ProductDetailData;
  selectedVariant: ProductVariantDetail;
  onSelectVariant: (variant: ProductVariantDetail) => void;
  onReviewsPress?: () => void;
  className?: string;
}

export function ProductPurchaseInfo({
  product,
  selectedVariant,
  onSelectVariant,
  onReviewsPress,
  className,
}: ProductPurchaseInfoProps) {
  const authContext = useAuth();
  const auth = authContext?.auth ?? { isAuthenticated: false, user: null };
  const router = useRouter();

  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [cartSuccessMessage, setCartSuccessMessage] = useState<string | null>(null);

  const uniqueRomLabels = useMemo(() => {
    const list = product.rawVariants.map((v) => v.romLabel);
    return Array.from(new Set(list));
  }, [product.rawVariants]);

  const availableColorsForRom = useMemo(() => {
    return product.rawVariants.filter((v) => v.romLabel === selectedVariant.romLabel);
  }, [product.rawVariants, selectedVariant.romLabel]);

  const handleSelectRom = (rom: string) => {
    const matchingColor = product.rawVariants.find(
      (v) => v.romLabel === rom && v.colorName === selectedVariant.colorName
    );
    if (matchingColor) {
      onSelectVariant(matchingColor);
    } else {
      const firstWithRom = product.rawVariants.find((v) => v.romLabel === rom);
      if (firstWithRom) onSelectVariant(firstWithRom);
    }
    setQuantity(1);
  };

  const handleSelectColor = (colorName: string) => {
    const matching = product.rawVariants.find(
      (v) => v.romLabel === selectedVariant.romLabel && v.colorName === colorName
    );
    if (matching) {
      onSelectVariant(matching);
      setQuantity(1);
    }
  };

  const handleDecreaseQuantity = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncreaseQuantity = () => {
    const maxStock = selectedVariant.stockQuantity || 99;
    setQuantity((prev) => Math.min(maxStock, prev + 1));
  };

  const handleAddToCart = async () => {
    if (!auth.isAuthenticated) {
      router.push(`/login?redirect=/products/${product.slug}` as any);
      return;
    }

    setIsAddingToCart(true);
    setCartSuccessMessage(null);

    try {
      const variantId = selectedVariant.maPhienBanSP || Number(selectedVariant.id) || 1;
      const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL || "http://192.168.1.81:8080"}/api/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authContext?.token || ""}`,
        },
        body: JSON.stringify({ variantId, quantity }),
      });

      const data = await res.json();
      if (data.ok) {
        setCartSuccessMessage(data.message || "Đã thêm vào giỏ hàng thành công!");
      } else {
        setCartSuccessMessage(data.message || "Thêm vào giỏ hàng thất bại.");
      }
      setTimeout(() => setCartSuccessMessage(null), 3500);
    } catch {
      setCartSuccessMessage("Đã xảy ra lỗi khi thêm vào giỏ hàng.");
      setTimeout(() => setCartSuccessMessage(null), 3500);
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = () => {
    if (!auth.isAuthenticated) {
      router.push(`/login?redirect=/products/${product.slug}` as any);
      return;
    }

    if (!selectedVariant.inStock || quantity <= 0) return;

    const variantId = selectedVariant.maPhienBanSP || Number(selectedVariant.id) || 1;

    router.push(`/checkout?mode=buy-now&variantId=${variantId}&quantity=${quantity}` as any);
  };

  const currentPrice = selectedVariant.price || product.price;
  const originalPrice = selectedVariant.originalPrice || product.originalPrice;
  const discountPercent =
    selectedVariant.discountPercent !== undefined && selectedVariant.discountPercent > 0
      ? selectedVariant.discountPercent
      : product.discountPercent;
  const topAspect = useMemo(
    () =>
      product.aspects.length > 0
        ? [...product.aspects].sort((a, b) => b.score - a.score)[0]
        : null,
    [product.aspects],
  );

  const inStock = selectedVariant.inStock;
  const stockQuantity = selectedVariant.stockQuantity;

  return (
    <View className={cn("flex flex-col gap-5", className)}>
      {/* Title & Brand */}
      <View className="space-y-1.5">
        <View className="flex items-center gap-2 flex-wrap">
          <Text className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-surface-subtle text-ink-2 uppercase tracking-wide">
            {product.brand}
          </Text>
          {inStock ? (
            <View className="flex items-center gap-1">
              <View className="w-1.5 h-1.5 rounded-full bg-pos" />
              <Text className="text-xs font-medium text-pos">Còn hàng ({stockQuantity} sản phẩm)</Text>
            </View>
          ) : (
            <View className="flex items-center gap-1">
              <View className="w-1.5 h-1.5 rounded-full bg-danger" />
              <Text className="text-xs font-medium text-danger">Tạm hết hàng</Text>
            </View>
          )}
        </View>

        <Text className="text-2xl lg:text-3xl font-bold text-ink leading-tight">{product.name}</Text>

        <View className="flex items-center flex-wrap gap-3 text-sm text-ink-2 pt-0.5">
          <TouchableOpacity onPress={onReviewsPress} accessibilityRole="link">
            <Text className="text-brand underline">
              Tổng số đánh giá: {product.reviewCount}
            </Text>
          </TouchableOpacity>
          <Text className="text-ink-3">•</Text>
          <Text className="text-ink-2 font-medium">{formatSoldCount(product.soldCount)}</Text>
        </View>
      </View>

      {/* Price block */}
      <View className="rounded-xl border border-line/70 bg-surface-subtle/40 p-4 flex items-baseline flex-wrap gap-3">
        <Text className="text-2xl lg:text-4xl font-bold text-danger tracking-tight">{formatVND(currentPrice)}</Text>

        {originalPrice && originalPrice > currentPrice && (
          <Text className="text-sm lg:text-base text-ink-3 line-through">{formatVND(originalPrice)}</Text>
        )}

        {discountPercent !== undefined && discountPercent > 0 && (
          <View className="px-2 py-0.5 rounded-full bg-danger-soft border border-danger/20">
            <Text className="text-xs font-bold text-danger">-{discountPercent}%</Text>
          </View>
        )}
      </View>

      {/* Short Description & Key Specs */}
      {product.sortDesc && (
        <Text className="text-sm text-ink-2 leading-relaxed">{product.sortDesc}</Text>
      )}

      {product.keySpecs && product.keySpecs.length > 0 && (
        <View className="flex flex-wrap gap-1.5 pt-0.5">
          {product.keySpecs.map((spec, i) => (
            <View key={i} className="px-2.5 py-1 rounded-md bg-surface-subtle border border-line/60">
              <Text className="text-xs font-medium text-ink-2">{spec}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Divider */}
      <View className="border-t border-line/70" />

      {/* Variant Selector: ROM / Storage pills */}
      {uniqueRomLabels.length > 0 && (
        <View className="space-y-2">
          <Text className="text-xs font-semibold text-ink uppercase tracking-wider">Dung lượng lưu trữ (ROM):</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {uniqueRomLabels.map((rom) => {
              const active = rom === selectedVariant.romLabel;
              return (
                <TouchableOpacity
                  key={rom}
                  onPress={() => handleSelectRom(rom)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-sm transition-all border",
                    active
                      ? "border-brand bg-brand/5 text-brand font-semibold shadow-xs"
                      : "border-line bg-surface text-ink"
                  )}
                >
                  <Text className={cn(active ? "font-semibold" : "")}>{rom}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Color Selector */}
      {availableColorsForRom.length > 0 && (
        <View className="space-y-2">
          <View className="flex items-center justify-between">
            <Text className="text-xs font-semibold text-ink uppercase tracking-wider">Màu sắc:</Text>
            <Text className="text-xs text-ink-2 font-medium">
              Đang chọn: <Text className="font-semibold text-ink">{selectedVariant.colorName}</Text>
            </Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {availableColorsForRom.map((v) => {
              const active = v.colorName === selectedVariant.colorName;
              const swatchClass = v.colorSwatch?.tokenOrClass || "bg-slate-400";

              return (
                <TouchableOpacity
                  key={v.id}
                  onPress={() => handleSelectColor(v.colorName)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-xl border text-sm transition-all",
                    active
                      ? "border-brand bg-brand/5 text-brand font-semibold ring-1 ring-brand/30 shadow-xs"
                      : "border-line bg-surface text-ink"
                  )}
                >
                  <View className={cn("w-4 h-4 rounded-full border border-line shrink-0", swatchClass)} />
                  <Text>{v.colorName}</Text>
                  {active && <Icon icon={Check} size={14} className="text-brand shrink-0" />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Quantity & CTAs */}
      <View className="space-y-3 pt-2">
        {/* Quantity selector */}
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-xs font-semibold text-ink uppercase tracking-wider">Số lượng:</Text>
          <View className="flex-row items-center rounded-xl border border-line bg-surface shadow-xs">
            <TouchableOpacity
              onPress={handleDecreaseQuantity}
              disabled={quantity <= 1 || !inStock}
              accessibilityRole="button"
              accessibilityLabel="Giảm số lượng"
              className="w-9 h-9 flex-row items-center justify-center"
            >
              <Icon icon={Minus} size={15} />
            </TouchableOpacity>
            <Text className="w-12 text-center text-sm font-semibold text-ink">{quantity}</Text>
            <TouchableOpacity
              onPress={handleIncreaseQuantity}
              disabled={!inStock || (selectedVariant.stockQuantity > 0 && quantity >= selectedVariant.stockQuantity)}
              accessibilityRole="button"
              accessibilityLabel="Tăng số lượng"
              className="w-9 h-9 flex-row items-center justify-center"
            >
              <Icon icon={Plus} size={15} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Buttons Row */}
        <View className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-1">
          {/* Mua ngay CTA */}
          {auth.isAuthenticated ? (
            <>
              <TouchableOpacity
                onPress={handleBuyNow}
                disabled={!inStock}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-sm shadow-xs",
                  inStock
                    ? "bg-brand text-white"
                    : "bg-surface-subtle text-ink-3"
                )}
              >
                <Icon icon={Zap} size={18} />
                <Text
                  className={cn(
                    "text-sm font-bold",
                    inStock ? "text-white" : "text-ink-3",
                  )}
                >
                  {inStock ? "Mua ngay" : "Tạm hết hàng"}
                </Text>
              </TouchableOpacity>

              {/* Thêm vào giỏ hàng CTA */}
              <TouchableOpacity
                onPress={handleAddToCart}
                disabled={!inStock || isAddingToCart}
                className={cn(
                  "flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-semibold text-sm border",
                  inStock
                    ? "border-brand text-brand bg-surface"
                    : "border-line bg-surface-subtle text-ink-3"
                )}
              >
                <Icon icon={ShoppingCart} size={18} />
                <Text
                  className={cn(
                    "text-sm font-semibold",
                    inStock ? "text-brand" : "text-ink-3",
                  )}
                >
                  {isAddingToCart ? "Đang thêm..." : "Thêm vào giỏ hàng"}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              onPress={() => router.push(`/login?redirect=/products/${product.slug}` as any)}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-semibold text-sm bg-ink text-white shadow-xs"
            >
              <Text className="text-sm font-semibold text-white">
                Đăng nhập để mua hàng
              </Text>
            </TouchableOpacity>
          )}

          {/* So sánh CTA */}
          <Link href={`/products/compare/${product.slug}` as any} className="flex items-center justify-center gap-1.5 py-3.5 px-3.5 rounded-xl border border-line bg-surface text-ink-2 shrink-0 text-sm font-medium">
            <Icon icon={GitCompare} size={17} />
            <Text className="text-sm font-medium text-ink-2">So sánh</Text>
          </Link>
        </View>

        {/* Feedback alert after adding to cart */}
        {cartSuccessMessage && (
          <View className="flex items-center gap-2 p-3 rounded-xl bg-pos-soft border border-pos/30 text-pos text-xs font-medium">
            <Icon icon={Check} size={16} className="text-pos shrink-0" />
            <Text className="text-xs font-medium text-pos">
              {cartSuccessMessage}
            </Text>
          </View>
        )}
      </View>

      {/* ABSA Overall Rating Card */}
      <View className="rounded-2xl border border-line/80 bg-surface p-4 space-y-3.5 shadow-xs mt-1">
        <View className="flex items-center justify-between flex-wrap gap-2">
          <View className="flex items-center gap-2">
            <View className="flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-ai-soft border border-ai/30">
              <Icon icon={Sparkles} size={12} className="text-ai-ink" />
            </View>
            <Text className="text-xs font-bold text-ink">Điểm đánh giá trải nghiệm (ABSA)</Text>
          </View>

          <View className="flex items-baseline gap-1">
            <Text className="text-lg font-bold text-ink">{product.absaOverall?.score.toFixed(1) || "0.0"}</Text>
            <Text className="text-xs text-ink-3">/ 5.0</Text>
          </View>
        </View>

        {/* Visual Progress Bar */}
        <View className="w-full bg-surface-subtle h-2.5 rounded-full overflow-hidden">
          <View
            className="h-full rounded-full transition-all duration-500 bg-brand"
            style={{ width: `${Math.min(100, ((product.absaOverall?.score || 0) / 5) * 100)}%` }}
          />
        </View>

        {topAspect && (
          <View className="flex-row items-start gap-2 rounded-xl border border-line/60 bg-surface-subtle/50 p-2.5">
            <Icon icon={Sparkles} size={14} className="mt-0.5 text-ai-ink" />
            <Text className="flex-1 text-xs text-ink-2">
              <Text className="font-semibold text-ink">
                Điểm mạnh nổi bật nhất:{" "}
              </Text>
              {topAspect.displayName} được đánh giá rất cao (
              {topAspect.score.toFixed(1)}/5 với {topAspect.mentionCount} lượt đề cập).
            </Text>
          </View>
        )}

        <View className="pt-1 flex justify-end">
          <TouchableOpacity
            onPress={onReviewsPress}
            accessibilityRole="link"
            className="flex-row items-center gap-1"
          >
            <Star size={12} color="#A1A5AD" fill="#A1A5AD" />
            <Text>Xem chi tiết phân tích từng khía cạnh</Text>
            <Icon icon={ArrowDown} size={12} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}