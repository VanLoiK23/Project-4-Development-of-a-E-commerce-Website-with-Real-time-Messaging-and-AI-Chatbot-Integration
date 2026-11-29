"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { Product } from "@/types/product";
import { ProductCard } from "@/components/product/ProductCard";
import { cn } from "@/lib/utils";

export interface RelatedProductsSectionProps {
  products: Product[];
  categoryType?: string;
  brandName?: string;
  className?: string;
}

export function RelatedProductsSection({
  products,
  categoryType,
  brandName,
  className,
}: RelatedProductsSectionProps) {
  if (!products || products.length === 0) {
    return null;
  }

  const seeAllUrl = brandName
    ? `/products?brand=${encodeURIComponent(brandName)}`
    : categoryType
    ? `/products?collection=${encodeURIComponent(categoryType)}`
    : "/products";

  return (
    <section className={cn("space-y-5 pt-6", className)} aria-labelledby="related-products-heading">
      <div className="flex items-center justify-between">
        <div>
          <h2 id="related-products-heading" className="text-xl sm:text-2xl font-bold text-ink">
            Sản phẩm tương tự
          </h2>
          <p className="text-xs sm:text-sm text-ink-3 mt-0.5">
            Các dòng máy cùng phân khúc hoặc thương hiệu bạn có thể quan tâm
          </p>
        </div>

        <Link
          href={seeAllUrl}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand hover:underline underline-offset-4 group cursor-pointer"
        >
          <span>Xem tất cả</span>
          <Icon
            icon={ArrowRight}
            size={16}
            className="group-hover:translate-x-0.5 transition-transform"
          />
        </Link>
      </div>

      {/* Responsive Grid reusing ProductCard directly */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
