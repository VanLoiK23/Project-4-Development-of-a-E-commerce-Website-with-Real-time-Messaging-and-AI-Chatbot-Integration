"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { ProductDetailData, ProductVariantDetail } from "@/types/product-detail";
import { Product } from "@/types/product";
import { ProductGallery } from "./ProductGallery";
import { ProductPurchaseInfo } from "./ProductPurchaseInfo";
import { ProductSpecsAccordion } from "./ProductSpecsAccordion";
import { ProductAbsaReviews } from "./ProductAbsaReviews";
import { RelatedProductsSection } from "./RelatedProductsSection";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import {
  logRecommendationEvent,
  normalizeRecRequestId,
} from "@/api/recommendation";

export interface ProductDetailViewProps {
  product: ProductDetailData;
  relatedProducts: Product[];
  recommendationRequestId?: string | null;
  className?: string;
}

export function ProductDetailView({
  product,
  relatedProducts,
  recommendationRequestId,
  className,
}: ProductDetailViewProps) {
  const { auth, isAppLoading } = useAuth();
  const normalizedRequestId = normalizeRecRequestId(recommendationRequestId);
  const loggedClickKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (isAppLoading || !auth.isAuthenticated) return;

    const clickKey = `${product.id}:${normalizedRequestId ?? "organic"}`;
    if (loggedClickKeyRef.current === clickKey) return;
    loggedClickKeyRef.current = clickKey;

    void logRecommendationEvent({
      idSp: product.id,
      event: "click",
      requestId: normalizedRequestId,
      isAuthenticated: auth.isAuthenticated,
      userRole: auth.user?.role,
    });
  }, [
    isAppLoading,
    auth.isAuthenticated,
    auth.user?.role,
    product.id,
    normalizedRequestId,
  ]);
  // Initialize with first rawVariant or fallback to basic variant
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantDetail>(() => {
    if (product.rawVariants && product.rawVariants.length > 0) {
      return product.rawVariants[0];
    }
    return {
      id: `default-${product.id}`,
      maPhienBanSP: 1,
      romLabel: "256 GB",
      ramLabel: "8 GB",
      colorName: "Tiêu chuẩn",
      price: product.price,
      originalPrice: product.originalPrice,
      discountPercent: product.discountPercent,
      stockQuantity: product.stockQuantity ?? 10,
      inStock: product.inStock,
    };
  });

  return (
    <div className={cn("space-y-10 sm:space-y-12", className)}>
      {/* Breadcrumb Navigation */}
      <nav aria-label="Đường dẫn trang" className="text-xs sm:text-sm text-ink-3">
        <ol className="flex items-center flex-wrap gap-1.5">
          <li className="flex items-center gap-1.5">
            <Link
              href="/"
              className="hover:text-ink transition-colors flex items-center gap-1"
            >
              <Icon icon={Home} size={14} />
              <span>Trang chủ</span>
            </Link>
            <Icon icon={ChevronRight} size={13} className="text-line" />
          </li>
          <li className="flex items-center gap-1.5">
            <Link
              href="/products"
              className="hover:text-ink transition-colors"
            >
              Điện thoại
            </Link>
            <Icon icon={ChevronRight} size={13} className="text-line" />
          </li>
          {product.brand && (
            <li className="flex items-center gap-1.5">
              <Link
                href={`/products?brand=${encodeURIComponent(product.brand)}`}
                className="hover:text-ink transition-colors"
              >
                {product.brand}
              </Link>
              <Icon icon={ChevronRight} size={13} className="text-line" />
            </li>
          )}
          <li className="font-semibold text-ink truncate max-w-[200px] sm:max-w-md">
            {product.name}
          </li>
        </ol>
      </nav>

      {/* 1. Hero Section: 2 Columns on Desktop, 1 on Mobile */}
      <section
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
        aria-label="Thông tin sản phẩm và mua hàng"
      >
        {/* Left column: Product Image Gallery */}
        <div className="lg:col-span-6 xl:col-span-6 lg:sticky lg:top-24">
          <ProductGallery
            images={product.images}
            productName={product.name}
            brandName={product.brand}
            selectedColorName={selectedVariant.colorName}
            selectedVariantImage={selectedVariant.image}
          />
        </div>

        {/* Right column: Purchase Box & Information */}
        <div className="lg:col-span-6 xl:col-span-6">
          <ProductPurchaseInfo
            product={product}
            selectedVariant={selectedVariant}
            onSelectVariant={setSelectedVariant}
            recommendationRequestId={normalizedRequestId}
          />
        </div>
      </section>

      {/* Divider */}
      <div className="border-t border-line/70" />

      {/* 2. Technical Specs Accordion (2 Columns) */}
      <section aria-labelledby="specs-heading">
        <ProductSpecsAccordion
          product={product}
          selectedVariant={selectedVariant}
        />
      </section>

      {/* Divider */}
      <div className="border-t border-line/70" />

      {/* 3. Product Reviews & ABSA Section */}
      <section aria-labelledby="reviews">
        <ProductAbsaReviews product={product} />
      </section>

      {/* Divider */}
      <div className="border-t border-line/70" />

      {/* 4. Related Products Section */}
      <section aria-labelledby="related-products-heading">
        <RelatedProductsSection
          products={relatedProducts}
          categoryType={product.categoryType}
          brandName={product.brand}
        />
      </section>
    </div>
  );
}
