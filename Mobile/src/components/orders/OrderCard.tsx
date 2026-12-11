import React from "react";
import { Pressable, Text, View } from "react-native";
import {
  Ban,
  CreditCard,
  Eye,
  MessageSquareWarning,
  Star,
  Truck,
} from "lucide-react-native";
import { Badge } from "@/components/ui/Badge";
import { formatVND } from "@/lib/formatters";
import {
  formatOrderDateTime,
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  type CustomerOrderSummary,
} from "@/types/customer-order";

export interface OrderCardProps {
  order: CustomerOrderSummary;
  onViewDetail: (orderId: number) => void;
  onCancelOrder: (order: CustomerOrderSummary) => void;
  onReviewOrder: (order: CustomerOrderSummary) => void;
}

export function OrderCard({
  order,
  onViewDetail,
  onCancelOrder,
  onReviewOrder,
}: OrderCardProps) {
  const statusMeta = getOrderStatusMeta(order.status);
  const paymentMeta = getPaymentStatusMeta(order.statusPayment);
  const canCancel = order.status === 0;
  const canReview = order.status === 4;
  const shippingFee = Number(order.feeTransport ?? 0);
  const totalAmount = Number(order.tongTien ?? 0);

  return (
    <Pressable
      onPress={() => onViewDetail(order.id)}
      accessibilityRole="button"
      accessibilityLabel={`Đơn hàng ${order.codeCart || `#${order.id}`}`}
      className="rounded-2xl border border-line bg-surface p-4 gap-3 active:bg-canvas/60"
    >
      {/* Top row: Order code + Date + Status badge */}
      <View className="flex-row items-start justify-between gap-2 border-b border-line pb-3">
        <View className="flex-1 min-w-0 gap-0.5">
          <View className="flex-row items-center flex-wrap gap-1.5">
            <Text className="text-xs font-medium text-ink-3">Mã đơn:</Text>
            <Text className="font-mono text-sm font-bold text-ink">
              {order.codeCart || `#${order.id}`}
            </Text>
          </View>
          <Text className="text-xs text-ink-2">
            Ngày đặt: {formatOrderDateTime(order.thoiGian)}
          </Text>
        </View>

        <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
      </View>

      {/* Middle info: Payment method, Payment status, Shipping fee */}
      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2 flex-1 min-w-0">
            <CreditCard size={15} color="#6B6E78" strokeWidth={2} />
            <Text className="text-xs text-ink-2 flex-1" numberOfLines={1}>
              Thanh toán:{" "}
              <Text className="font-semibold text-ink">
                {getPaymentMethodLabel(order.payment)}
              </Text>
            </Text>
          </View>

          <Badge variant={paymentMeta.badgeVariant} size="sm">
            {paymentMeta.label}
          </Badge>
        </View>

        <View className="flex-row items-center gap-2">
          <Truck size={15} color="#6B6E78" strokeWidth={2} />
          <Text className="text-xs text-ink-2">
            Phí vận chuyển:{" "}
            <Text className="font-semibold text-ink">
              {shippingFee > 0 ? formatVND(shippingFee) : "Miễn phí"}
            </Text>
          </Text>
        </View>
      </View>

      {/* Optional feedback / cancellation reason */}
      {order.feeback && order.feeback.trim() ? (
        <View className="flex-row items-start gap-2 rounded-xl border border-line bg-canvas px-3 py-2">
          <View className="mt-0.5">
            <MessageSquareWarning size={14} color="#5A5D68" strokeWidth={2} />
          </View>
          <Text className="flex-1 text-xs text-ink-2 leading-4">
            <Text className="font-semibold text-ink">Lý do / Phản hồi: </Text>
            {order.feeback.trim()}
          </Text>
        </View>
      ) : null}

      {/* Bottom row: Total + Action buttons */}
      <View className="border-t border-line pt-3 gap-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-medium text-ink-2">Tổng tiền</Text>
          <Text className="text-base font-bold text-ink">
            {formatVND(totalAmount)}
          </Text>
        </View>

        <View className="flex-row flex-wrap items-center justify-end gap-2">
          <Pressable
            onPress={() => onViewDetail(order.id)}
            accessibilityRole="button"
            className="min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3.5 py-2 active:opacity-80"
          >
            <Eye size={15} color="#1E1E24" strokeWidth={2} />
            <Text className="text-xs font-semibold text-ink">Xem chi tiết</Text>
          </Pressable>

          {canCancel ? (
            <Pressable
              onPress={() => onCancelOrder(order)}
              accessibilityRole="button"
              className="min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2 active:opacity-80"
            >
              <Ban size={15} color="#B91C1C" strokeWidth={2} />
              <Text className="text-xs font-semibold text-danger">
                Hủy đơn hàng
              </Text>
            </Pressable>
          ) : null}

          {canReview ? (
            <Pressable
              onPress={() => onReviewOrder(order)}
              accessibilityRole="button"
              className="min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 active:bg-brand-hover"
            >
              <Star size={15} color="#F59E0B" fill="#F59E0B" strokeWidth={2} />
              <Text className="text-xs font-semibold text-ink-inverse">
                Đánh giá sản phẩm
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
