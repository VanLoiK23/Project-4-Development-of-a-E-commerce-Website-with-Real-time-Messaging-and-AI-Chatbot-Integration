import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  Banknote,
  Check,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Tag,
  TicketPercent,
  X,
} from "lucide-react-native";
import { formatDate, formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";
import { evaluateDiscountEligibility } from "@/lib/checkout-storage";
import { formatCartItemVariant, type CartItemResponse } from "@/types/cart";
import type { DiscountItem, PaymentMethod } from "@/types/checkout";
import { Skeleton } from "@/components/ui/Skeleton";

export interface CheckoutOrderSummaryProps {
  items: CartItemResponse[];
  subtotal: number;
  shippingFee: number;
  discounts: DiscountItem[];
  discountsLoading: boolean;
  selectedDiscount: DiscountItem | null;
  discountAmount: number;
  finalTotal: number;
  paymentMethod: PaymentMethod;
  isSubmitting: boolean;
  isDirect?: boolean;
  showInlineSubmit?: boolean;
  onEditSource?: () => void;
  onSelectDiscount: (discount: DiscountItem | null) => void;
  onSelectPaymentMethod: (method: PaymentMethod) => void;
  onSubmit?: () => void;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  title: string;
  subtitle: string;
  badge?: string;
  icon: typeof Smartphone;
}> = [
  {
    id: "MOMO",
    title: "Thanh toán qua MoMo",
    subtitle: "Quét mã QR hoặc liên kết ví MoMo / thẻ nội địa",
    badge: "Nhanh chóng",
    icon: Smartphone,
  },
  {
    id: "VNPAY",
    title: "Thanh toán qua VNPay",
    subtitle: "ATM nội địa, Visa/Mastercard, VNPAY-QR",
    badge: "Bảo mật",
    icon: CreditCard,
  },
  {
    id: "COD",
    title: "Thanh toán khi nhận hàng (COD)",
    subtitle: "Kiểm tra thiết bị và thanh toán tiền mặt khi nhận",
    icon: Banknote,
  },
];

function CheckoutItemThumb({ image }: { image?: string }) {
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

export function getCheckoutSubmitLabel(paymentMethod: PaymentMethod): string {
  switch (paymentMethod) {
    case "MOMO":
      return "Thanh toán qua MoMo";
    case "VNPAY":
      return "Thanh toán qua VNPay";
    default:
      return "Xác nhận đặt hàng (COD)";
  }
}

export function CheckoutOrderSummary({
  items,
  subtotal,
  shippingFee,
  discounts,
  discountsLoading,
  selectedDiscount,
  discountAmount,
  finalTotal,
  paymentMethod,
  isSubmitting,
  isDirect = false,
  showInlineSubmit = false,
  onEditSource,
  onSelectDiscount,
  onSelectPaymentMethod,
  onSubmit,
}: CheckoutOrderSummaryProps) {
  const submitLabel = getCheckoutSubmitLabel(paymentMethod);

  return (
    <View className="rounded-2xl border border-line bg-surface p-4 gap-5">
      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-line pb-3.5">
        <Text className="text-base font-bold tracking-wide text-ink uppercase">
          Đơn hàng của bạn
        </Text>
        {onEditSource ? (
          <Pressable
            onPress={onEditSource}
            hitSlop={6}
            accessibilityRole="button"
          >
            <Text className="text-xs font-semibold text-tech">
              {isDirect ? "Đổi sản phẩm" : "Sửa giỏ hàng"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Product Items */}
      <View className="gap-3">
        {items.map((item, idx) => {
          const itemPrice = item.price ?? 0;
          const itemSubtotal = item.subtotal ?? itemPrice * item.soluong;
          const variant = formatCartItemVariant(item);

          return (
            <View
              key={`${item.id}-${item.maPhienBanSp}-${idx}`}
              className={`flex-row items-center gap-3 ${
                idx > 0 ? "pt-3 border-t border-line/70" : ""
              }`}
            >
              <View className="relative w-14 h-14 rounded-xl border border-line bg-canvas p-1.5 items-center justify-center overflow-hidden">
                <CheckoutItemThumb image={item.image} />
                <View className="absolute right-0 top-0 min-w-[20px] h-5 px-1 rounded-bl-md bg-brand items-center justify-center">
                  <Text className="text-[11px] font-bold text-ink-inverse">
                    {item.soluong}
                  </Text>
                </View>
              </View>

              <View className="flex-1 min-w-0">
                <Text
                  numberOfLines={1}
                  className="text-sm font-semibold text-ink"
                >
                  {item.productName || "Thiết bị công nghệ"}
                </Text>
                <Text numberOfLines={1} className="text-xs text-ink-2 mt-0.5">
                  {variant}
                </Text>
              </View>

              <View className="items-end shrink-0">
                <Text className="text-sm font-bold text-ink">
                  {formatVND(itemSubtotal)}
                </Text>
                {item.soluong > 1 ? (
                  <Text className="text-[11px] text-ink-3">
                    {formatVND(itemPrice)}/cái
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      {/* Price Breakdown Card */}
      <View className="rounded-xl border border-line bg-surface-subtle p-3.5 gap-2.5">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-sm text-ink-2">Tạm tính</Text>
          <Text className="text-sm font-semibold text-ink">
            {formatVND(subtotal)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-sm text-ink-2">Phí ship</Text>
          <Text
            className={`text-sm font-semibold ${
              shippingFee === 0 ? "text-checkout-success" : "text-ink"
            }`}
          >
            {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
          </Text>
        </View>

        {selectedDiscount && discountAmount > 0 ? (
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-1.5">
              <Tag size={13} color="#0284C7" />
              <Text className="text-sm font-medium text-tech">
                Mã {selectedDiscount.code}
              </Text>
            </View>
            <Text className="text-sm font-semibold text-checkout-success">
              -{formatVND(discountAmount)}
            </Text>
          </View>
        ) : null}

        <View className="border-t border-line pt-2.5 flex-row items-end justify-between gap-3">
          <View>
            <Text className="text-sm font-bold text-ink">
              Tổng tiền thanh toán
            </Text>
            <Text className="text-[11px] text-ink-3">
              Đã bao gồm thuế VAT (nếu có)
            </Text>
          </View>
          <Text className="text-xl font-bold text-tech tracking-tight">
            {formatVND(finalTotal)}
          </Text>
        </View>
      </View>

      {/* Discount Picker */}
      <View className="gap-2.5">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            <TicketPercent size={16} color="#0284C7" />
            <Text className="text-sm font-bold text-ink">
              Chọn Mã Giảm Giá
            </Text>
          </View>

          {selectedDiscount ? (
            <Pressable
              disabled={isSubmitting}
              onPress={() => onSelectDiscount(null)}
              hitSlop={6}
              accessibilityRole="button"
              className={`flex-row items-center gap-1 ${
                isSubmitting ? "opacity-50" : ""
              }`}
            >
              <X size={12} color="#DC2626" />
              <Text className="text-xs font-semibold text-checkout-error">
                Bỏ chọn
              </Text>
            </Pressable>
          ) : null}
        </View>

        {discountsLoading ? (
          <View className="gap-2">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </View>
        ) : discounts.length === 0 ? (
          <View className="rounded-xl border border-dashed border-line bg-surface-subtle/50 px-3.5 py-2.5">
            <Text className="text-xs text-ink-2">
              Hiện chưa có mã giảm giá khả dụng cho đơn hàng này.
            </Text>
          </View>
        ) : (
          <View className="gap-2">
            {discounts.map((discount) => {
              const { eligible, reason } = evaluateDiscountEligibility(
                discount,
                subtotal
              );
              const isSelected = selectedDiscount?.id === discount.id;

              return (
                <Pressable
                  key={discount.id}
                  disabled={!eligible || isSubmitting}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected, disabled: !eligible }}
                  onPress={() =>
                    onSelectDiscount(isSelected ? null : discount)
                  }
                  className={`rounded-xl border px-3.5 py-2.5 flex-row items-start justify-between gap-3 ${
                    !eligible || isSubmitting ? "opacity-60" : ""
                  } ${
                    isSelected
                      ? "border-tech bg-tech-soft"
                      : "border-line bg-surface active:bg-surface-subtle"
                  }`}
                >
                  <View className="flex-1 min-w-0 gap-1">
                    <View className="flex-row flex-wrap items-center gap-1.5">
                      <View
                        className={`px-2 py-0.5 rounded ${
                          isSelected ? "bg-tech" : "bg-surface-subtle"
                        }`}
                      >
                        <Text
                          className={`font-mono text-xs font-bold ${
                            isSelected ? "text-ink-inverse" : "text-ink"
                          }`}
                        >
                          {discount.code}
                        </Text>
                      </View>
                      <Text className="text-xs font-semibold text-checkout-success">
                        Giảm {formatVND(discount.discountAmount)}
                      </Text>
                    </View>

                    {discount.description ? (
                      <Text
                        numberOfLines={1}
                        className="text-xs text-ink-2"
                      >
                        {discount.description}
                      </Text>
                    ) : null}

                    <Text className="text-[11px] text-ink-3">
                      {eligible
                        ? `Đơn từ ${formatVND(discount.paymentLimit)} · HSD ${formatDate(
                            discount.expirationDate
                          )}`
                        : reason}
                    </Text>
                  </View>

                  <View
                    className={`mt-0.5 w-5 h-5 rounded-full border items-center justify-center ${
                      isSelected
                        ? "border-tech bg-tech"
                        : "border-line bg-surface"
                    }`}
                  >
                    {isSelected ? (
                      <Check size={12} color="#FFFFFF" strokeWidth={2.5} />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* Payment Methods */}
      <View className="gap-2.5 pt-1">
        <Text className="text-sm font-bold text-ink">
          Chọn hình thức thanh toán
        </Text>

        <View className="gap-2">
          {PAYMENT_OPTIONS.map((option) => {
            const isSelected = paymentMethod === option.id;
            const OptionIcon = option.icon;

            return (
              <Pressable
                key={option.id}
                disabled={isSubmitting}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected, disabled: isSubmitting }}
                onPress={() => onSelectPaymentMethod(option.id)}
                className={`min-h-[58px] rounded-xl border px-3.5 py-3 flex-row items-center gap-3 ${
                  isSubmitting ? "opacity-60" : ""
                } ${
                  isSelected
                    ? "border-tech bg-tech-soft"
                    : "border-line bg-surface active:bg-surface-subtle"
                }`}
              >
                <View
                  className={`w-9 h-9 rounded-lg border items-center justify-center ${
                    isSelected
                      ? "border-tech bg-tech"
                      : "border-line bg-surface-subtle"
                  }`}
                >
                  <OptionIcon
                    size={18}
                    color={isSelected ? "#FFFFFF" : "#5A5D68"}
                    strokeWidth={2}
                  />
                </View>

                <View className="flex-1 min-w-0">
                  <View className="flex-row flex-wrap items-center gap-1.5">
                    <Text className="text-sm font-semibold text-ink">
                      {option.title}
                    </Text>
                    {option.badge ? (
                      <View className="rounded-full bg-tech-soft px-2 py-0.5">
                        <Text className="text-[10px] font-bold text-tech">
                          {option.badge}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text className="text-xs text-ink-2 mt-0.5">
                    {option.subtitle}
                  </Text>
                </View>

                <View
                  className={`w-5 h-5 rounded-full border items-center justify-center ${
                    isSelected
                      ? "border-tech bg-tech"
                      : "border-line bg-surface"
                  }`}
                >
                  {isSelected ? (
                    <Check size={12} color="#FFFFFF" strokeWidth={2.5} />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Optional Inline Submit CTA */}
      {showInlineSubmit && onSubmit ? (
        <Pressable
          disabled={isSubmitting || items.length === 0}
          onPress={onSubmit}
          accessibilityRole="button"
          className={`min-h-[48px] rounded-xl bg-tech px-5 py-3 flex-row items-center justify-center gap-2 ${
            isSubmitting || items.length === 0
              ? "opacity-60"
              : "active:bg-tech-hover"
          }`}
        >
          {isSubmitting ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text className="text-base font-bold text-ink-inverse">
                Đang xử lý đơn hàng...
              </Text>
            </>
          ) : (
            <>
              <Lock size={16} color="#FFFFFF" strokeWidth={2.2} />
              <Text className="text-base font-bold text-ink-inverse">
                {submitLabel}
              </Text>
            </>
          )}
        </Pressable>
      ) : null}

      {/* Guarantee note */}
      <View className="flex-row items-center justify-center gap-1.5 pt-1">
        <ShieldCheck size={14} color="#059669" />
        <Text className="text-xs text-ink-3">
          Mã hóa SSL · Cam kết hoàn tiền nếu giao dịch lỗi
        </Text>
      </View>
    </View>
  );
}
