"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  ArchiveRestore,
  Edit3,
  PackagePlus,
  Smartphone,
  Star,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { getAdminProductDetailApi } from "@/api/admin-products";
import { getCollectionLabel } from "@/lib/collections";
import { formatDate, formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  formatVariantLabel,
  parseProductImages,
  type AdminProductResponse,
} from "@/types/admin-product";

export interface AdminProductDetailModalProps {
  productId: number | null;
  onClose: () => void;
  onEdit?: (product: AdminProductResponse) => void;
  onImport?: (product: AdminProductResponse) => void;
  onRestore?: (product: AdminProductResponse) => void;
}

function formatBool(val: boolean | null | undefined): string {
  if (val === true) return "Có";
  if (val === false) return "Không";
  return "—";
}

function formatSpecValue(
  val: string | number | boolean | null | undefined,
  suffix = ""
): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Có" : "Không";
  return `${val}${suffix}`;
}

export function AdminProductDetailModal({
  productId,
  onClose,
  onEdit,
  onImport,
  onRestore,
}: AdminProductDetailModalProps) {
  if (productId === null) return null;

  return (
    <AdminProductDetailModalContent
      key={productId}
      productId={productId}
      onClose={onClose}
      onEdit={onEdit}
      onImport={onImport}
      onRestore={onRestore}
    />
  );
}

function AdminProductDetailModalContent({
  productId,
  onClose,
  onEdit,
  onImport,
  onRestore,
}: Omit<AdminProductDetailModalProps, "productId"> & { productId: number }) {
  const [product, setProduct] = useState<AdminProductResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;

    async function fetchDetail() {
      setIsLoading(true);
      setError(null);
      const res = await getAdminProductDetailApi(productId);
      if (cancelled) return;

      if (res.ok) {
        setProduct(res.data);
        setActiveImageIdx(0);
      } else {
        setError(res.error);
      }
      setIsLoading(false);
    }

    void fetchDetail();
    return () => {
      cancelled = true;
    };
  }, [productId, reloadTick]);

  const images = product
    ? parseProductImages(product.hinhAnh, product.image)
    : [];
  const activeImage = images[activeImageIdx] ?? images[0] ?? null;
  const isInTrash = product?.trash === "disable";

  const flatSpecItems: { label: string; value: string }[] = product
    ? [
      { label: "Hệ điều hành", value: formatSpecValue(product.os) },
      { label: "Năm ra mắt", value: formatSpecValue(product.releaseYear) },
      { label: "Chipset", value: formatSpecValue(product.chipset) },
      {
        label: "Thẻ nhớ ngoài",
        value: formatBool(product.expandableStorage),
      },
      {
        label: "Dung lượng pin",
        value: formatSpecValue(product.batteryMah, " mAh"),
      },
      {
        label: "Công suất sạc",
        value: formatSpecValue(product.chargeW, " W"),
      },
      {
        label: "Kích thước màn hình",
        value: formatSpecValue(product.screenInch, '"'),
      },
      {
        label: "Độ phân giải",
        value:
          product.resolutionW && product.resolutionH
            ? `${product.resolutionW} × ${product.resolutionH} px`
            : "—",
      },
      { label: "Tấm nền", value: formatSpecValue(product.panel) },
      {
        label: "Tần số quét",
        value: formatSpecValue(product.refreshHz, " Hz"),
      },
      {
        label: "Độ sáng tối đa",
        value: formatSpecValue(product.brightnessNitsPeak, " nits"),
      },
      {
        label: "Camera sau chính",
        value: formatSpecValue(product.rearMainMp, " MP"),
      },
      { label: "Chống rung OIS", value: formatBool(product.ois) },
      { label: "Trọng lượng", value: formatSpecValue(product.weightG, " g") },
      { label: "Kháng nước/bụi", value: formatSpecValue(product.ipRating) },
      { label: "Hỗ trợ 5G", value: formatBool(product.has5g) },
      { label: "NFC", value: formatBool(product.nfc) },
      { label: "Chuẩn Wi-Fi", value: formatSpecValue(product.wifiGen) },
      { label: "Loa kép Stereo", value: formatBool(product.stereoSpeaker) },
      { label: "Jack tai nghe 3.5mm", value: formatBool(product.headphoneJack) },
    ]
    : [];

  const knownSpecKeys = new Set([
    "os",
    "release_year",
    "chipset",
    "expandable_storage",
    "battery_mah",
    "charge_w",
    "screen_inch",
    "resolution_w",
    "resolution_h",
    "panel",
    "refresh_hz",
    "brightness_nits_peak",
    "rear_main_mp",
    "ois",
    "weight_g",
    "ip_rating",
    "nfc",
    "has_5g",
    "wifi_gen",
    "stereo_speaker",
    "headphone_jack",
  ]);

  const extraSpecs = product?.specs
    ? Object.entries(product.specs).filter(([k]) => !knownSpecKeys.has(k))
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-product-detail-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-ink/45 p-3 backdrop-blur-xs sm:p-5"
    >
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="admin-product-detail-title"
                className="truncate text-lg font-bold text-ink"
              >
                {product ? product.name : `Chi tiết sản phẩm #${productId}`}
              </h2>
              {product && (
                <Badge
                  variant={product.status === 1 ? "success" : "danger"}
                  size="sm"
                >
                  {product.status === 1 ? "Đang bán" : "Ngừng bán"}
                </Badge>
              )}
              {isInTrash && (
                <Badge variant="warning" size="sm">
                  Trong thùng rác
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-ink-2">
              Mã sản phẩm:{" "}
              <span className="font-mono font-semibold text-ink">
                #{productId}
              </span>
              {product?.slug ? (
                <>
                  {" "}
                  • Alias:{" "}
                  <span className="font-mono text-ink">{product.slug}</span>
                </>
              ) : null}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết sản phẩm"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {isLoading ? (
            <div className="space-y-5">
              <div className="grid gap-5 md:grid-cols-12">
                <Skeleton className="h-64 rounded-xl md:col-span-5" />
                <div className="space-y-3 md:col-span-7">
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              </div>
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : error ? (
            <ErrorState
              title="Không thể tải chi tiết sản phẩm"
              message={error}
              onRetry={() => setReloadTick((t) => t + 1)}
            />
          ) : product ? (
            <div className="space-y-6">
              {/* Top: Gallery + General Info */}
              <div className="grid gap-6 md:grid-cols-12">
                {/* Gallery */}
                <div className="space-y-3 md:col-span-5">
                  <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-canvas p-4">
                    {activeImage ? (
                      <Image
                        src={activeImage}
                        alt={product.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 340px"
                        unoptimized
                        className="object-contain p-3"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-ink-3">
                        <Icon icon={Smartphone} size={40} />
                        <span className="text-xs">Chưa có ảnh sản phẩm</span>
                      </div>
                    )}
                  </div>

                  {images.length > 1 && (
                    <div className="flex items-center gap-2">
                      {images.map((imgUrl, idx) => (
                        <button
                          key={`${imgUrl}-${idx}`}
                          type="button"
                          onClick={() => setActiveImageIdx(idx)}
                          aria-label={`Xem ảnh ${idx + 1}`}
                          className={cn(
                            "relative h-16 w-16 overflow-hidden rounded-lg border bg-canvas p-1 transition-all cursor-pointer",
                            idx === activeImageIdx
                              ? "border-brand ring-2 ring-brand/25"
                              : "border-line opacity-75 hover:opacity-100"
                          )}
                        >
                          <Image
                            src={imgUrl}
                            alt={`${product.name} - ảnh ${idx + 1}`}
                            fill
                            sizes="64px"
                            unoptimized
                            className="object-contain p-1"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* General metadata */}
                <div className="space-y-4 md:col-span-7">
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas p-4 text-xs">
                    <div>
                      <p className="text-ink-3">Thương hiệu</p>
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        {product.brand || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-ink-3">Xuất xứ</p>
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        {product.tenXuatXu || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-ink-3">Khu vực kho</p>
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        {product.tenKhuVucKho || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-ink-3">Đánh giá</p>
                      <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-ink">
                        <Icon icon={Star} size={14} className="text-warn" />
                        <span>
                          {product.reviewCount && product.reviewCount > 0
                            ? ((product.tongSao ?? 0) / product.reviewCount).toFixed(2)
                            : "0.0"}
                          ({product.reviewCount ?? 0} lượt)
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Inventory & Sales Metrics */}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-xl border border-line bg-surface-subtle/50 p-3">
                      <p className="text-[11px] font-medium text-ink-2">
                        Tổng nhập
                      </p>
                      <p className="mt-1 text-base font-bold text-ink tabular-nums">
                        {product.soLuongNhap ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-line bg-surface-subtle/50 p-3">
                      <p className="text-[11px] font-medium text-ink-2">
                        Đã bán
                      </p>
                      <p className="mt-1 text-base font-bold text-ink tabular-nums">
                        {product.soldCount ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-line bg-info-soft/50 p-3">
                      <p className="text-[11px] font-medium text-info">
                        Tồn kho (Read-only)
                      </p>
                      <p className="mt-1 text-base font-bold text-info tabular-nums">
                        {product.stockQuantity ?? 0}
                      </p>
                    </div>
                  </div>

                  {/* Collections */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-ink-2">
                      Bộ sưu tập (Collection)
                    </p>
                    {product.collections && product.collections.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {product.collections.map((c) => (
                          <Badge key={c} variant="info" size="sm">
                            {getCollectionLabel(c)} ({c})
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-ink-3">Chưa gán bộ sưu tập</p>
                    )}
                  </div>

                  {/* Short Description */}
                  {product.sortDesc && (
                    <div className="space-y-1 rounded-xl border border-line bg-canvas p-3.5">
                      <p className="text-xs font-semibold text-ink-2">
                        Mô tả ngắn
                      </p>
                      <p className="text-xs leading-relaxed text-ink">
                        {product.sortDesc}
                      </p>
                    </div>
                  )}

                </div>
              </div>

              {/* Variants Table */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-ink">
                    Danh sách phiên bản ({product.variants?.length ?? 0})
                  </h3>
                  <span className="text-xs text-ink-3">
                    Tồn kho chỉ thay đổi qua phiếu nhập/xuất
                  </span>
                </div>

                {product.variants && product.variants.length > 0 ? (
                  <div className="overflow-x-auto rounded-xl border border-line">
                    <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                      <thead className="border-b border-line bg-surface-subtle text-[11px] font-semibold uppercase tracking-wide text-ink-2">
                        <tr>
                          <th className="px-3.5 py-2.5">Mã PB</th>
                          <th className="px-3.5 py-2.5">Cấu hình</th>
                          <th className="px-3.5 py-2.5 text-right">Giá nhập</th>
                          <th className="px-3.5 py-2.5 text-right">Giá xuất</th>
                          <th className="px-3.5 py-2.5 text-center">Giảm</th>
                          <th className="px-3.5 py-2.5 text-right">Giá bán</th>
                          <th className="px-3.5 py-2.5 text-center">Tồn kho</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {product.variants.map((v) => {
                          const salePct =
                            v.discountPercent ??
                            (v.sale != null ? Math.round(v.sale * 100) : 0);
                          return (
                            <tr key={v.maPhienBanSP} className="bg-surface">
                              <td className="px-3.5 py-2.5 font-mono font-semibold text-ink-2">
                                #{v.maPhienBanSP}
                              </td>
                              <td className="px-3.5 py-2.5 font-medium text-ink">
                                {formatVariantLabel(v)}
                              </td>
                              <td className="px-3.5 py-2.5 text-right tabular-nums text-ink-2">
                                {v.giaNhap != null ? formatVND(v.giaNhap) : "—"}
                              </td>
                              <td className="px-3.5 py-2.5 text-right tabular-nums text-ink-2">
                                {v.originalPrice != null
                                  ? formatVND(v.originalPrice)
                                  : "—"}
                              </td>
                              <td className="px-3.5 py-2.5 text-center">
                                {salePct > 0 ? (
                                  <Badge variant="sale" size="sm">
                                    -{salePct}%
                                  </Badge>
                                ) : (
                                  <span className="text-ink-3">0%</span>
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums text-ink">
                                {v.price != null ? formatVND(v.price) : "—"}
                              </td>
                              <td className="px-3.5 py-2.5 text-center">
                                <Badge
                                  variant={
                                    (v.stockQuantity ?? 0) > 0
                                      ? "success"
                                      : "warning"
                                  }
                                  size="sm"
                                >
                                  {v.stockQuantity ?? 0}
                                </Badge>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="rounded-xl border border-line bg-canvas p-4 text-xs text-ink-3">
                    Sản phẩm này chưa có phiên bản nào.
                  </p>
                )}
              </section>

              {/* Technical Specs */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold text-ink">
                  Thông số kỹ thuật
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {flatSpecItems.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-3 rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-xs"
                    >
                      <span className="text-ink-2">{item.label}</span>
                      <span className="text-right font-semibold text-ink">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface px-5 py-4 sm:px-6">
          <Button type="button" variant="secondary" size="md" onClick={onClose}>
            Đóng
          </Button>
          {product && !isInTrash && onImport && (
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => {
                onClose();
                onImport(product);
              }}
            >
              <Icon icon={PackagePlus} size={16} />
              <span>Nhập hàng</span>
            </Button>
          )}
          {product && !isInTrash && onEdit && (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
            >
              <Icon icon={Edit3} size={16} />
              <span>Chỉnh sửa</span>
            </Button>
          )}
          {product && isInTrash && onRestore && (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => {
                onClose();
                onRestore(product);
              }}
            >
              <Icon icon={ArchiveRestore} size={16} />
              <span>Khôi phục sản phẩm</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
