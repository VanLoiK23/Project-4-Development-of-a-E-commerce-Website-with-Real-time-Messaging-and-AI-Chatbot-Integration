"use client";

import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, ShieldCheck, Sparkles } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { PhonePlaceholder } from "@/mocks/phone-placeholder";
import { cn } from "@/lib/utils";

export interface ProductGalleryProps {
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
  // Ensure we have at least one valid image
  const validImages = Array.isArray(images) && images.length > 0 ? images : [];
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});

  // When variant changes with a specific image, sync to that image if found
  useEffect(() => {
    if (selectedVariantImage) {
      const idx = validImages.findIndex((img) => img === selectedVariantImage);
      if (idx !== -1) {
        setSelectedIndex(idx);
      }
    }
  }, [selectedVariantImage, validImages]);

  const activeImage = validImages[selectedIndex] || validImages[0] || "";
  const isCurrentFailed = imageErrors[selectedIndex];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIndex((prev) => (prev > 0 ? prev - 1 : validImages.length - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIndex((prev) => (prev < validImages.length - 1 ? prev + 1 : 0));
  };

  const handleImageError = (index: number) => {
    setImageErrors((prev) => ({ ...prev, [index]: true }));
  };

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {/* Main Image Box */}
      <div className="relative aspect-square w-full rounded-2xl border border-line bg-surface p-4 sm:p-8 flex items-center justify-center overflow-hidden group shadow-xs">
        {/* Floating Badges */}
        <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5 items-start pointer-events-none">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-surface/90 text-ink border border-line/80 backdrop-blur-xs shadow-xs">
            <Icon icon={ShieldCheck} size={13} className="text-pos" />
            <span>Chính hãng 100%</span>
          </span>
          {selectedColorName && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-surface-subtle text-ink-2">
              <span className="w-1.5 h-1.5 rounded-full bg-brand" />
              {selectedColorName}
            </span>
          )}
        </div>

        {/* Display Main Image or Fallback */}
        {activeImage && !isCurrentFailed ? (
          <img
            src={activeImage}
            alt={`${productName} - Ảnh ${selectedIndex + 1}`}
            onError={() => handleImageError(selectedIndex)}
            className="w-full h-full object-contain max-h-[440px] transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-8">
            <PhonePlaceholder brand={brandName} name={productName} />
          </div>
        )}

        {/* Navigation arrows (shown when > 1 image) */}
        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Xem ảnh trước"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/85 hover:bg-surface border border-line/80 text-ink shadow-xs flex items-center justify-center transition-opacity opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
            >
              <Icon icon={ChevronLeft} size={20} />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Xem ảnh tiếp theo"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/85 hover:bg-surface border border-line/80 text-ink shadow-xs flex items-center justify-center transition-opacity opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
            >
              <Icon icon={ChevronRight} size={20} />
            </button>
          </>
        )}

        {/* Image Counter indicator */}
        {validImages.length > 1 && (
          <div className="absolute bottom-3 right-3 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-ink/70 text-ink-inverse backdrop-blur-xs select-none">
            {selectedIndex + 1} / {validImages.length}
          </div>
        )}
      </div>

      {/* Thumbnails Row */}
      {validImages.length > 1 && (
        <div
          className="flex items-center gap-3 overflow-x-auto pb-1.5 pt-0.5 scrollbar-thin"
          role="tablist"
          aria-label="Danh sách ảnh thu nhỏ"
        >
          {validImages.map((img, idx) => {
            const isSelected = idx === selectedIndex;
            const hasError = imageErrors[idx];

            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Chọn ảnh ${idx + 1}`}
                onClick={() => setSelectedIndex(idx)}
                className={cn(
                  "relative w-18 h-18 sm:w-20 sm:h-20 rounded-xl border-2 bg-surface p-1.5 flex items-center justify-center shrink-0 transition-all duration-150 cursor-pointer overflow-hidden",
                  "focus-visible:outline-2 focus-visible:outline-brand",
                  isSelected
                    ? "border-brand shadow-xs ring-1 ring-brand/30 scale-102 opacity-100"
                    : "border-line hover:border-ink-3 opacity-70 hover:opacity-100"
                )}
              >
                {!hasError ? (
                  <img
                    src={img}
                    alt={`${productName} thumbnail ${idx + 1}`}
                    onError={() => handleImageError(idx)}
                    className="w-full h-full object-contain rounded-lg"
                  />
                ) : (
                  <div className="text-[10px] text-ink-3 text-center">Ảnh {idx + 1}</div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
