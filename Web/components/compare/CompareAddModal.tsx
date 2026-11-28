"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, X, Plus, Check, Loader2 } from "lucide-react";
import { CompareProductItem, CompareVariant, searchProductsForCompare } from "@/api/compare";
import { formatVND } from "@/lib/formatters";
import { Icon } from "@/components/ui/Icon";
import { PhonePlaceholder } from "@/mocks/phone-placeholder";
import { cn } from "@/lib/utils";

export interface CompareAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProduct: (product: CompareProductItem, variant: CompareVariant) => void;
  existingSlugs: string[];
  totalComparing: number;
}

const BRAND_FILTERS = ["Tất cả", "Apple", "Samsung", "OPPO", "Xiaomi"];

export function CompareAddModal({
  isOpen,
  onClose,
  onAddProduct,
  existingSlugs,
  totalComparing,
}: CompareAddModalProps) {
  const [keyword, setKeyword] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("Tất cả");
  const [products, setProducts] = useState<CompareProductItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Map to store currently selected variant for each product by product ID
  const [selectedVariants, setSelectedVariants] = useState<Record<number, CompareVariant>>({});

  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Load products whenever keyword or selectedBrand changes (debounced)
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    searchDebounceRef.current = setTimeout(async () => {
      setLoading(true);
      const res = await searchProductsForCompare(keyword, selectedBrand);
      if (res.ok) {
        setProducts(res.data);
        setError(null);
        // Initialize default selected variants (index 0 for each product)
        const initialVariants: Record<number, CompareVariant> = {};
        res.data.forEach((p) => {
          if (p.variants && p.variants.length > 0) {
            initialVariants[p.id] = p.variants[0];
          }
        });
        setSelectedVariants((prev) => ({ ...initialVariants, ...prev }));
      } else {
        setError(res.error);
      }
      setLoading(false);
    }, 250);

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, [isOpen, keyword, selectedBrand]);

  if (!isOpen) return null;

  const handleSelectVariantForProduct = (productId: number, variant: CompareVariant) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [productId]: variant,
    }));
  };

  const handleConfirmAdd = (product: CompareProductItem) => {
    const chosenVariant = selectedVariants[product.id] || product.variants[0];
    onAddProduct(product, chosenVariant);
    onClose();
  };

  const remainingSlots = Math.max(0, 3 - totalComparing);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      {/* Click outside backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Card */}
      <div className="relative w-full max-w-2xl bg-surface border border-line rounded-2xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden z-10 animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h2 id="compare-modal-title" className="text-base sm:text-lg font-bold text-ink">
            Thêm sản phẩm so sánh
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="w-8 h-8 rounded-full bg-surface-subtle hover:bg-line text-ink-2 hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
          >
            <Icon icon={X} size={18} />
          </button>
        </div>

        {/* Search Input & Brand Filter Pills */}
        <div className="px-5 pt-4 pb-3 space-y-3 bg-canvas/40 border-b border-line/70">
          {/* Search Box */}
          <div className="relative flex items-center">
            <Icon
              icon={Search}
              size={18}
              className="absolute left-3.5 text-ink-3 pointer-events-none"
            />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo tên sản phẩm, thương hiệu..."
              className="w-full pl-10 pr-9 py-2.5 bg-surface border border-line rounded-xl text-sm text-ink placeholder:text-ink-3 focus:outline-2 focus:outline-brand focus:border-brand transition-colors"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword("")}
                className="absolute right-3 text-ink-3 hover:text-ink p-0.5 rounded-full"
              >
                <Icon icon={X} size={14} />
              </button>
            )}
          </div>

          {/* Brand Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {BRAND_FILTERS.map((brand) => {
              const isActive = selectedBrand === brand;
              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setSelectedBrand(brand)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                    isActive
                      ? "bg-brand text-ink-inverse shadow-xs"
                      : "bg-surface text-ink-2 hover:bg-surface-subtle hover:text-ink border border-line"
                  )}
                >
                  {brand}
                </button>
              );
            })}
          </div>
        </div>

        {/* Products List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 min-h-[260px] divide-y divide-line/40">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-ink-3">
              <Icon icon={Loader2} size={28} className="animate-spin text-brand" />
              <p className="text-sm">Đang tải sản phẩm...</p>
            </div>
          ) : error ? (
            <div className="py-12 text-center text-sm text-danger space-y-2">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setKeyword((k) => k + " ")}
                className="text-xs text-brand underline cursor-pointer"
              >
                Thử tải lại
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="py-14 text-center text-sm text-ink-3">
              Không tìm thấy sản phẩm nào phù hợp với từ khóa.
            </div>
          ) : (
            products.map((product) => {
              const isAlreadyAdded = existingSlugs.includes(product.slug);
              const activeVariant =
                selectedVariants[product.id] || product.variants[0] || ({} as CompareVariant);
              const displayPrice = activeVariant?.price || product.price;

              return (
                <div
                  key={product.id}
                  className="pt-3 first:pt-0 flex items-center justify-between gap-3 group"
                >
                  {/* Left: Product Thumbnail */}
                  <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl bg-surface-subtle border border-line/60 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                    {product.image || product.hinhAnh ? (
                      <img
                        src={product.image || product.hinhAnh}
                        alt={product.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <PhonePlaceholder brand={product.brand} className="w-full h-full" />
                    )}
                  </div>

                  {/* Middle: Product Info & Version Chips */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h3 className="text-sm font-semibold text-ink line-clamp-1 group-hover:text-brand transition-colors">
                      {product.name}
                    </h3>

                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-bold text-danger">
                        {formatVND(displayPrice)}
                      </span>
                    </div>

                    {/* Version/Variant Selection Chips */}
                    {product.variants && product.variants.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {product.variants.map((v) => {
                          const isSelected = activeVariant?.maPhienBanSP === v.maPhienBanSP;
                          const variantLabel = `${v.ramLabel ? `${v.ramLabel}GB / ` : ""}${v.romLabel || "Tiêu chuẩn"}`;

                          return (
                            <button
                              key={v.maPhienBanSP}
                              type="button"
                              onClick={() => handleSelectVariantForProduct(product.id, v)}
                              className={cn(
                                "text-[11px] px-2 py-0.5 rounded-md font-medium border transition-colors cursor-pointer",
                                isSelected
                                  ? "bg-brand/10 border-brand text-brand font-semibold"
                                  : "bg-surface border-line text-ink-3 hover:text-ink hover:border-brand/40"
                              )}
                            >
                              {variantLabel}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Right: + Thêm Button */}
                  <div className="shrink-0 pl-2">
                    {isAlreadyAdded ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-surface-subtle text-ink-3 border border-line cursor-not-allowed">
                        <Icon icon={Check} size={14} className="text-success" />
                        <span>Đã có</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleConfirmAdd(product)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-slate-100 hover:bg-brand/10 text-slate-800 hover:text-brand border border-slate-200 hover:border-brand/30 transition-all cursor-pointer shadow-xs active:scale-95"
                      >
                        <Icon icon={Plus} size={14} />
                        <span>Thêm</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-line bg-canvas/30 text-xs sm:text-sm text-ink-3 flex items-center justify-between">
          <span>
            Đang so sánh {totalComparing}/3 sản phẩm. Bạn có thể thêm tối đa {remainingSlots} sản
            phẩm nữa.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-ink-2 hover:text-ink underline cursor-pointer ml-3"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
