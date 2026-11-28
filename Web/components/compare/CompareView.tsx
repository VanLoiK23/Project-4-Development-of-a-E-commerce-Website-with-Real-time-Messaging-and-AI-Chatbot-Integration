"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  Plus,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Star,
  Loader2,
  ExternalLink,
  ShoppingCart,
  AlertCircle,
  RotateCcw,
  Zap,
} from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PhonePlaceholder } from "@/mocks/phone-placeholder";
import { formatVND, formatSoldCount } from "@/lib/formatters";
import {
  CompareProductItem,
  CompareVariant,
  getCompareProducts,
} from "@/api/compare";
import { CompareAddModal } from "@/components/compare/CompareAddModal";
import { useCompare, CompareItem } from "@/hooks/use-compare";
import { useAuth } from "@/context/AuthContext";

export interface CompareViewProps {
  initialSlugs: string;
  initialVariants?: string;
}

interface SpecRowDef {
  label: string;
  render: (p: CompareProductItem) => React.ReactNode;
}

interface SpecSectionDef {
  key: string;
  title: string;
  rows: SpecRowDef[];
}

export function CompareView({
  initialSlugs,
  initialVariants,
}: CompareViewProps) {

  const router = useRouter();
  const { setCompareList } = useCompare();

  const [products, setProducts] = useState<CompareProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  // Fetch comparison data whenever initialSlugs or initialVariants change
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      setLoading(true);
      setError(null);

      const res = await getCompareProducts(initialSlugs, initialVariants);

      if (isCancelled) return;

      if (res.ok) {
        setProducts(res.data);

        // Sync with useCompare local storage so floating compare bar reflects active items
        const compareItems: CompareItem[] = res.data.map((p) => {
          const firstVariant = p.variants[0];
          return {
            productId: String(p.id),
            slug: p.slug,
            name: p.name,
            brand: p.brand || "",
            image: p.image || p.hinhAnh || "",
            price: firstVariant?.price || p.price,
            storageLabel: firstVariant?.romLabel || "256 GB",
            colorName: firstVariant?.colorName || "Tiêu chuẩn",
            variantId: firstVariant?.maPhienBanSP,
            absaOverall: {
              score: p.absaOverall?.score || 5,
              sentiment: p.absaOverall?.sentiment || "POSITIVE",
            },
          };
        });
        setCompareList(compareItems);
      } else {
        setError(res.error);
      }
      setLoading(false);
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [initialSlugs, initialVariants, setCompareList]);

  // Toggle accordion section
  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Navigate to updated comparison URL
  const updateComparisonUrl = (newSlugsList: string[], newVariantsList: (string | number)[]) => {
    const newSlugsStr = newSlugsList.join("-vs-");
    const newVariantsStr = newVariantsList.join(",");
    const targetUrl = `/products/compare/${newSlugsStr}${newVariantsStr ? `?variants=${newVariantsStr}` : ""}`;
    router.replace(targetUrl);
  };

  // Remove a product from comparison
  const handleRemoveProduct = (indexToRemove: number) => {
    if (products.length <= 2) {
      // Comparison requires at least 2 products
      if (
        confirm(
          "So sánh cần tối thiểu 2 sản phẩm. Bạn có muốn đổi sang sản phẩm khác không?"
        )
      ) {
        setIsAddModalOpen(true);
      }
      return;
    }

    const currentSlugsList = products.map((p) => p.slug);
    const currentVariantsList = products.map((p) => p.variants[0]?.maPhienBanSP || "");

    const remainingSlugs = currentSlugsList.filter((_, i) => i !== indexToRemove);
    const remainingVariants = currentVariantsList.filter((_, i) => i !== indexToRemove);

    updateComparisonUrl(remainingSlugs, remainingVariants);
  };

  // Add product from modal
  const handleAddProduct = (newProduct: CompareProductItem, selectedVariant: CompareVariant) => {
    if (products.length >= 3) return;

    const currentSlugsList = products.map((p) => p.slug);
    const currentVariantsList = products.map((p) => p.variants[0]?.maPhienBanSP || "");

    const updatedSlugs = [...currentSlugsList, newProduct.slug];
    const updatedVariants = [...currentVariantsList, selectedVariant.maPhienBanSP || ""];

    updateComparisonUrl(updatedSlugs, updatedVariants);
  };

  // Switch a product's variant directly
  const handleSwitchVariant = (productIndex: number, newVariantId: number) => {
    const currentSlugsList = products.map((p) => p.slug);
    const currentVariantsList = products.map((p, i) =>
      i === productIndex ? newVariantId : p.variants[0]?.maPhienBanSP || ""
    );

    updateComparisonUrl(currentSlugsList, currentVariantsList);
  };

  // Spec sections definition matching user images & dataset
  const specSections: SpecSectionDef[] = [
    {
      key: "config",
      title: "CẤU HÌNH & BỘ NHỚ",
      rows: [
        {
          label: "Hệ điều hành",
          render: (p) => {
            const val = p.os ?? (p.specs?.os as string | undefined) ?? p.specsFilter?.os;
            if (!val) return <span className="text-ink-3">Không</span>;
            const capitalized = val.charAt(0).toUpperCase() + val.slice(1);
            return <span>{capitalized}</span>;
          },
        },
        {
          label: "Chip xử lý (CPU)",
          render: (p) => {
            const val = p.chipset ?? (p.specs?.chipset as string | undefined);
            return val ? <span>{val}</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "RAM",
          render: (p) => {
            const firstV = p.variants[0];
            const ram = firstV?.ramLabel
              ? `${firstV.ramLabel} GB`
              : p.specsFilter?.ramGb
                ? `${p.specsFilter.ramGb} GB`
                : p.specs?.ram_gb
                  ? `${p.specs.ram_gb} GB`
                  : null;
            return ram ? <span>{ram}</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Dung lượng lưu trữ",
          render: (p) => {
            const firstV = p.variants[0];
            const rom =
              firstV?.romLabel ||
              (p.specsFilter?.storageGb ? `${p.specsFilter.storageGb} GB` : null) ||
              (p.specs?.storage_gb ? `${p.specs.storage_gb} GB` : null);
            return rom ? <span>{rom}</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Thẻ nhớ ngoài",
          render: (p) => {
            const exp =
              p.expandableStorage !== undefined
                ? p.expandableStorage
                : p.specs?.expandable_storage;
            if (exp === undefined) return <span className="text-ink-3">-</span>;
            return exp ? <span>Hỗ trợ thẻ nhớ</span> : <span className="text-ink-3">Không hỗ trợ</span>;
          },
        },
        {
          label: "Dung lượng còn lại (khả dụng) khoảng",
          render: (p) => {
            const val = p.specs?.available_storage as number | undefined;
            return val ? <span>{val} GB</span> : <span className="text-ink-3">-</span>;
          },
        },
      ],
    },
    {
      key: "display",
      title: "MÀN HÌNH",
      rows: [
        {
          label: "Công nghệ màn hình",
          render: (p) => <span>{p.panel ?? (p.specs?.panel as string | undefined) ?? "AMOLED"}</span>,
        },
        {
          label: "Kích thước màn hình",
          render: (p) => {
            const inch = p.screenInch ?? (p.specs?.screen_inch as number | undefined);
            return inch ? <span>{inch}&quot;</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Độ phân giải",
          render: (p) => {
            if (p.resolutionW && p.resolutionH) {
              const extra = p.specsFilter?.resolution ? ` (${p.specsFilter.resolution})` : "";
              return (
                <span>
                  {p.resolutionW} x {p.resolutionH} Pixels{extra}
                </span>
              );
            }
            if (p.specsFilter?.resolution) {
              return <span>{p.specsFilter.resolution}</span>;
            }
            return <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Tần số quét",
          render: (p) => {
            const hz = p.refreshHz ?? (p.specs?.refresh_hz as number | undefined) ?? p.specsFilter?.refreshHz;
            return hz ? <span>{hz} Hz</span> : <span className="text-ink-3">60 Hz</span>;
          },
        },
        {
          label: "Độ sáng tối đa",
          render: (p) => {
            const nits = p.brightnessNitsPeak ?? (p.specs?.brightness_nits_peak as number | undefined);
            return nits ? <span>{nits} nits</span> : <span className="text-ink-3">-</span>;
          },
        },
      ],
    },
    {
      key: "camera",
      title: "CAMERA",
      rows: [
        {
          label: "Camera sau",
          render: (p) => {
            const mp = p.rearMainMp ?? (p.specs?.rear_main_mp as number | undefined);
            return mp ? <span>{mp} MP</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Chống rung quang học (OIS)",
          render: (p) => {
            const ois = p.ois !== undefined ? p.ois : p.specs?.ois;
            if (ois === undefined) return <span className="text-ink-3">-</span>;
            return ois ? <span>Có (OIS)</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Tính năng camera",
          render: (p) => {
            const highlights = p.highlights?.filter(
              (h) =>
                h.toLowerCase().includes("camera") ||
                h.toLowerCase().includes("chụp") ||
                h.toLowerCase().includes("zoom")
            );
            if (highlights && highlights.length > 0) {
              return <span>{highlights.join(" • ")}</span>;
            }
            return <span className="text-ink-3">-</span>;
          },
        },
      ],
    },
    {
      key: "battery",
      title: "PIN & SẠC",
      rows: [
        {
          label: "Dung lượng pin",
          render: (p) => {
            const mah = p.batteryMah ?? (p.specs?.battery_mah as number | undefined);
            return mah ? <span>{mah} mAh</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Hỗ trợ sạc tối đa",
          render: (p) => {
            const w = p.chargeW ?? (p.specs?.charge_w as number | undefined);
            return w ? <span>{w} W</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Công nghệ sạc",
          render: (p) => {
            const tier = p.specsFilter?.chargingTier;
            if (tier === "FAST_20W") return <span>Sạc nhanh (từ 20W)</span>;
            if (tier === "SUPER_FAST_60W") return <span>Sạc siêu nhanh (từ 60W)</span>;
            return tier ? <span>{tier}</span> : <span className="text-ink-3">-</span>;
          },
        },
      ],
    },
    {
      key: "utilities",
      title: "TIỆN ÍCH",
      rows: [
        {
          label: "Kháng nước, bụi",
          render: (p) => {
            const ip = p.ipRating ?? (p.specs?.ip_rating as string | undefined);
            return ip ? <span>{ip}</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Hỗ trợ NFC",
          render: (p) => {
            const nfc = p.nfc !== undefined ? p.nfc : p.specs?.nfc;
            if (nfc === undefined) return <span className="text-ink-3">-</span>;
            return nfc ? <span>Có hỗ trợ NFC</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Loa kép (Stereo)",
          render: (p) => {
            const st = p.stereoSpeaker !== undefined ? p.stereoSpeaker : p.specs?.stereo_speaker;
            if (st === undefined) return <span className="text-ink-3">-</span>;
            return st ? <span>Có loa kép Stereo</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Jack cắm tai nghe 3.5mm",
          render: (p) => {
            const jack = p.headphoneJack !== undefined ? p.headphoneJack : p.specs?.headphone_jack;
            if (jack === undefined) return <span className="text-ink-3">-</span>;
            return jack ? <span>Có jack 3.5mm</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Tính năng đặc biệt",
          render: (p) => {
            if (p.highlights && p.highlights.length > 0) {
              return <span>{p.highlights.join(" • ")}</span>;
            }
            return <span className="text-ink-3">-</span>;
          },
        },
      ],
    },
    {
      key: "connectivity",
      title: "KẾT NỐI",
      rows: [
        {
          label: "Mạng di động",
          render: (p) => {
            const has5g = p.has5g !== undefined ? p.has5g : p.specs?.has_5g;
            return has5g ? <span>Hỗ trợ 5G</span> : <span>Hỗ trợ 4G</span>;
          },
        },
        {
          label: "SIM",
          render: (p) => {
            const sim = p.specs?.sim as string | undefined;
            if (sim) return <span>{sim}</span>;
            const isApple = p.brand?.toLowerCase() === "apple";
            if (isApple) return <span>2 eSIM (hoạt động cùng lúc)</span>;
            return <span>2 Nano SIM hoặc 1 Nano SIM + 1 eSIM</span>;
          },
        },
        {
          label: "Wifi",
          render: (p) => {
            const wifi = p.wifiGen ?? (p.specs?.wifi_gen as string | undefined);
            if (wifi) {
              return (
                <div className="space-y-0.5">
                  <div>Wi-Fi {wifi}</div>
                  <div className="text-ink-3 text-xs">Wi-Fi MIMO • Dual-band</div>
                </div>
              );
            }
            return <span>Wi-Fi 6 • Wi-Fi MIMO</span>;
          },
        },
        {
          label: "Cổng sạc & truyền dữ liệu",
          render: (p) => {
            const port = p.specs?.port as string | undefined;
            return port ? <span>{port}</span> : <span>Type-C</span>;
          },
        },
      ],
    },
    {
      key: "design",
      title: "THIẾT KẾ & TỔNG QUAN",
      rows: [
        {
          label: "Trọng lượng",
          render: (p) => {
            const w = p.weightG ?? (p.specs?.weight_g as number | undefined);
            return w ? <span>{w} g</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Năm ra mắt",
          render: (p) => {
            const y = p.releaseYear ?? (p.specs?.release_year as number | undefined);
            return y ? <span>{y}</span> : <span className="text-ink-3">-</span>;
          },
        },
        {
          label: "Xuất xứ",
          render: (p) => <span>{p.tenXuatXu || "Chính hãng / Quốc tế"}</span>,
        },
        {
          label: "Thương hiệu",
          render: (p) =>
            p.brand ? <span>{p.brand}</span> : <span className="text-ink-3">Không</span>,
        },
      ],
    },
  ];

  if (loading) {
    return (
      <Container size="xl" className="py-20 flex flex-col items-center justify-center gap-4">
        <Icon icon={Loader2} size={40} className="animate-spin text-brand" />
        <p className="text-base text-ink-2 font-medium">Đang tải bảng so sánh sản phẩm...</p>
      </Container>
    );
  }

  if (error || products.length === 0) {
    return (
      <Container size="xl" className="py-16">
        <div className="max-w-md mx-auto text-center space-y-4 p-8 bg-surface border border-line rounded-2xl shadow-sm">
          <div className="w-12 h-12 rounded-full bg-danger/10 text-danger flex items-center justify-center mx-auto">
            <Icon icon={AlertCircle} size={24} />
          </div>
          <h2 className="text-lg font-bold text-ink">Không thể tải thông tin so sánh</h2>
          <p className="text-sm text-ink-3 leading-relaxed">
            {error || "Vui lòng chọn ít nhất 2 sản phẩm hợp lệ để bắt đầu so sánh."}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/products">
              <Button variant="secondary" size="sm">
                Xem danh mục điện thoại
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setLoading(true);
                getCompareProducts(initialSlugs, initialVariants).then((res) => {
                  if (res.ok) setProducts(res.data);
                  else setError(res.error);
                  setLoading(false);
                });
              }}
            >
              <Icon icon={RotateCcw} size={14} className="mr-1" />
              Thử lại
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  const isTwoProducts = products.length === 2;

  return (
    <div className="w-full pb-20">
      {/* 1. TOP STICKY COMPARISON HEADER (Position Fixed / Sticky below site Header) */}
      <section
        aria-label="Thông tin sản phẩm so sánh"
        className="sticky top-14 lg:top-16 z-30 bg-surface/98 backdrop-blur-md border-b border-line shadow-xs transition-shadow duration-200"
      >
        <Container size="xl">
          <div className="grid grid-cols-[110px_1fr_1fr] sm:grid-cols-[140px_1fr_1fr] lg:grid-cols-[200px_1fr_1fr_1fr] gap-2.5 sm:gap-3 py-2 items-stretch">
            {/* Col 1: Label Column */}
            <div className="flex flex-col justify-start pt-2">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-ink-3 leading-snug">
                So sánh sản phẩm
              </span>
            </div>

            {/* Product 1 Card */}
            {products[0] && (
              <ProductHeaderCard
                product={products[0]}
                onRemove={() => handleRemoveProduct(0)}
                onSwitchVariant={(vId) => handleSwitchVariant(0, vId)}
              />
            )}

            {/* Product 2 Card */}
            {products[1] && (
              <ProductHeaderCard
                product={products[1]}
                onRemove={() => handleRemoveProduct(1)}
                onSwitchVariant={(vId) => handleSwitchVariant(1, vId)}
              />
            )}

            {/* Product 3 Card OR "+ Thêm sản phẩm" Slot */}
            {products[2] ? (
              <div className="hidden lg:block">
                <ProductHeaderCard
                  product={products[2]}
                  onRemove={() => handleRemoveProduct(2)}
                  onSwitchVariant={(vId) => handleSwitchVariant(2, vId)}
                />
              </div>
            ) : isTwoProducts ? (
              <div
                className="hidden lg:flex flex-col items-center justify-center p-2.5 border border-dashed border-line hover:border-brand/60 rounded-xl bg-surface-subtle/20 hover:bg-surface-subtle/40 transition-colors h-full min-h-[110px] text-center cursor-pointer group"
                onClick={() => setIsAddModalOpen(true)}
              >
                <div className="w-7 h-7 rounded-full border border-blue-400 text-blue-500 flex items-center justify-center mb-1 group-hover:scale-105 transition-transform">
                  <Icon icon={Plus} size={15} />
                </div>
                <span className="text-xs font-semibold text-ink-2 group-hover:text-brand">
                  Thêm sản phẩm
                </span>
              </div>
            ) : null}
          </div>
        </Container>
      </section>

      {/* 2. ACCORDION SPECIFICATIONS SECTIONS */}
      <Container size="xl" className="pt-6 space-y-6">
        {specSections.map((section) => {
          const isCollapsed = Boolean(collapsedSections[section.key]);

          return (
            <div
              key={section.key}
              className="bg-surface border border-line rounded-2xl overflow-hidden shadow-xs"
            >
              {/* Accordion Section Title Bar */}
              <button
                type="button"
                onClick={() => toggleSection(section.key)}
                className="w-full flex items-center justify-between p-3.5 sm:p-4 bg-surface-subtle/60 hover:bg-surface-subtle transition-colors cursor-pointer border-b border-line text-left"
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    icon={isCollapsed ? ChevronDown : ChevronUp}
                    size={18}
                    className="text-ink-2 shrink-0 transition-transform"
                  />
                  <h3 className="text-xs sm:text-sm font-bold text-ink uppercase tracking-wider">
                    {section.title}
                  </h3>
                </div>
              </button>

              {/* Rows List */}
              {!isCollapsed && (
                <div className="divide-y divide-line/40">
                  {section.rows.map((row, rowIdx) => (
                    <div
                      key={rowIdx}
                      className="grid grid-cols-[110px_1fr_1fr] sm:grid-cols-[140px_1fr_1fr] lg:grid-cols-[200px_1fr_1fr_1fr] gap-3 sm:gap-4 p-3.5 sm:p-4 text-xs sm:text-sm hover:bg-canvas/40 transition-colors"
                    >
                      {/* Label column */}
                      <div className="text-ink-2 font-medium self-start pr-2">
                        {row.label}
                      </div>

                      {/* Product 1 spec value */}
                      <div className="text-ink font-normal leading-relaxed">
                        <div className="flex items-start gap-1.5">
                          <span className="text-ink-3 select-none leading-none mt-1">•</span>
                          <div className="flex-1">{row.render(products[0])}</div>
                        </div>
                      </div>

                      {/* Product 2 spec value */}
                      <div className="text-ink font-normal leading-relaxed">
                        <div className="flex items-start gap-1.5">
                          <span className="text-ink-3 select-none leading-none mt-1">•</span>
                          <div className="flex-1">{row.render(products[1])}</div>
                        </div>
                      </div>

                      {/* Product 3 spec value OR empty slot dash '-' */}
                      <div className="hidden lg:block text-ink font-normal leading-relaxed">
                        {products[2] ? (
                          <div className="flex items-start gap-1.5">
                            <span className="text-ink-3 select-none leading-none mt-1">•</span>
                            <div className="flex-1">{row.render(products[2])}</div>
                          </div>
                        ) : (
                          <div className="text-ink-3 font-normal">-</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* 3. BOTTOM ACTIONS ROW: "Xem chi tiết" & "Mua hàng" buttons */}
        <div className="bg-surface border border-line rounded-2xl p-4 sm:p-6 shadow-xs mt-8">
          <div className="grid grid-cols-[110px_1fr_1fr] sm:grid-cols-[140px_1fr_1fr] lg:grid-cols-[200px_1fr_1fr_1fr] gap-3 sm:gap-4 items-center">
            {/* Label */}
            <div className="text-xs sm:text-sm font-bold text-ink uppercase tracking-wider">
              Hành động
            </div>

            {/* Product 1 Actions */}
            {products[0] && <ProductBottomActions product={products[0]} />}

            {/* Product 2 Actions */}
            {products[1] && <ProductBottomActions product={products[1]} />}

            {/* Product 3 Actions */}
            <div className="hidden lg:block">
              {products[2] ? (
                <ProductBottomActions product={products[2]} />
              ) : (
                <div className="text-center">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsAddModalOpen(true)}
                    className="w-full gap-1.5"
                  >
                    <Icon icon={Plus} size={14} />
                    <span>Thêm máy so sánh</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>

      {/* Add Product Modal Popup (Image 5) */}
      <CompareAddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddProduct={handleAddProduct}
        existingSlugs={products.map((p) => p.slug)}
        totalComparing={products.length}
      />
    </div>
  );
}

/**
 * Top Card for Each Product in Sticky Header
 */
function ProductHeaderCard({
  product,
  onRemove,
  onSwitchVariant,
}: {
  product: CompareProductItem;
  onRemove: () => void;
  onSwitchVariant: (variantId: number) => void;
}) {
  const firstVariant = product.variants[0];
  const price = firstVariant?.price || product.price;
  const originalPrice = firstVariant?.originalPrice || product.originalPrice;
  const hasDiscount = originalPrice && originalPrice > price;

  const hasAiBadge =
    (product.absaOverall && product.absaOverall.score >= 4.0) ||
    product.highlights?.some((h) => h.toLowerCase().includes("ai"));

  return (
    <div className="relative flex flex-col justify-between bg-surface rounded-xl p-2 sm:p-2.5 border border-line/70 hover:shadow-sm transition-shadow group h-full">
      {/* Top row: AI badge + Close button */}
      <div className="flex items-center justify-between gap-1 mb-1.5">
        {hasAiBadge ? (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-ai text-ink leading-none">
            <Icon icon={Sparkles} size={10} className="text-ink" />
            <span>AI</span>
          </span>
        ) : (
          <span className="text-[10px] text-ink-3 truncate">{product.brand}</span>
        )}

        <button
          type="button"
          onClick={onRemove}
          title={`Xóa ${product.name} khỏi so sánh`}
          aria-label={`Xóa ${product.name}`}
          className="w-5 h-5 rounded-full bg-surface-subtle hover:bg-danger/10 hover:text-danger text-ink-3 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Icon icon={X} size={12} />
        </button>
      </div>

      {/* Middle: Horizontal compact layout (Thumbnail left + Info right) */}
      <div className="flex items-center gap-2 sm:gap-2.5 mb-1.5 min-w-0">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-surface-subtle/50 p-1 flex items-center justify-center shrink-0 overflow-hidden">
          {product.image || product.hinhAnh ? (
            <img
              src={product.image || product.hinhAnh}
              alt={product.name}
              className="h-full w-full object-contain rounded-2xl"
            />
          ) : (
            <PhonePlaceholder brand={product.brand} className="w-full h-full" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <Link
            href={`/products/${product.slug}`}
            className="block text-xs sm:text-[13px] font-semibold text-ink line-clamp-2 hover:text-brand transition-colors leading-snug mb-0.5"
            title={product.name}
          >
            {product.name}
          </Link>

          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-xs sm:text-sm font-bold text-danger leading-tight">
              {formatVND(price)}
            </span>
            {hasDiscount && (
              <span className="text-[10px] text-ink-3 line-through">
                {formatVND(originalPrice!)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-[10px] text-amber-500 mt-0.5">
            <Icon icon={Star} size={11} className="fill-amber-400 text-amber-400 shrink-0" />
            <span className="font-semibold">{product.absaOverall?.score || 5}</span>
            {product.soldCount !== undefined && product.soldCount > 0 && (
              <span className="text-ink-3 truncate">
                · Đã bán {formatSoldCount(product.soldCount)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom: Compact Variant Selector */}
      {product.variants && product.variants.length > 1 && (
        <div className="relative mt-auto pt-1.5 border-t border-line/40">
          <select
            value={firstVariant?.maPhienBanSP}
            onChange={(e) => onSwitchVariant(Number(e.target.value))}
            aria-label="Chọn phiên bản"
            className="w-full appearance-none text-[11px] font-medium py-1.5 pl-2.5 pr-7 bg-surface-subtle/70 hover:bg-surface-subtle border border-line/80 hover:border-brand/50 rounded-lg text-ink cursor-pointer transition-colors focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 truncate"
          >
            {product.variants.map((v) => (
              <option key={v.maPhienBanSP} value={v.maPhienBanSP}>
                {v.ramLabel ? `${v.ramLabel}GB / ` : ""}
                {v.romLabel || "Tiêu chuẩn"} — {formatVND(v.price)}
              </option>
            ))}
          </select>

          <Icon
            icon={ChevronDown}
            size={13}
            className="pointer-events-none absolute right-2 top-[calc(50%+3px)] -translate-y-1/2 text-ink-3"
          />
        </div>
      )}
    </div>
  );
}

/**
 * Bottom 2 action buttons ("Xem chi tiết" & "Mua hàng") for Each Product
 */
function ProductBottomActions({ product }: { product: CompareProductItem }) {
  const authContext = useAuth();
  const auth = authContext?.auth ?? { isAuthenticated: false, user: null };
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <Link href={`/products/${product.slug}`} className="flex-1">
        <Button
          variant="secondary"
          size="sm"
          className="w-full text-xs font-semibold py-2 justify-center"
        >
          <span>Xem chi tiết</span>
          <Icon icon={ExternalLink} size={13} className="ml-1" />
        </Button>
      </Link>

      {auth.isAuthenticated && (
        <Link href={`/products/${product.slug}`} className="flex-1">
          <Button
            variant="primary"
            size="sm"
            className="w-full text-xs font-semibold py-2 justify-center shadow-xs"
          >
            <Zap size={16} />
            <span>Mua ngay</span>
          </Button>
        </Link>
      )}
    </div>
  );
}
