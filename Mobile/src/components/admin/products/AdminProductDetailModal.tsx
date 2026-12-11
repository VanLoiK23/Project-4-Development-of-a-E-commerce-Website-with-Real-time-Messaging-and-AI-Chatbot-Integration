import React, { useEffect, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PackagePlus, Smartphone, Star, X } from "lucide-react-native";
import { Badge } from "@/components/ui/Badge";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { getAdminProductDetailApi } from "@/api/admin-products";
import { getCollectionLabel } from "@/lib/collections";
import { formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";
import {
  formatVariantLabel,
  parseProductImages,
  safeNumber,
  type AdminProductResponse,
} from "@/types/admin-product";

export interface AdminProductDetailModalProps {
  productId: number | null;
  onClose: () => void;
  onImport?: (product: AdminProductResponse) => void;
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

const KNOWN_SPEC_KEYS = new Set([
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

function DetailProductImage({
  uri,
  fallbackText,
  className,
}: {
  uri: string;
  fallbackText?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (!uri || failed) {
    return (
      <View className="flex-1 items-center justify-center gap-2 p-4">
        <Smartphone size={36} color="#8E9099" strokeWidth={1.6} />
        {fallbackText ? (
          <Text className="text-xs text-ink-3 text-center">{fallbackText}</Text>
        ) : null}
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      resizeMode="contain"
      className={className ?? "w-full h-full"}
      onError={() => setFailed(true)}
    />
  );
}

export function AdminProductDetailModal({
  productId,
  onClose,
  onImport,
}: AdminProductDetailModalProps) {
  const visible = productId !== null;
  const [product, setProduct] = useState<AdminProductResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    if (productId === null) {
      setProduct(null);
      setError(null);
      setActiveImageIdx(0);
      return;
    }

    let cancelled = false;

    async function fetchDetail() {
      setIsLoading(true);
      setError(null);
      const res = await getAdminProductDetailApi(productId as number);
      if (cancelled) return;

      if (res.ok) {
        setProduct(res.data);
        setActiveImageIdx(0);
      } else {
        setProduct(null);
        setError(res.error);
      }
      setIsLoading(false);
    }

    void fetchDetail();
    return () => {
      cancelled = true;
    };
  }, [productId, reloadTick]);

  const rawImages = product
    ? parseProductImages(product.hinhAnh, product.image)
    : [];
  const resolvedImages = rawImages
    .map((u) => resolveMediaUrl(u, "/images/phones"))
    .filter((u) => u.length > 0);
  const activeImage =
    resolvedImages[activeImageIdx] ?? resolvedImages[0] ?? "";

  const isSelling = product?.status === 1;
  const reviewCount = safeNumber(product?.reviewCount, 0);
  const tongSao = safeNumber(product?.tongSao, 0);
  const avgRating =
    reviewCount > 0 ? (tongSao / reviewCount).toFixed(2) : "0.0";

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
        {
          label: "Jack tai nghe 3.5mm",
          value: formatBool(product.headphoneJack),
        },
      ]
    : [];

  const extraSpecs = product?.specs
    ? Object.entries(product.specs).filter(([k]) => !KNOWN_SPEC_KEYS.has(k))
    : [];

  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const collections = Array.isArray(product?.collections)
    ? product.collections
    : [];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-surface">
        {/* Header */}
        <View className="flex-row items-start justify-between gap-3 border-b border-line bg-surface px-4 py-3.5">
          <View className="flex-1 min-w-0 gap-1">
            <View className="flex-row flex-wrap items-center gap-2">
              <Text
                className="text-base font-bold text-ink flex-shrink"
                numberOfLines={2}
              >
                {product
                  ? product.name || `Sản phẩm #${product.id}`
                  : `Chi tiết sản phẩm #${productId ?? ""}`}
              </Text>
              {product ? (
                <Badge variant={isSelling ? "success" : "danger"} size="sm">
                  {isSelling ? "Đang bán" : "Ngừng bán"}
                </Badge>
              ) : null}
            </View>

            <Text className="text-xs text-ink-2" numberOfLines={2}>
              {"Mã sản phẩm: "}
              <Text className="font-mono font-bold text-ink">
                {`#${productId ?? ""}`}
              </Text>
              {product?.slug ? (
                <>
                  {" • Alias: "}
                  <Text className="font-mono text-ink">{product.slug}</Text>
                </>
              ) : null}
            </Text>
          </View>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Đóng chi tiết sản phẩm"
            className="w-9 h-9 rounded-full border border-line bg-surface-subtle items-center justify-center shrink-0 active:opacity-75"
          >
            <X size={18} color="#1E1E24" strokeWidth={2} />
          </Pressable>
        </View>

        {/* Body */}
        <ScrollView
          className="flex-1 bg-canvas"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 28 }}
        >
          {isLoading ? (
            <View className="gap-4">
              <Skeleton className="h-56 w-full rounded-2xl" />
              <View className="flex-row gap-3">
                <Skeleton className="flex-1 h-20 rounded-xl" />
                <Skeleton className="flex-1 h-20 rounded-xl" />
              </View>
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
            </View>
          ) : error ? (
            <ErrorState
              title="Không thể tải chi tiết sản phẩm"
              message={error}
              onRetry={() => setReloadTick((t) => t + 1)}
            />
          ) : product ? (
            <>
              {/* Gallery */}
              <View className="rounded-2xl border border-line bg-surface p-3.5 gap-3">
                <View className="h-56 w-full rounded-xl border border-line bg-canvas p-3 items-center justify-center overflow-hidden">
                  <DetailProductImage
                    uri={activeImage}
                    fallbackText="Chưa có ảnh sản phẩm"
                  />
                </View>

                {resolvedImages.length > 1 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}
                  >
                    {resolvedImages.map((imgUrl, idx) => {
                      const isSelected = idx === activeImageIdx;
                      return (
                        <Pressable
                          key={`${imgUrl}-${idx}`}
                          onPress={() => setActiveImageIdx(idx)}
                          accessibilityRole="button"
                          accessibilityLabel={`Xem ảnh ${idx + 1}`}
                          className={cn(
                            "w-16 h-16 rounded-xl border bg-canvas p-1.5 overflow-hidden",
                            isSelected
                              ? "border-brand border-2"
                              : "border-line opacity-75"
                          )}
                        >
                          <DetailProductImage uri={imgUrl} />
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}
              </View>

              {/* General Info Grid */}
              <View className="rounded-2xl border border-line bg-surface p-4 gap-3">
                <View className="flex-row gap-3">
                  <View className="flex-1 rounded-xl border border-line bg-canvas p-3 gap-0.5">
                    <Text className="text-[11px] text-ink-3">Thương hiệu</Text>
                    <Text className="text-sm font-bold text-ink">
                      {product.brand?.trim() || "—"}
                    </Text>
                  </View>
                  <View className="flex-1 rounded-xl border border-line bg-canvas p-3 gap-0.5">
                    <Text className="text-[11px] text-ink-3">Xuất xứ</Text>
                    <Text className="text-sm font-bold text-ink">
                      {product.tenXuatXu?.trim() || "—"}
                    </Text>
                  </View>
                </View>

                <View className="flex-row gap-3">
                  <View className="flex-1 rounded-xl border border-line bg-canvas p-3 gap-0.5">
                    <Text className="text-[11px] text-ink-3">Khu vực kho</Text>
                    <Text className="text-sm font-bold text-ink">
                      {product.tenKhuVucKho?.trim() || "—"}
                    </Text>
                  </View>
                  <View className="flex-1 rounded-xl border border-line bg-canvas p-3 gap-0.5">
                    <Text className="text-[11px] text-ink-3">Đánh giá</Text>
                    <View className="flex-row items-center gap-1 mt-0.5">
                      <Star
                        size={14}
                        color="#B45309"
                        fill="#B45309"
                        strokeWidth={1.8}
                      />
                      <Text className="text-sm font-bold text-ink">
                        {`${avgRating} (${reviewCount} lượt)`}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Inventory & Sales Metrics */}
                <View className="flex-row gap-2.5 pt-1">
                  <View className="flex-1 rounded-xl border border-line bg-surface-subtle/60 p-3 items-center">
                    <Text className="text-[11px] font-medium text-ink-2 text-center">
                      Tổng nhập
                    </Text>
                    <Text className="mt-1 font-mono text-base font-bold text-ink">
                      {safeNumber(product.soLuongNhap, 0)}
                    </Text>
                  </View>

                  <View className="flex-1 rounded-xl border border-line bg-surface-subtle/60 p-3 items-center">
                    <Text className="text-[11px] font-medium text-ink-2 text-center">
                      Đã bán
                    </Text>
                    <Text className="mt-1 font-mono text-base font-bold text-ink">
                      {safeNumber(product.soldCount, 0)}
                    </Text>
                  </View>

                  <View className="flex-1 rounded-xl border border-info/30 bg-info-soft/60 p-3 items-center">
                    <Text className="text-[11px] font-semibold text-info text-center">
                      Tồn kho
                    </Text>
                    <Text className="mt-1 font-mono text-base font-bold text-info">
                      {safeNumber(product.stockQuantity, 0)}
                    </Text>
                  </View>
                </View>

                {/* Collections */}
                <View className="gap-1.5 pt-1">
                  <Text className="text-xs font-semibold text-ink-2">
                    Bộ sưu tập (Collection)
                  </Text>
                  {collections.length > 0 ? (
                    <View className="flex-row flex-wrap gap-1.5">
                      {collections.map((c) => (
                        <Badge key={c} variant="info" size="sm">
                          {`${getCollectionLabel(c)} (${c})`}
                        </Badge>
                      ))}
                    </View>
                  ) : (
                    <Text className="text-xs text-ink-3">
                      Chưa gán bộ sưu tập
                    </Text>
                  )}
                </View>

                {/* Short Description */}
                {product.sortDesc && product.sortDesc.trim() ? (
                  <View className="rounded-xl border border-line bg-canvas p-3.5 gap-1">
                    <Text className="text-xs font-semibold text-ink-2">
                      Mô tả ngắn
                    </Text>
                    <Text className="text-xs leading-5 text-ink">
                      {product.sortDesc.trim()}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Variants Vertical List/Cards */}
              <View className="rounded-2xl border border-line bg-surface p-4 gap-3">
                <View className="gap-0.5">
                  <Text className="text-sm font-bold text-ink">
                    {`Danh sách phiên bản (${variants.length})`}
                  </Text>
                  <Text className="text-[11px] text-ink-3">
                    Tồn kho chỉ thay đổi qua phiếu nhập/xuất
                  </Text>
                </View>

                {variants.length > 0 ? (
                  <View className="gap-2.5">
                    {variants.map((v) => {
                      const salePct =
                        v.discountPercent != null
                          ? safeNumber(v.discountPercent, 0)
                          : v.sale != null
                            ? Math.round(safeNumber(v.sale, 0) * 100)
                            : 0;
                      const variantStock = safeNumber(v.stockQuantity, 0);

                      return (
                        <View
                          key={v.maPhienBanSP}
                          className="rounded-xl border border-line bg-canvas p-3.5 gap-2.5"
                        >
                          <View className="flex-row items-start justify-between gap-2">
                            <View className="flex-1 min-w-0 gap-1">
                              <Text className="font-mono text-[11px] font-bold text-ink-3">
                                {`PB #${v.maPhienBanSP}`}
                              </Text>
                              <Text className="text-sm font-bold text-ink">
                                {formatVariantLabel(v)}
                              </Text>
                            </View>

                            <Badge
                              variant={variantStock > 0 ? "success" : "warning"}
                              size="sm"
                            >
                              {`Tồn: ${variantStock}`}
                            </Badge>
                          </View>

                          <View className="border-t border-line/80 pt-2.5 gap-1.5">
                            <View className="flex-row items-center justify-between">
                              <Text className="text-xs text-ink-2">
                                Giá nhập
                              </Text>
                              <Text className="font-mono text-xs font-medium text-ink">
                                {v.giaNhap != null
                                  ? formatVND(safeNumber(v.giaNhap))
                                  : "—"}
                              </Text>
                            </View>

                            <View className="flex-row items-center justify-between">
                              <Text className="text-xs text-ink-2">
                                Giá xuất
                              </Text>
                              <Text className="font-mono text-xs font-medium text-ink">
                                {v.originalPrice != null
                                  ? formatVND(safeNumber(v.originalPrice))
                                  : "—"}
                              </Text>
                            </View>

                            <View className="flex-row items-center justify-between">
                              <Text className="text-xs text-ink-2">
                                Giảm giá
                              </Text>
                              {salePct > 0 ? (
                                <Badge variant="sale" size="sm">
                                  {`-${salePct}%`}
                                </Badge>
                              ) : (
                                <Text className="text-xs text-ink-3">0%</Text>
                              )}
                            </View>

                            <View className="flex-row items-center justify-between pt-0.5">
                              <Text className="text-xs font-semibold text-ink">
                                Giá bán
                              </Text>
                              <Text className="font-mono text-sm font-bold text-ink">
                                {v.price != null
                                  ? formatVND(safeNumber(v.price))
                                  : "—"}
                              </Text>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <View className="rounded-xl border border-line bg-canvas p-4">
                    <Text className="text-xs text-ink-3 text-center">
                      Sản phẩm này chưa có phiên bản nào.
                    </Text>
                  </View>
                )}
              </View>

              {/* Technical Specs */}
              <View className="rounded-2xl border border-line bg-surface p-4 gap-3">
                <Text className="text-sm font-bold text-ink">
                  Thông số kỹ thuật
                </Text>

                <View className="rounded-xl border border-line bg-canvas overflow-hidden">
                  {flatSpecItems.map((item, idx) => (
                    <View
                      key={item.label}
                      className={cn(
                        "flex-row items-center justify-between gap-3 px-3.5 py-2.5",
                        idx < flatSpecItems.length - 1 || extraSpecs.length > 0
                          ? "border-b border-line/70"
                          : ""
                      )}
                    >
                      <Text className="text-xs text-ink-2 flex-1">
                        {item.label}
                      </Text>
                      <Text className="text-xs font-semibold text-ink text-right flex-1">
                        {item.value}
                      </Text>
                    </View>
                  ))}

                  {extraSpecs.map(([key, val], idx) => (
                    <View
                      key={key}
                      className={cn(
                        "flex-row items-center justify-between gap-3 px-3.5 py-2.5",
                        idx < extraSpecs.length - 1
                          ? "border-b border-line/70"
                          : ""
                      )}
                    >
                      <Text className="text-xs text-ink-2 flex-1">{key}</Text>
                      <Text className="text-xs font-semibold text-ink text-right flex-1">
                        {val === null || val === undefined
                          ? "—"
                          : typeof val === "boolean"
                            ? val
                              ? "Có"
                              : "Không"
                            : String(val)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </>
          ) : null}
        </ScrollView>

        {/* Footer */}
        <View className="flex-row items-center justify-end gap-2.5 border-t border-line bg-surface px-4 py-3.5">
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            className="min-h-[44px] flex-1 items-center justify-center rounded-xl border border-line bg-surface-subtle px-4 py-2.5 active:opacity-80"
          >
            <Text className="text-sm font-semibold text-ink">Đóng</Text>
          </Pressable>

          {product && onImport ? (
            <Pressable
              onPress={() => {
                onClose();
                onImport(product);
              }}
              accessibilityRole="button"
              className="min-h-[44px] flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 active:bg-brand-hover"
            >
              <PackagePlus size={16} color="#FFFFFF" strokeWidth={2} />
              <Text className="text-sm font-semibold text-ink-inverse">
                Nhập hàng
              </Text>
            </Pressable>
          ) : null}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
