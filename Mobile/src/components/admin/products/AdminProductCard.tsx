import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Switch,
  Text,
  View,
} from "react-native";
import { Eye, PackagePlus, Smartphone } from "lucide-react-native";
import { Badge } from "@/components/ui/Badge";
import { getCollectionLabel } from "@/lib/collections";
import { formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";
import {
  parseProductImages,
  safeNumber,
  type AdminProductResponse,
} from "@/types/admin-product";

export interface AdminProductCardProps {
  product: AdminProductResponse;
  isStatusLoading?: boolean;
  disableStatusToggle?: boolean;
  onToggleStatus: (product: AdminProductResponse) => void;
  onViewDetail: (product: AdminProductResponse) => void;
  onOpenImport: (product: AdminProductResponse) => void;
}

function ProductThumb({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(src, "/images/phones");

  if (!resolved || failed) {
    return (
      <View className="w-16 h-16 rounded-xl border border-line bg-surface-subtle items-center justify-center shrink-0">
        <Smartphone size={24} color="#8E9099" strokeWidth={1.6} />
      </View>
    );
  }

  return (
    <View className="w-16 h-16 rounded-xl border border-line bg-canvas p-1 overflow-hidden items-center justify-center shrink-0">
      <Image
        source={{ uri: resolved }}
        resizeMode="contain"
        className="w-full h-full"
        onError={() => setFailed(true)}
      />
    </View>
  );
}

export function AdminProductCard({
  product,
  isStatusLoading = false,
  disableStatusToggle = false,
  onToggleStatus,
  onViewDetail,
  onOpenImport,
}: AdminProductCardProps) {
  const images = parseProductImages(product.hinhAnh, product.image);
  const thumbUrl = images[0] ?? null;
  const isSelling = product.status === 1;
  const stockQty = safeNumber(product.stockQuantity, 0);
  const soldQty = safeNumber(product.soldCount, 0);
  const variantCount = Array.isArray(product.variants)
    ? product.variants.length
    : 0;
  const hasPrice =
    product.price !== null &&
    product.price !== undefined &&
    Number.isFinite(Number(product.price));
  const priceValue = safeNumber(product.price, 0);
  const originalPriceValue = safeNumber(product.originalPrice, 0);
  const hasSale =
    hasPrice &&
    product.originalPrice !== null &&
    product.originalPrice !== undefined &&
    originalPriceValue > priceValue;
  const discountPercent = safeNumber(product.discountPercent, 0);

  return (
    <View className="rounded-2xl border border-line bg-surface p-4 gap-3">
      {/* Top Info Row */}
      <View className="flex-row items-start gap-3">
        <ProductThumb src={thumbUrl} />

        <View className="flex-1 min-w-0 gap-1">
          <View className="flex-row flex-wrap items-center gap-1.5">
            <View className="rounded-md bg-surface-subtle border border-line px-1.5 py-0.5">
              <Text className="font-mono text-[11px] font-bold text-ink-2">
                {`#${product.id}`}
              </Text>
            </View>
            <Text className="text-xs font-medium text-ink-2" numberOfLines={1}>
              {`${product.brand?.trim() || "Chưa phân loại"} • ${variantCount} phiên bản`}
            </Text>
          </View>

          <Pressable
            onPress={() => onViewDetail(product)}
            accessibilityRole="button"
            accessibilityLabel={`Xem chi tiết ${product.name || `Sản phẩm #${product.id}`}`}
            className="active:opacity-75"
          >
            <Text
              className="text-[15px] font-bold text-ink leading-5"
              numberOfLines={2}
            >
              {product.name || `Sản phẩm #${product.id}`}
            </Text>
          </Pressable>

          {Array.isArray(product.collections) && product.collections.length > 0 ? (
            <View className="flex-row flex-wrap gap-1 pt-0.5">
              {product.collections.slice(0, 2).map((col) => (
                <Badge key={col} variant="default" size="sm">
                  {getCollectionLabel(col)}
                </Badge>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      {/* Price & Inventory Metrics Row */}
      <View className="flex-row items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-3 py-2.5">
        <View className="flex-1 min-w-0 gap-0.5">
          <Text className="text-[11px] font-medium text-ink-3">Giá bán</Text>
          {hasPrice ? (
            <View className="gap-0.5">
              <View className="flex-row flex-wrap items-center gap-1.5">
                <Text className="font-mono text-sm font-bold text-ink">
                  {formatVND(priceValue)}
                </Text>
                {hasSale && discountPercent > 0 ? (
                  <Badge variant="sale" size="sm">
                    {`-${discountPercent}%`}
                  </Badge>
                ) : null}
              </View>
              {hasSale ? (
                <Text className="font-mono text-[11px] text-ink-3 line-through">
                  {formatVND(originalPriceValue)}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text className="text-xs font-medium text-ink-3">Chưa có giá</Text>
          )}
        </View>

        <View className="items-end gap-1 shrink-0">
          <Badge variant={stockQty > 0 ? "info" : "warning"} size="sm">
            {`Kho: ${stockQty}`}
          </Badge>
          <Text className="text-[11px] font-medium text-ink-2">
            {`Đã bán: ${soldQty}`}
          </Text>
        </View>
      </View>

      {/* 3 Actions Row: Status Switch + View Detail + Import Stock */}
      <View className="flex-row items-center justify-between gap-2 border-t border-line pt-3">
        {/* Action 1: Selling Status Switch */}
        <View className="flex-row items-center gap-2">
          <Switch
            value={isSelling}
            onValueChange={() => onToggleStatus(product)}
            disabled={isStatusLoading || disableStatusToggle}
            trackColor={{ false: "#D8DCE2", true: "#15803D" }}
            thumbColor="#FFFFFF"
            ios_backgroundColor="#D8DCE2"
            accessibilityLabel={`Trạng thái bán ${product.name || ""}`}
          />
          <View className="flex-row items-center gap-1.5">
            {isStatusLoading ? (
              <ActivityIndicator size="small" color="#1E1E24" />
            ) : null}
            <Text
              className={cn(
                "text-xs font-semibold",
                isSelling ? "text-success" : "text-danger"
              )}
            >
              {isSelling ? "Đang bán" : "Ngừng bán"}
            </Text>
          </View>
        </View>

        {/* Actions 2 & 3: Detail & Import */}
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => onViewDetail(product)}
            accessibilityRole="button"
            accessibilityLabel={`Xem chi tiết ${product.name || ""}`}
            className="min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3 py-2 active:opacity-80"
          >
            <Eye size={14} color="#1E1E24" strokeWidth={2} />
            <Text className="text-xs font-semibold text-ink">Chi tiết</Text>
          </Pressable>

          <Pressable
            onPress={() => onOpenImport(product)}
            accessibilityRole="button"
            accessibilityLabel={`Nhập hàng ${product.name || ""}`}
            className="min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2 active:bg-brand-hover"
          >
            <PackagePlus size={14} color="#FFFFFF" strokeWidth={2} />
            <Text className="text-xs font-semibold text-ink-inverse">
              Nhập hàng
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
