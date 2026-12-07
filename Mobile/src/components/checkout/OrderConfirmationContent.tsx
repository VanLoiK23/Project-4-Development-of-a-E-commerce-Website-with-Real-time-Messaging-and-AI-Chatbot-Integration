import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Home,
  MapPin,
  PackageCheck,
  ReceiptText,
  ShoppingBag,
  Smartphone,
  XCircle,
} from "lucide-react-native";
import { formatDate, formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import { formatPaymentMethodLabel } from "@/lib/checkout-storage";
import type {
  OrderStatusResponse,
  PaymentGatewayStatus,
  PendingOrderSnapshot,
} from "@/types/checkout";

export interface OrderConfirmationContentProps {
  status: PaymentGatewayStatus;
  title: string;
  description: string;
  failureReason?: string;
  orderStatus: OrderStatusResponse | null;
  snapshot: PendingOrderSnapshot | null;
  fallbackOrderId?: string | null;
  fallbackCodeCart?: string | null;
  fallbackMethod?: string | null;
  onOpenPopup?: () => void;
  onRetryCheck?: () => void;
  onReopenGateway?: () => void;
  isChecking?: boolean;
}

function SnapshotItemThumb({ image }: { image?: string }) {
  const [imgError, setImgError] = useState(false);
  const uri = resolveMediaUrl(image, "/images/phones");

  if (uri && !imgError) {
    return (
      <Image
        source={{ uri }}
        resizeMode="contain"
        className="w-full h-full"
        onError={() => setImgError(true)}
      />
    );
  }
  return <Smartphone size={22} color="#8E9099" strokeWidth={1.6} />;
}

export function OrderConfirmationContent({
  status,
  title,
  description,
  failureReason,
  orderStatus,
  snapshot,
  fallbackOrderId,
  fallbackCodeCart,
  fallbackMethod,
  onOpenPopup,
  onRetryCheck,
  onReopenGateway,
  isChecking = false,
}: OrderConfirmationContentProps) {
  const router = useRouter();

  const displayOrderId =
    orderStatus?.id ?? snapshot?.orderId ?? fallbackOrderId;
  const displayCodeCart =
    orderStatus?.codeCart || snapshot?.codeCart || fallbackCodeCart || "";
  const displayOrderRef =
    displayCodeCart || (displayOrderId ? `#${displayOrderId}` : "Đang cập nhật");

  const displayMethod = formatPaymentMethodLabel(
    orderStatus?.payment || snapshot?.paymentMethod || fallbackMethod
  );
  const displayTotal = Number(
    orderStatus?.tongTien ?? snapshot?.totalAmount ?? 0
  );
  const displayShippingFee = Number(
    orderStatus?.feeTransport ?? snapshot?.shippingFee ?? 0
  );
  const displayCreatedAt =
    orderStatus?.thoiGian || snapshot?.createdAt || new Date().toISOString();

  const statusConfig = {
    COMPLETED: {
      Icon: CheckCircle2,
      bannerClass: "border-checkout-success/35 bg-checkout-success-soft",
      iconBgClass: "bg-checkout-success",
      badgeClass: "bg-checkout-success/15",
      badgeTextClass: "text-checkout-success",
      badgeLabel: "Đặt hàng & thanh toán thành công",
    },
    FAILED: {
      Icon: XCircle,
      bannerClass: "border-checkout-error/35 bg-checkout-error-soft",
      iconBgClass: "bg-checkout-error",
      badgeClass: "bg-checkout-error/15",
      badgeTextClass: "text-checkout-error",
      badgeLabel: "Thanh toán thất bại / Đã hủy",
    },
    PENDING: {
      Icon: Clock,
      bannerClass: "border-warn/35 bg-warn-soft",
      iconBgClass: "bg-warn",
      badgeClass: "bg-warn/15",
      badgeTextClass: "text-warn",
      badgeLabel: "Đang chờ xác nhận thanh toán",
    },
  }[status];

  const StatusIcon = statusConfig.Icon;

  return (
    <View className="gap-4">
      <View
        className={`rounded-2xl border p-5 gap-4 ${statusConfig.bannerClass}`}
      >
        <View className="flex-row items-start gap-3.5">
          <View
            className={`w-12 h-12 rounded-2xl items-center justify-center shrink-0 ${statusConfig.iconBgClass}`}
          >
            <StatusIcon size={26} color="#FFFFFF" strokeWidth={2.2} />
          </View>

          <View className="flex-1 gap-1.5">
            <View
              className={`self-start rounded-full px-3 py-1 ${statusConfig.badgeClass}`}
            >
              <Text
                className={`text-xs font-bold ${statusConfig.badgeTextClass}`}
              >
                {statusConfig.badgeLabel}
              </Text>
            </View>

            <Text className="text-lg font-bold text-ink">{title}</Text>
            <Text className="text-sm text-ink-2 leading-5">{description}</Text>

            {status === "FAILED" && failureReason ? (
              <View className="mt-1 flex-row items-start gap-2 rounded-xl border border-checkout-error/30 bg-surface px-3 py-2">
                <View className="mt-0.5">
                  <AlertTriangle size={14} color="#DC2626" />
                </View>
                <Text className="flex-1 text-xs font-medium text-checkout-error leading-4">
                  Lý do: {failureReason}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {onOpenPopup ? (
          <Pressable
            onPress={onOpenPopup}
            accessibilityRole="button"
            className="self-start rounded-lg border border-line bg-surface px-3.5 py-2 active:bg-surface-subtle"
          >
            <Text className="text-xs font-semibold text-ink">Xem tóm tắt</Text>
          </Pressable>
        ) : null}
      </View>

      <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
        <View className="flex-row items-center gap-2 border-b border-line pb-3">
          <View className="w-8 h-8 rounded-lg bg-tech-soft items-center justify-center">
            <ReceiptText size={17} color="#0284C7" />
          </View>
          <Text className="text-base font-bold text-ink">
            Thông tin đơn hàng
          </Text>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center justify-between gap-4">
            <Text className="text-sm text-ink-2">Mã đơn hàng</Text>
            <Text className="text-sm font-mono font-bold text-ink">
              {displayOrderRef}
            </Text>
          </View>

          {displayOrderId ? (
            <View className="flex-row items-center justify-between gap-4">
              <Text className="text-sm text-ink-2">Số phiếu xuất</Text>
              <Text className="text-sm font-mono font-semibold text-ink">
                #{displayOrderId}
              </Text>
            </View>
          ) : null}

          <View className="flex-row items-center justify-between gap-4">
            <Text className="text-sm text-ink-2">Ngày đặt</Text>
            <Text className="text-sm font-medium text-ink">
              {formatDate(displayCreatedAt)}
            </Text>
          </View>

          <View className="flex-row items-center justify-between gap-4">
            <Text className="text-sm text-ink-2">Hình thức thanh toán</Text>
            <Text className="text-sm font-semibold text-tech text-right flex-1">
              {displayMethod}
            </Text>
          </View>

          <View className="flex-row items-center justify-between gap-4 border-t border-line pt-2.5">
            <Text className="text-sm font-bold text-ink">
              Tổng tiền thanh toán
            </Text>
            <Text className="text-lg font-bold text-ink">
              {displayTotal > 0 ? formatVND(displayTotal) : "Đang cập nhật"}
            </Text>
          </View>
        </View>
      </View>

      {/* Shipping Recipient Card */}
      <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
        <View className="flex-row items-center gap-2 border-b border-line pb-3">
          <View className="w-8 h-8 rounded-lg bg-tech-soft items-center justify-center">
            <MapPin size={17} color="#0284C7" />
          </View>
          <Text className="text-base font-bold text-ink">
            Thông tin nhận hàng
          </Text>
        </View>

        {snapshot?.shippingInfo ? (
          <View className="gap-2.5">
            <View className="flex-row justify-between gap-3">
              <Text className="text-sm text-ink-2">Người nhận</Text>
              <Text className="text-sm font-semibold text-ink text-right flex-1">
                {snapshot.shippingInfo.hoVaTen}
              </Text>
            </View>
            <View className="flex-row justify-between gap-3">
              <Text className="text-sm text-ink-2">Số điện thoại</Text>
              <Text className="text-sm font-medium text-ink text-right flex-1">
                {snapshot.shippingInfo.soDienThoai}
              </Text>
            </View>
            <View className="flex-row justify-between gap-3">
              <Text className="text-sm text-ink-2">Email</Text>
              <Text className="text-sm font-medium text-ink text-right flex-1">
                {snapshot.shippingInfo.email}
              </Text>
            </View>
            <View className="flex-row justify-between gap-3">
              <Text className="text-sm text-ink-2">Địa chỉ</Text>
              <Text className="text-sm font-medium text-ink text-right flex-1">
                {[
                  snapshot.shippingInfo.streetName,
                  snapshot.shippingInfo.district,
                  snapshot.shippingInfo.city,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </Text>
            </View>
            {snapshot.shippingInfo.note ? (
              <View className="flex-row justify-between gap-3 border-t border-line pt-2.5">
                <Text className="text-sm text-ink-2">Ghi chú</Text>
                <Text className="text-sm text-ink-2 italic text-right flex-1">
                  {snapshot.shippingInfo.note}
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <Text className="text-sm text-ink-2 leading-5">
            Thông tin địa chỉ giao hàng của bạn đã được lưu cùng mã đơn{" "}
            <Text className="font-mono font-semibold text-ink">
              {displayOrderRef}
            </Text>
            .
          </Text>
        )}
      </View>

      {/* Product Breakdown */}
      {snapshot && snapshot.items.length > 0 ? (
        <View className="rounded-2xl border border-line bg-surface p-4 gap-3.5">
          <View className="flex-row items-center gap-2 border-b border-line pb-3">
            <View className="w-8 h-8 rounded-lg bg-tech-soft items-center justify-center">
              <PackageCheck size={17} color="#0284C7" />
            </View>
            <Text className="text-base font-bold text-ink">
              Sản phẩm trong đơn ({snapshot.items.length})
            </Text>
          </View>

          <View className="gap-3">
            {snapshot.items.map((item, idx) => (
              <View
                key={`${item.id}-${idx}`}
                className={`flex-row items-center gap-3 ${
                  idx > 0 ? "pt-3 border-t border-line/70" : ""
                }`}
              >
                <View className="w-14 h-14 rounded-xl border border-line bg-canvas p-1.5 items-center justify-center overflow-hidden">
                  <SnapshotItemThumb image={item.image} />
                </View>

                <View className="flex-1 min-w-0">
                  <Text
                    numberOfLines={1}
                    className="text-sm font-semibold text-ink"
                  >
                    {item.productName}
                  </Text>
                  <Text className="text-xs text-ink-2 mt-0.5">
                    {item.variantLabel} · SL: {item.quantity}
                  </Text>
                </View>

                <Text className="text-sm font-bold text-ink shrink-0">
                  {formatVND(item.subtotal)}
                </Text>
              </View>
            ))}
          </View>

          <View className="rounded-xl border border-line bg-surface-subtle p-3.5 gap-2">
            <View className="flex-row justify-between">
              <Text className="text-sm text-ink-2">Tạm tính</Text>
              <Text className="text-sm font-semibold text-ink">
                {formatVND(snapshot.subtotal)}
              </Text>
            </View>

            <View className="flex-row justify-between">
              <Text className="text-sm text-ink-2">Phí ship</Text>
              <Text
                className={`text-sm font-semibold ${
                  displayShippingFee === 0
                    ? "text-checkout-success"
                    : "text-ink"
                }`}
              >
                {displayShippingFee === 0
                  ? "Miễn phí"
                  : formatVND(displayShippingFee)}
              </Text>
            </View>

            {snapshot.discountAmount > 0 ? (
              <View className="flex-row justify-between">
                <Text className="text-sm font-medium text-tech">
                  Mã giảm giá ({snapshot.discountCode})
                </Text>
                <Text className="text-sm font-semibold text-checkout-success">
                  -{formatVND(snapshot.discountAmount)}
                </Text>
              </View>
            ) : null}

            <View className="flex-row justify-between border-t border-line pt-2">
              <Text className="text-base font-bold text-ink">
                Tổng thanh toán
              </Text>
              <Text className="text-base font-bold text-tech">
                {formatVND(displayTotal)}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Navigation Actions */}
      <View className="gap-2.5 pt-1">
        {status === "PENDING" && onRetryCheck ? (
          <Pressable
            disabled={isChecking}
            onPress={onRetryCheck}
            accessibilityRole="button"
            className={`min-h-[46px] rounded-xl bg-tech px-5 py-3 flex-row items-center justify-center gap-2 ${
              isChecking ? "opacity-60" : "active:bg-tech-hover"
            }`}
          >
            {isChecking ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : null}
            <Text className="text-sm font-bold text-ink-inverse">
              {isChecking ? "Đang kiểm tra..." : "Kiểm tra lại trạng thái"}
            </Text>
          </Pressable>
        ) : null}

        {status === "PENDING" && onReopenGateway ? (
          <Pressable
            onPress={onReopenGateway}
            accessibilityRole="button"
            className="min-h-[46px] rounded-xl border border-tech bg-tech-soft px-5 py-3 flex-row items-center justify-center gap-2 active:opacity-80"
          >
            <ExternalLink size={16} color="#0284C7" />
            <Text className="text-sm font-bold text-tech">
              Mở lại cổng thanh toán
            </Text>
          </Pressable>
        ) : null}

        {status === "FAILED" ? (
          <Pressable
            onPress={() => router.replace("/checkout" as never)}
            accessibilityRole="button"
            className="min-h-[46px] rounded-xl bg-tech px-5 py-3 flex-row items-center justify-center gap-2 active:bg-tech-hover"
          >
            <ArrowLeft size={16} color="#FFFFFF" />
            <Text className="text-sm font-bold text-ink-inverse">
              Quay lại trang thanh toán
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => router.replace("/(tabs)")}
          accessibilityRole="button"
          className={`min-h-[46px] rounded-xl px-5 py-3 flex-row items-center justify-center gap-2 ${
            status === "COMPLETED"
              ? "bg-tech active:bg-tech-hover"
              : "border border-line bg-surface active:bg-surface-subtle"
          }`}
        >
          <Home
            size={16}
            color={status === "COMPLETED" ? "#FFFFFF" : "#1E1E24"}
          />
          <Text
            className={`text-sm font-bold ${
              status === "COMPLETED" ? "text-ink-inverse" : "text-ink"
            }`}
          >
            Về trang chủ
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace("/(tabs)/products")}
          accessibilityRole="button"
          className="min-h-[46px] rounded-xl border border-line bg-surface px-5 py-3 flex-row items-center justify-center gap-2 active:bg-surface-subtle"
        >
          <ShoppingBag size={16} color="#5A5D68" />
          <Text className="text-sm font-semibold text-ink-2">
            Tiếp tục mua sắm
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
