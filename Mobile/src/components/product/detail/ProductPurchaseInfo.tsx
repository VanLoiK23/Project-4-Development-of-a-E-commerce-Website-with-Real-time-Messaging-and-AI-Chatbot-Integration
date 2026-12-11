import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  AlertTriangle,
  ArrowDown,
  Check,
  GitCompare,
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  Sparkles,
  Zap,
} from "lucide-react-native";
import {
  logRecommendationEvent,
  normalizeRecRequestId,
} from "@/api/recommendation";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useCompare } from "@/context/CompareContext";
import { useFavorites } from "@/hooks/use-favorites";
import { saveBuyNowItem } from "@/lib/checkout-storage";
import { formatSoldCount, formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  ProductDetailData,
  ProductVariantDetail,
} from "@/types/product-detail";

export interface ProductPurchaseInfoProps {
  product: ProductDetailData;
  selectedVariant: ProductVariantDetail;
  onSelectVariant: (variant: ProductVariantDetail) => void;
  recommendationRequestId?: string | null;
  onReviewsPress?: () => void;
  className?: string;
}

export function ProductPurchaseInfo({
  product,
  selectedVariant,
  onSelectVariant,
  recommendationRequestId,
  onReviewsPress,
  className,
}: ProductPurchaseInfoProps) {
  const { auth } = useAuth();
  const { addToCart } = useCart();
  const { isInCompare, addToCompare } = useCompare();
  const { isFavorite, toggleFavorite } = useFavorites();
  const router = useRouter();

  const normalizedRequestId = normalizeRecRequestId(recommendationRequestId);
  const redirectTarget = normalizedRequestId
    ? `/products/${product.slug}?requestId=${encodeURIComponent(normalizedRequestId)}`
    : `/products/${product.slug}`;

  const isFavorited = isFavorite(product.id);
  const isCompared = isInCompare(product.id);

  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [cartFeedback, setCartFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const uniqueRomLabels = useMemo(() => {
    const list = (product.rawVariants ?? []).map((v) => v.romLabel);
    return Array.from(new Set(list));
  }, [product.rawVariants]);

  const availableColorsForRom = useMemo(() => {
    return (product.rawVariants ?? []).filter(
      (v) => v.romLabel === selectedVariant.romLabel
    );
  }, [product.rawVariants, selectedVariant.romLabel]);

  const handleSelectRom = (rom: string) => {
    const matchingColor = (product.rawVariants ?? []).find(
      (v) => v.romLabel === rom && v.colorName === selectedVariant.colorName
    );
    if (matchingColor) {
      onSelectVariant(matchingColor);
    } else {
      const firstWithRom = (product.rawVariants ?? []).find(
        (v) => v.romLabel === rom
      );
      if (firstWithRom) onSelectVariant(firstWithRom);
    }
    setQuantity(1);
  };

  const handleSelectColor = (colorName: string) => {
    const matching = (product.rawVariants ?? []).find(
      (v) =>
        v.romLabel === selectedVariant.romLabel && v.colorName === colorName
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

  const navigateToLogin = () => {
    router.push({
      pathname: "/(auth)/login",
      params: { next: redirectTarget },
    } as any);
  };

  const handleAddToCart = async () => {
    if (!auth.isAuthenticated) {
      navigateToLogin();
      return;
    }

    setIsAddingToCart(true);
    setCartFeedback(null);

    try {
      const variantId =
        selectedVariant.maPhienBanSP || Number(selectedVariant.id) || 1;
      const res = await addToCart(variantId, quantity);

      if (res.ok) {
        setCartFeedback({
          ok: true,
          message: res.message || "Đã thêm vào giỏ hàng thành công!",
        });
        void logRecommendationEvent({
          idSp: product.id,
          event: "add_to_cart",
          requestId: normalizedRequestId,
          isAuthenticated: auth.isAuthenticated,
          userRole: auth.user?.role,
        });
      } else {
        setCartFeedback({
          ok: false,
          message: res.message || "Thêm vào giỏ hàng thất bại.",
        });
      }
      setTimeout(() => setCartFeedback(null), 3500);
    } catch {
      setCartFeedback({
        ok: false,
        message: "Đã xảy ra lỗi khi thêm vào giỏ hàng.",
      });
      setTimeout(() => setCartFeedback(null), 3500);
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!auth.isAuthenticated) {
      navigateToLogin();
      return;
    }

    if (!selectedVariant.inStock || quantity <= 0) return;

    const variantId =
      selectedVariant.maPhienBanSP || Number(selectedVariant.id) || 1;
    const unitPrice = selectedVariant.price || product.price;
    const itemImage =
      selectedVariant.image ||
      product.image ||
      product.images?.[0] ||
      "";
    const parsedProductId = Number(product.id);

    await saveBuyNowItem({
      maPhienBanSp: variantId,
      soluong: quantity,
      productId: Number.isFinite(parsedProductId) ? parsedProductId : undefined,
      productName: product.name,
      productSlug: product.slug,
      image: itemImage,
      price: unitPrice,
      ramLabel: selectedVariant.ramLabel,
      romLabel: selectedVariant.romLabel,
      colorName: selectedVariant.colorName,
      stockQuantity: selectedVariant.stockQuantity,
    });

    router.push({
      pathname: "/checkout" as never,
      params: {
        mode: "buy_now",
        maPhienBanSp: String(variantId),
        soluong: String(quantity),
        ...(Number.isFinite(parsedProductId)
          ? { productId: String(parsedProductId) }
          : {}),
        productName: product.name,
        productSlug: product.slug,
        image: itemImage,
        price: String(unitPrice),
        ...(selectedVariant.ramLabel
          ? { ramLabel: selectedVariant.ramLabel }
          : {}),
        ...(selectedVariant.romLabel
          ? { romLabel: selectedVariant.romLabel }
          : {}),
        ...(selectedVariant.colorName
          ? { colorName: selectedVariant.colorName }
          : {}),
        ...(selectedVariant.stockQuantity > 0
          ? { stockQuantity: String(selectedVariant.stockQuantity) }
          : {}),
      },
    });
  };

  const handleToggleCompare = () => {
    addToCompare(
      product,
      selectedVariant.romLabel,
      selectedVariant.colorName,
      selectedVariant.maPhienBanSP
    );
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

  const topAspect = useMemo(() => {
    if (!product.aspects || product.aspects.length === 0) return null;
    return [...product.aspects].sort((a, b) => b.score - a.score)[0];
  }, [product.aspects]);

  const currentPrice = selectedVariant.price || product.price;
  const originalPrice = selectedVariant.originalPrice || product.originalPrice;
  const discountPercent =
    selectedVariant.discountPercent !== undefined &&
    selectedVariant.discountPercent > 0
      ? selectedVariant.discountPercent
      : product.discountPercent;

  const inStock = selectedVariant.inStock;
  const stockQuantity = selectedVariant.stockQuantity ?? 0;
  const absaScore = Number(product.absaOverall?.score ?? 0);

  return (
    <View className={cn("gap-5", className)}>
      <View className="gap-2">
        <View className="flex-row items-center gap-2 flex-wrap">
          {product.brand ? (
            <View className="px-2.5 py-0.5 rounded-full bg-surface-subtle">
              <Text className="text-xs font-semibold text-ink-2 uppercase tracking-wide">
                {product.brand}
              </Text>
            </View>
          ) : null}

          {inStock ? (
            <View className="flex-row items-center gap-1.5">
              <View className="w-1.5 h-1.5 rounded-full bg-pos" />
              <Text className="text-xs font-medium text-pos">
                Còn hàng ({stockQuantity} sản phẩm)
              </Text>
            </View>
          ) : (
            <View className="flex-row items-center gap-1.5">
              <View className="w-1.5 h-1.5 rounded-full bg-danger" />
              <Text className="text-xs font-medium text-danger">
                Tạm hết hàng
              </Text>
            </View>
          )}
        </View>

        <Text className="text-2xl font-bold text-ink leading-tight">
          {product.name}
        </Text>

        <View className="flex-row items-center flex-wrap gap-2.5 pt-0.5">
          <TouchableOpacity
            onPress={onReviewsPress}
            accessibilityRole="link"
            hitSlop={6}
          >
            <Text className="text-xs font-medium text-brand underline">
              Tổng số đánh giá: {product.reviewCount ?? 0}
            </Text>
          </TouchableOpacity>
          <Text className="text-xs text-ink-3">•</Text>
          <Text className="text-xs text-ink-2 font-medium">
            {formatSoldCount(product.soldCount ?? 0)}
          </Text>
        </View>
      </View>

      <View className="rounded-xl border border-line/70 bg-surface-subtle/40 p-4 flex-row items-baseline flex-wrap gap-2.5">
        <Text className="text-2xl font-bold text-danger tracking-tight">
          {formatVND(currentPrice)}
        </Text>

        {originalPrice !== undefined && originalPrice > currentPrice ? (
          <Text className="text-sm text-ink-3 line-through">
            {formatVND(originalPrice)}
          </Text>
        ) : null}

        {discountPercent !== undefined && discountPercent > 0 ? (
          <View className="px-2 py-0.5 rounded-full bg-danger-soft border border-danger/20">
            <Text className="text-xs font-bold text-danger">
              -{discountPercent}%
            </Text>
          </View>
        ) : null}
      </View>

      {product.sortDesc ? (
        <Text className="text-sm text-ink-2 leading-relaxed">
          {product.sortDesc}
        </Text>
      ) : null}

      {product.keySpecs && product.keySpecs.length > 0 ? (
        <View className="flex-row flex-wrap gap-1.5">
          {product.keySpecs.map((spec, i) => (
            <View
              key={`${spec}-${i}`}
              className="px-2.5 py-1 rounded-md bg-surface-subtle border border-line/60"
            >
              <Text className="text-xs font-medium text-ink-2">{spec}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View className="border-t border-line/70" />

      {uniqueRomLabels.length > 0 ? (
        <View className="gap-2">
          <Text className="text-xs font-semibold text-ink uppercase tracking-wider">
            Dung lượng lưu trữ (ROM):
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {uniqueRomLabels.map((rom) => {
              const active = rom === selectedVariant.romLabel;
              return (
                <Pressable
                  key={rom}
                  onPress={() => handleSelectRom(rom)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  className={cn(
                    "px-4 py-2 rounded-xl border",
                    active
                      ? "border-brand bg-brand/5"
                      : "border-line bg-surface active:bg-surface-subtle"
                  )}
                >
                  <Text
                    className={cn(
                      "text-sm",
                      active
                        ? "font-semibold text-brand"
                        : "font-medium text-ink"
                    )}
                  >
                    {rom}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {availableColorsForRom.length > 0 ? (
        <View className="gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-xs font-semibold text-ink uppercase tracking-wider">
              Màu sắc:
            </Text>
            <Text className="text-xs text-ink-2 font-medium">
              Đang chọn:{" "}
              <Text className="font-semibold text-ink">
                {selectedVariant.colorName}
              </Text>
            </Text>
          </View>

          <View className="flex-row flex-wrap gap-2.5">
            {availableColorsForRom.map((v) => {
              const active = v.colorName === selectedVariant.colorName;
              const swatchClass =
                v.colorSwatch?.tokenOrClass || "bg-slate-400";

              return (
                <Pressable
                  key={v.id}
                  onPress={() => handleSelectColor(v.colorName)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  className={cn(
                    "flex-row items-center gap-2 px-3 py-2 rounded-xl border",
                    active
                      ? "border-brand bg-brand/5"
                      : "border-line bg-surface active:bg-surface-subtle"
                  )}
                >
                  <View
                    className={cn(
                      "w-4 h-4 rounded-full border border-line shrink-0",
                      swatchClass
                    )}
                  />
                  <Text
                    className={cn(
                      "text-xs",
                      active
                        ? "font-semibold text-brand"
                        : "font-medium text-ink"
                    )}
                  >
                    {v.colorName}
                  </Text>
                  {active ? <Check size={14} color="#1E1E24" /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <View className="gap-3 pt-1">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-xs font-semibold text-ink uppercase tracking-wider">
            Số lượng:
          </Text>
          <View className="flex-row items-center rounded-xl border border-line bg-surface overflow-hidden">
            <TouchableOpacity
              onPress={handleDecreaseQuantity}
              disabled={quantity <= 1 || !inStock}
              accessibilityRole="button"
              accessibilityLabel="Giảm số lượng"
              className={cn(
                "w-10 h-10 items-center justify-center",
                (quantity <= 1 || !inStock) && "opacity-40"
              )}
            >
              <Minus size={15} color="#1E1E24" />
            </TouchableOpacity>
            <Text className="w-12 text-center text-sm font-semibold text-ink">
              {quantity}
            </Text>
            <TouchableOpacity
              onPress={handleIncreaseQuantity}
              disabled={
                !inStock ||
                (stockQuantity > 0 && quantity >= stockQuantity)
              }
              accessibilityRole="button"
              accessibilityLabel="Tăng số lượng"
              className={cn(
                "w-10 h-10 items-center justify-center",
                (!inStock ||
                  (stockQuantity > 0 && quantity >= stockQuantity)) &&
                  "opacity-40"
              )}
            >
              <Plus size={15} color="#1E1E24" />
            </TouchableOpacity>
          </View>
        </View>

        <View className="gap-2.5 pt-1">
          {auth.isAuthenticated ? (
            <>
              <View className="flex-row gap-2.5">
                <Pressable
                  onPress={() => void handleBuyNow()}
                  disabled={!inStock}
                  accessibilityRole="button"
                  className={cn(
                    "flex-1 h-12 flex-row items-center justify-center gap-2 px-4 rounded-xl",
                    inStock
                      ? "bg-brand active:bg-brand-hover"
                      : "bg-surface-subtle opacity-60"
                  )}
                >
                  <Zap size={17} color={inStock ? "#FFFFFF" : "#6B6E78"} />
                  <Text
                    numberOfLines={1}
                    className={cn(
                      "text-sm font-bold",
                      inStock ? "text-ink-inverse" : "text-ink-3"
                    )}
                  >
                    {inStock ? "Mua ngay" : "Tạm hết hàng"}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleAddToCart()}
                  disabled={!inStock || isAddingToCart}
                  accessibilityRole="button"
                  className={cn(
                    "flex-1 h-12 flex-row items-center justify-center gap-2 px-4 rounded-xl border",
                    inStock
                      ? "border-brand bg-surface active:bg-surface-subtle"
                      : "border-line bg-surface-subtle opacity-60"
                  )}
                >
                  {isAddingToCart ? (
                    <ActivityIndicator size="small" color="#1E1E24" />
                  ) : (
                    <ShoppingCart
                      size={17}
                      color={inStock ? "#1E1E24" : "#6B6E78"}
                    />
                  )}
                  <Text
                    numberOfLines={1}
                    className={cn(
                      "text-sm font-semibold",
                      inStock ? "text-brand" : "text-ink-3"
                    )}
                  >
                    {isAddingToCart ? "Đang thêm..." : "Thêm vào giỏ"}
                  </Text>
                </Pressable>
              </View>

              <View className="flex-row gap-2.5">
                <Pressable
                  onPress={handleToggleFavorite}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isFavorited }}
                  accessibilityLabel={
                    isFavorited
                      ? `Bỏ lưu sản phẩm ${product.name}`
                      : `Lưu sản phẩm ${product.name}`
                  }
                  className={cn(
                    "flex-1 h-11 flex-row items-center justify-center gap-2 px-3.5 rounded-xl border",
                    isFavorited
                      ? "border-danger/30 bg-danger-soft"
                      : "border-line bg-surface active:bg-surface-subtle"
                  )}
                >
                  <Heart
                    size={17}
                    color={isFavorited ? "#B91C1C" : "#5A5D68"}
                    fill={isFavorited ? "#B91C1C" : "transparent"}
                  />
                  <Text
                    numberOfLines={1}
                    className={cn(
                      "text-xs font-semibold",
                      isFavorited ? "text-danger" : "text-ink-2"
                    )}
                  >
                    {isFavorited ? "Đã lưu sản phẩm" : "Lưu sản phẩm"}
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
                  className={cn(
                    "flex-1 h-11 flex-row items-center justify-center gap-2 px-3.5 rounded-xl border",
                    isCompared
                      ? "border-brand bg-brand"
                      : "border-line bg-surface active:bg-surface-subtle"
                  )}
                >
                  {isCompared ? (
                    <Check size={16} color="#FFFFFF" />
                  ) : (
                    <GitCompare size={16} color="#5A5D68" />
                  )}
                  <Text
                    numberOfLines={1}
                    className={cn(
                      "text-xs font-semibold",
                      isCompared ? "text-ink-inverse" : "text-ink-2"
                    )}
                  >
                    {isCompared ? "Đã thêm so sánh" : "So sánh"}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View className="flex-row gap-2.5">
              <Pressable
                onPress={navigateToLogin}
                accessibilityRole="button"
                className="flex-1 h-12 flex-row items-center justify-center gap-2 px-5 rounded-xl bg-ink active:opacity-90"
              >
                <Text className="text-sm font-semibold text-ink-inverse">
                  Đăng nhập để mua hàng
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
                className={cn(
                  "h-12 flex-row items-center justify-center gap-1.5 px-4 rounded-xl border",
                  isCompared
                    ? "border-brand bg-brand"
                    : "border-line bg-surface active:bg-surface-subtle"
                )}
              >
                {isCompared ? (
                  <Check size={16} color="#FFFFFF" />
                ) : (
                  <GitCompare size={16} color="#5A5D68" />
                )}
                <Text
                  className={cn(
                    "text-xs font-semibold",
                    isCompared ? "text-ink-inverse" : "text-ink-2"
                  )}
                >
                  {isCompared ? "Đã so sánh" : "So sánh"}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {cartFeedback ? (
          <View
            className={cn(
              "flex-row items-center gap-2 p-3 rounded-xl border",
              cartFeedback.ok
                ? "bg-pos-soft border-pos/30"
                : "bg-danger-soft border-danger/30"
            )}
          >
            {cartFeedback.ok ? (
              <Check size={16} color="#15803D" />
            ) : (
              <AlertTriangle size={16} color="#B91C1C" />
            )}
            <Text
              className={cn(
                "flex-1 text-xs font-medium",
                cartFeedback.ok ? "text-pos" : "text-danger"
              )}
            >
              {cartFeedback.message}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="rounded-2xl border border-line/80 bg-surface p-4 gap-3.5 mt-1">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2 flex-1">
            <View className="px-2 py-1 rounded-md bg-ai-soft border border-ai/30">
              <Sparkles size={12} color="#7C3A06" />
            </View>
            <Text className="text-xs font-bold text-ink flex-1">
              Điểm đánh giá trải nghiệm (ABSA)
            </Text>
          </View>

          <View className="flex-row items-baseline gap-1">
            <Text className="text-lg font-bold text-ink">
              {absaScore.toFixed(1)}
            </Text>
            <Text className="text-xs text-ink-3">/ 5.0</Text>
          </View>
        </View>

        <View className="w-full bg-surface-subtle h-2.5 rounded-full overflow-hidden">
          <View
            className="h-full rounded-full bg-brand"
            style={{ width: `${Math.min(100, (absaScore / 5) * 100)}%` }}
          />
        </View>

        {topAspect ? (
          <View className="flex-row items-start gap-2 rounded-xl border border-line/60 bg-surface-subtle/50 p-2.5">
            <View className="mt-0.5">
              <Sparkles size={14} color="#7C3A06" />
            </View>
            <Text className="flex-1 text-xs text-ink-2 leading-relaxed">
              <Text className="font-semibold text-ink">
                Điểm mạnh nổi bật nhất:{" "}
              </Text>
              {topAspect.displayName} được đánh giá rất cao (
              {Number(topAspect.score ?? 0).toFixed(1)}/5 với{" "}
              {topAspect.mentionCount ?? 0} lượt đề cập).
            </Text>
          </View>
        ) : null}

        <View className="pt-0.5 items-end">
          <TouchableOpacity
            onPress={onReviewsPress}
            accessibilityRole="link"
            hitSlop={6}
            className="flex-row items-center gap-1"
          >
            <Text className="text-xs font-semibold text-brand underline">
              Xem chi tiết phân tích từng khía cạnh
            </Text>
            <ArrowDown size={12} color="#1E1E24" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
