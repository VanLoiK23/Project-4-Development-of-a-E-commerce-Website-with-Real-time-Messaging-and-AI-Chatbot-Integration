"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  Minus,
  Plus,
  ShoppingCart,
  Zap,
  GitCompare,
  Check,
  Sparkles,
  ArrowDown,
  AlertTriangle,
  Heart,
} from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { ProductDetailData, ProductVariantDetail } from "@/types/product-detail";
import { StorageVariant, ColorSwatch } from "@/types/product";
import { formatVND, formatSoldCount } from "@/lib/formatters";
import { useCompare } from "@/hooks/use-compare";
import { useFavorites } from "@/hooks/use-favorites";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { saveBuyNowItem } from "@/lib/checkout-storage";
import {
  logRecommendationEvent,
  normalizeRecRequestId,
} from "@/api/recommendation";

export interface ProductPurchaseInfoProps {
  product: ProductDetailData;
  selectedVariant: ProductVariantDetail;
  onSelectVariant: (variant: ProductVariantDetail) => void;
  recommendationRequestId?: string | null;
  className?: string;
}

export function ProductPurchaseInfo({
  product,
  selectedVariant,
  onSelectVariant,
  recommendationRequestId,
  className,
}: ProductPurchaseInfoProps) {

  const authContext = useAuth();
  const auth = authContext?.auth ?? { isAuthenticated: false, user: null };

  const router = useRouter();
  const { isInCompare, addToCompare } = useCompare();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { addToCart } = useCart();

  const normalizedRequestId = normalizeRecRequestId(recommendationRequestId);
  const redirectTarget = normalizedRequestId
    ? `/products/${product.slug}?requestId=${encodeURIComponent(normalizedRequestId)}`
    : `/products/${product.slug}`;
  const isFavorited = isFavorite(product.id);

  const [quantity, setQuantity] = useState<number>(1);
  const [isAddingToCart, setIsAddingToCart] = useState<boolean>(false);
  const [cartSuccessMessage, setCartSuccessMessage] = useState<string | null>(null);

  // Group variants by storage/ROM label to present ROM buttons cleanly
  const uniqueRomLabels = useMemo(() => {
    const list = product.rawVariants.map((v) => v.romLabel);
    return Array.from(new Set(list));
  }, [product.rawVariants]);

  // Color options for the currently chosen storage/ROM
  const availableColorsForRom = useMemo(() => {
    return product.rawVariants.filter(
      (v) => v.romLabel === selectedVariant.romLabel
    );
  }, [product.rawVariants, selectedVariant.romLabel]);

  // Handle ROM click: find a variant with that ROM (preferably matching current color, else first)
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

  // Handle Color click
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
      router.push(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
      return;
    }

    setIsAddingToCart(true);
    setCartSuccessMessage(null);

    try {
      const variantId = selectedVariant.maPhienBanSP || Number(selectedVariant.id) || 1;
      const res = await addToCart(variantId, quantity);

      if (res.ok) {
        setCartSuccessMessage(res.message || "Đã thêm vào giỏ hàng thành công!");
        void logRecommendationEvent({
          idSp: product.id,
          event: "add_to_cart",
          requestId: normalizedRequestId,
          isAuthenticated: auth.isAuthenticated,
          userRole: auth.user?.role,
        });
      } else {
        setCartSuccessMessage(res.message || "Thêm vào giỏ hàng thất bại.");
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
      router.push(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
      return;
    }

    if (!inStock || quantity <= 0) return;

    const variantId = selectedVariant.maPhienBanSP || Number(selectedVariant.id) || 1;
    const unitPrice = selectedVariant.price || product.price;
    const itemImage =
      selectedVariant.image ||
      product.image ||
      product.images?.[0] ||
      "/images/placeholder-phone.webp";
    const parsedProductId = Number(product.id);

    saveBuyNowItem({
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

    router.push("/checkout?mode=buy-now");
  };

  const isCompared = isInCompare(product.id);

  const handleToggleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    addToCompare(product, selectedVariant.romLabel, selectedVariant.colorName);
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

  // Find top aspect highlight for ABSA card
  const topAspect = useMemo(() => {
    if (!product.aspects || product.aspects.length === 0) return null;
    return [...product.aspects].sort((a, b) => b.score - a.score)[0];
  }, [product.aspects]);

  const currentPrice = selectedVariant.price || product.price;
  const originalPrice = selectedVariant.originalPrice || product.originalPrice;
  const discountPercent =
    selectedVariant.discountPercent !== undefined && selectedVariant.discountPercent > 0
      ? selectedVariant.discountPercent
      : product.discountPercent;

  const inStock = selectedVariant.inStock;
  const stockQuantity = selectedVariant.stockQuantity;

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      {/* Title & Brand */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-surface-subtle text-ink-2 uppercase tracking-wide">
            {product.brand}
          </span>
          {inStock ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-pos">
              <span className="w-1.5 h-1.5 rounded-full bg-pos" />
              Còn hàng ({stockQuantity} sản phẩm)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-danger">
              <span className="w-1.5 h-1.5 rounded-full bg-danger" />
              Tạm hết hàng
            </span>
          )}
        </div>

        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-ink leading-tight">
          {product.name}
        </h1>

        {/* Meta row: Rating, Reviews, Sold count */}
        <div className="flex items-center flex-wrap gap-3 text-xs sm:text-sm text-ink-2 pt-0.5">
          {/* <div className="flex items-center gap-1 font-semibold text-ink">
            <span className="text-sm font-bold">{product.diemTrungBinhSao.toFixed(1)}</span>
            <div className="flex text-amber-500 fill-amber-500" aria-label={`Đánh giá ${product.diemTrungBinhSao} trên 5 sao`}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Icon
                  key={i}
                  icon={Star}
                  size={14}
                  className={cn(
                    i < Math.round(product.diemTrungBinhSao)
                      ? "text-amber-500 fill-amber-500"
                      : "text-line fill-line"
                  )}
                />
              ))}
            </div>
          </div>

          <span className="text-line">•</span> */}

          <a
            href="#reviews"
            className="hover:text-brand hover:underline underline-offset-2 transition-colors cursor-pointer"
          >
            Tổng số đánh giá:  {product.reviewCount}
          </a>

          <span className="text-line">•</span>

          <span className="text-ink-2 font-medium">
            {formatSoldCount(product.soldCount)}
          </span>
        </div>
      </div>

      {/* Price block */}
      <div className="rounded-xl border border-line/70 bg-surface-subtle/40 p-4 flex items-baseline flex-wrap gap-3">
        <span className="text-2xl sm:text-3xl lg:text-4xl font-bold text-danger tracking-tight">
          {formatVND(currentPrice)}
        </span>

        {originalPrice && originalPrice > currentPrice && (
          <span className="text-sm sm:text-base text-ink-3 line-through">
            {formatVND(originalPrice)}
          </span>
        )}

        {discountPercent !== undefined && discountPercent > 0 && (
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-danger-soft text-danger border border-danger/20">
            -{discountPercent}%
          </span>
        )}
      </div>

      {/* Short Description & Key Specs */}
      {product.sortDesc && (
        <p className="text-sm text-ink-2 leading-relaxed">
          {product.sortDesc}
        </p>
      )}

      {product.keySpecs && product.keySpecs.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {product.keySpecs.map((spec, i) => (
            <span
              key={i}
              className="text-xs font-medium px-2.5 py-1 rounded-md bg-surface-subtle text-ink-2 border border-line/60"
            >
              {spec}
            </span>
          ))}
        </div>
      )}

      {/* Divider */}
      <div className="border-t border-line/70" />

      {/* Variant Selector: ROM / Storage pills */}
      {uniqueRomLabels.length > 0 && (
        <div className="space-y-2">
          <label className="text-xs font-semibold text-ink uppercase tracking-wider block">
            Dung lượng lưu trữ (ROM):
          </label>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Chọn dung lượng">
            {uniqueRomLabels.map((rom) => {
              const active = rom === selectedVariant.romLabel;
              return (
                <button
                  key={rom}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleSelectRom(rom)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-sm transition-all duration-150 cursor-pointer border",
                    "focus-visible:outline-2 focus-visible:outline-brand",
                    active
                      ? "border-brand bg-brand/5 text-brand font-semibold shadow-xs ring-1 ring-brand/20"
                      : "border-line bg-surface text-ink hover:border-ink-3 hover:bg-surface-subtle"
                  )}
                >
                  {rom}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Color Selector */}
      {availableColorsForRom.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-ink uppercase tracking-wider">
              Màu sắc:
            </label>
            <span className="text-xs text-ink-2 font-medium">
              Đang chọn: <span className="font-semibold text-ink">{selectedVariant.colorName}</span>
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Chọn màu sắc">
            {availableColorsForRom.map((v) => {
              const active = v.colorName === selectedVariant.colorName;
              const swatchClass = v.colorSwatch?.tokenOrClass || "bg-slate-400";

              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleSelectColor(v.colorName)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer",
                    "focus-visible:outline-2 focus-visible:outline-brand",
                    active
                      ? "border-brand bg-brand/5 text-brand font-semibold ring-1 ring-brand/30 shadow-xs"
                      : "border-line bg-surface text-ink hover:border-ink-3 hover:bg-surface-subtle"
                  )}
                >
                  <span
                    className={cn(
                      "w-4 h-4 rounded-full border border-line shrink-0",
                      swatchClass
                    )}
                    aria-hidden="true"
                  />
                  <span>{v.colorName}</span>
                  {active && <Icon icon={Check} size={14} className="text-brand shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quantity & CTAs */}
      <div className="space-y-3 pt-2">
        {/* Quantity selector */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-ink uppercase tracking-wider">
            Số lượng:
          </span>
          <div className="flex items-center rounded-xl border border-line bg-surface overflow-hidden shadow-xs">
            <button
              type="button"
              onClick={handleDecreaseQuantity}
              disabled={quantity <= 1 || !inStock}
              aria-label="Giảm số lượng"
              className="w-9 h-9 flex items-center justify-center text-ink hover:bg-surface-subtle transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Icon icon={Minus} size={15} />
            </button>
            <span className="w-12 text-center text-sm font-semibold text-ink select-none">
              {quantity}
            </span>
            <button
              type="button"
              onClick={handleIncreaseQuantity}
              disabled={!inStock || (selectedVariant.stockQuantity > 0 && quantity >= selectedVariant.stockQuantity)}
              aria-label="Tăng số lượng"
              className="w-9 h-9 flex items-center justify-center text-ink hover:bg-surface-subtle transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Icon icon={Plus} size={15} />
            </button>
          </div>
        </div>

        {/* Buttons Row: Mua ngay + Thêm vào giỏ hàng + So sánh */}
        <div className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-1">
          {/* Mua ngay CTA */}
          {auth.isAuthenticated ? (
            <>
              <button
                type="button"
                disabled={!inStock}
                onClick={handleBuyNow}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-bold text-sm sm:text-base text-ink-inverse transition-all duration-200 cursor-pointer shadow-xs",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                  inStock
                    ? "bg-brand hover:bg-brand-hover active:scale-[0.99]"
                    : "bg-surface-subtle text-ink-3 cursor-not-allowed"
                )}
              >
                <Icon icon={Zap} size={18} />
                <span>{inStock ? "Mua ngay" : "Tạm hết hàng"}</span>
              </button>

              {/* Thêm vào giỏ hàng CTA */}
              <button
                type="button"
                disabled={!inStock || isAddingToCart}
                onClick={handleAddToCart}
                className={cn(
                  "flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-semibold text-sm sm:text-base border transition-all duration-200 cursor-pointer",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                  inStock
                    ? "border-brand text-brand bg-surface hover:bg-brand/5 active:scale-[0.99]"
                    : "border-line bg-surface-subtle text-ink-3 cursor-not-allowed"
                )}
              >
                <Icon icon={ShoppingCart} size={18} />
                <span>{isAddingToCart ? "Đang thêm..." : "Thêm vào giỏ hàng"}</span>
              </button>

              {/* Lưu sản phẩm (Heart) CTA - chỉ hiển thị khi đã đăng nhập */}
              <button
                type="button"
                onClick={handleToggleFavorite}
                aria-pressed={isFavorited}
                aria-label={
                  isFavorited
                    ? `Bỏ lưu sản phẩm ${product.name}`
                    : `Lưu sản phẩm ${product.name}`
                }
                title={isFavorited ? "Bỏ lưu sản phẩm" : "Lưu sản phẩm"}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-3.5 px-3.5 rounded-xl border transition-all duration-200 cursor-pointer shrink-0 text-sm font-medium",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                  isFavorited
                    ? "border-danger/30 bg-danger-soft text-danger"
                    : "border-line bg-surface text-ink-2 hover:text-danger hover:border-danger/30 hover:bg-danger-soft/50"
                )}
              >
                <Icon
                  icon={Heart}
                  size={18}
                  className={cn(isFavorited && "fill-current text-danger")}
                />
                <span className="sm:hidden">
                  {isFavorited ? "Đã lưu sản phẩm" : "Lưu sản phẩm"}
                </span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={auth.isAuthenticated}
              onClick={() => {
                router.push(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
              }}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-semibold text-sm sm:text-base transition-all duration-200 shadow-xs",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                "bg-ink text-ink-inverse hover:bg-ink/90 active:scale-[0.99] cursor-pointer",
                "disabled:opacity-50 disabled:cursor-not-allowed"
              )}
            >
              <span>Đăng nhập để mua hàng</span>
            </button>

          )}

          {/* So sánh CTA */}
          <Link
            href={`/products/compare/${product.slug}`}
            onClick={handleToggleCompare}
            title={isCompared ? "Đã có trong danh sách so sánh" : "Thêm vào so sánh"}
            className={cn(
              "flex items-center justify-center gap-1.5 py-3.5 px-3.5 rounded-xl border border-line bg-surface text-ink-2 hover:text-ink hover:bg-surface-subtle transition-all cursor-pointer shrink-0 text-sm font-medium",
              "focus-visible:outline-2 focus-visible:outline-brand",
              isCompared && "border-brand text-brand bg-brand/5"
            )}
          >
            <Icon icon={GitCompare} size={17} />
            <span className="sm:hidden lg:inline">So sánh</span>
          </Link>
        </div>

        {/* Feedback alert after adding to cart */}
        {cartSuccessMessage && (
          <div
            role="status"
            className="flex items-center gap-2 p-3 rounded-xl bg-pos-soft border border-pos/30 text-pos text-xs font-medium animate-fadeIn"
          >
            <Icon icon={Check} size={16} className="text-pos shrink-0" />
            <span>{cartSuccessMessage}</span>
          </div>
        )}
      </div>

      {/* ABSA Overall Rating Card - Replaces Share section completely */}
      <div className="rounded-2xl border border-line/80 bg-surface p-4 sm:p-5 space-y-3.5 shadow-xs mt-1">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-md bg-ai-soft text-ai-ink border border-ai/30">
              <Icon icon={Sparkles} size={12} className="text-ai-ink" />
            </span>
            <span className="text-xs sm:text-sm font-bold text-ink">
              Điểm đánh giá trải nghiệm (ABSA)
            </span>
          </div>

          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold text-ink">
              {product.absaOverall.score.toFixed(1)}
            </span>
            <span className="text-xs text-ink-3">/ 5.0</span>
          </div>
        </div>

        {/* Visual Progress Bar */}
        <div className="w-full bg-surface-subtle h-2.5 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 bg-brand"
            style={{ width: `${Math.min(100, (product.absaOverall.score / 5) * 100)}%` }}
            role="progressbar"
            aria-valuenow={product.absaOverall.score}
            aria-valuemin={0}
            aria-valuemax={5}
            aria-label="Điểm đánh giá ABSA tổng thể"
          />
        </div>

        {/* Highlighted Top Aspect */}
        {topAspect && (
          <div className="flex items-start gap-2 text-xs text-ink-2 bg-surface-subtle/50 rounded-xl p-2.5 border border-line/60">
            <Icon icon={Sparkles} size={14} className="text-ai-ink shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-ink">Điểm mạnh nổi bật nhất: </span>
              <span>
                {topAspect.displayName} được đánh giá rất cao ({topAspect.score.toFixed(1)}/5 với {topAspect.mentionCount} lượt đề cập).
              </span>
            </div>
          </div>
        )}

        {/* Link to reviews */}
        <div className="pt-1 flex justify-end">
          <a
            href="#reviews"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline underline-offset-4"
          >
            <span>Xem chi tiết phân tích từng khía cạnh</span>
            <Icon icon={ArrowDown} size={12} />
          </a>
        </div>
      </div>
    </div>
  );
}
