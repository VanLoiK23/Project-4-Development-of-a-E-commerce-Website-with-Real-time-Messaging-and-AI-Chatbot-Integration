"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Banknote,
  Check,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Tag,
  TicketPercent,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatVND } from "@/lib/formatters";
import { Icon } from "@/components/ui/Icon";
import { formatCartItemVariant, type CartItemResponse } from "@/types/cart";
import { evaluateDiscountEligibility } from "@/lib/checkout-storage";
import type { DiscountItem, PaymentMethod } from "@/types/checkout";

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
  backHref?: string;
  onSelectDiscount: (discount: DiscountItem | null) => void;
  onSelectPaymentMethod: (method: PaymentMethod) => void;
  onSubmit: () => void;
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

/**
 * Right-column order review panel ("ĐƠN HÀNG CỦA BẠN") containing items,
 * shipping fee, discount picker, payment method selector, and submit CTA.
 */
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
  backHref = "/products",
  onSelectDiscount,
  onSelectPaymentMethod,
  onSubmit,
}: CheckoutOrderSummaryProps) {
  const submitLabel =
    paymentMethod === "MOMO"
      ? "Thanh toán qua MoMo"
      : paymentMethod === "VNPAY"
        ? "Thanh toán qua VNPay"
        : "Xác nhận đặt hàng (COD)";

  return (
    <aside
      aria-labelledby="checkout-order-heading"
      className="self-start rounded-xl border border-line bg-surface p-5 sm:p-6 shadow-sm lg:sticky lg:top-24 space-y-5"
    >
      <div className="flex items-center justify-between border-b border-line pb-3.5">
        <h2
          id="checkout-order-heading"
          className="text-base sm:text-lg font-bold tracking-wide text-ink uppercase"
        >
          Đơn hàng của bạn
        </h2>
        <Link
          href={isDirect ? backHref : "/cart"}
          className="text-xs font-medium text-tech hover:underline"
        >
          {isDirect ? "Đổi sản phẩm" : "Sửa giỏ hàng"}
        </Link>
      </div>

      {/* Product Items */}
      <ul
        aria-label="Danh sách sản phẩm đặt mua"
        className="divide-y divide-line max-h-[280px] overflow-y-auto pr-1"
      >
        {items.map((item) => {
          const itemPrice = item.price ?? 0;
          const itemSubtotal = item.subtotal ?? itemPrice * item.soluong;
          const variant = formatCartItemVariant(item);
          const imageSrc = item.image || "/images/placeholder-phone.webp";

          return (
            <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
                <Image
                  src={imageSrc}
                  alt={item.productName || "Sản phẩm"}
                  fill
                  sizes="56px"
                  className="object-contain p-1.5"
                />
                <span className="absolute -right-0.5 -top-0.5 min-w-[20px] h-5 px-1 rounded-bl-md bg-brand text-ink-inverse text-[11px] font-bold flex items-center justify-center">
                  {item.soluong}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  {item.productName || "Thiết bị công nghệ"}
                </p>
                <p className="truncate text-xs text-ink-2">{variant}</p>
              </div>

              <div className="text-right shrink-0">
                <p className="text-sm font-bold text-ink">
                  {formatVND(itemSubtotal)}
                </p>
                {item.soluong > 1 && (
                  <p className="text-[11px] text-ink-3">
                    {formatVND(itemPrice)}/cái
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {/* Price Breakdown Card */}
      <div className="rounded-lg border border-line bg-surface-subtle p-4 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-ink-2">Tạm tính</span>
          <span className="font-semibold text-ink">{formatVND(subtotal)}</span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-ink-2">Phí ship</span>
          <span
            className={cn(
              "font-semibold",
              shippingFee === 0 ? "text-checkout-success" : "text-ink"
            )}
          >
            {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
          </span>
        </div>

        {selectedDiscount && discountAmount > 0 && (
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-tech font-medium">
              <Icon icon={Tag} size={13} />
              <span>Mã {selectedDiscount.code}</span>
            </span>
            <span className="font-semibold text-checkout-success">
              -{formatVND(discountAmount)}
            </span>
          </div>
        )}

        <div className="border-t border-line pt-2.5 flex items-end justify-between gap-3">
          <div>
            <span className="text-sm font-bold text-ink block">
              Tổng tiền thanh toán
            </span>
            <span className="text-[11px] text-ink-3">
              Đã bao gồm thuế VAT (nếu có)
            </span>
          </div>
          <span className="text-xl font-bold text-tech tracking-tight">
            {formatVND(finalTotal)}
          </span>
        </div>
      </div>

      {/* Discount Picker */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
            <Icon icon={TicketPercent} size={16} className="text-tech" />
            <span>Chọn Mã Giảm Giá</span>
          </span>
          {selectedDiscount && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onSelectDiscount(null)}
              className="inline-flex items-center gap-1 text-xs font-medium text-checkout-error hover:underline cursor-pointer disabled:opacity-50"
            >
              <Icon icon={X} size={12} />
              <span>Bỏ chọn</span>
            </button>
          )}
        </div>

        {discountsLoading ? (
          <div className="space-y-2">
            <div className="h-14 animate-pulse rounded-lg bg-surface-subtle" />
            <div className="h-14 animate-pulse rounded-lg bg-surface-subtle" />
          </div>
        ) : discounts.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line bg-surface-subtle/50 px-3.5 py-2.5 text-xs text-ink-2">
            Hiện chưa có mã giảm giá khả dụng cho đơn hàng này.
          </p>
        ) : (
          <div className="space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
            {discounts.map((discount) => {
              const { eligible, reason } = evaluateDiscountEligibility(
                discount,
                subtotal
              );
              const isSelected = selectedDiscount?.id === discount.id;

              return (
                <button
                  key={discount.id}
                  type="button"
                  disabled={!eligible || isSubmitting}
                  aria-pressed={isSelected}
                  onClick={() =>
                    onSelectDiscount(isSelected ? null : discount)
                  }
                  className={cn(
                    "w-full text-left rounded-lg border px-3.5 py-2.5 transition-all duration-150 flex items-start justify-between gap-3",
                    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tech",
                    eligible ? "cursor-pointer" : "cursor-not-allowed opacity-60",
                    isSelected
                      ? "border-tech bg-tech-soft shadow-sm"
                      : "border-line bg-surface hover:bg-surface-subtle"
                  )}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "font-mono text-xs font-bold px-2 py-0.5 rounded",
                          isSelected
                            ? "bg-tech text-ink-inverse"
                            : "bg-surface-subtle text-ink"
                        )}
                      >
                        {discount.code}
                      </span>
                      <span className="text-xs font-semibold text-checkout-success">
                        Giảm {formatVND(discount.discountAmount)}
                      </span>
                    </div>

                    {discount.description && (
                      <p className="text-xs text-ink-2 line-clamp-1">
                        {discount.description}
                      </p>
                    )}

                    <p className="text-[11px] text-ink-3">
                      {eligible
                        ? `Đơn từ ${formatVND(discount.paymentLimit)} · HSD ${formatDate(
                            discount.expirationDate
                          )}`
                        : reason}
                    </p>
                  </div>

                  <span
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isSelected
                        ? "border-tech bg-tech text-ink-inverse"
                        : "border-line bg-surface"
                    )}
                    aria-hidden="true"
                  >
                    {isSelected && <Icon icon={Check} size={12} />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment Methods */}
      <div className="space-y-2.5 pt-1">
        <span className="text-sm font-bold text-ink block">
          Chọn hình thức thanh toán
        </span>

        <div role="radiogroup" aria-label="Hình thức thanh toán" className="space-y-2">
          {PAYMENT_OPTIONS.map((option) => {
            const isSelected = paymentMethod === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isSubmitting}
                onClick={() => onSelectPaymentMethod(option.id)}
                className={cn(
                  "w-full min-h-[56px] text-left rounded-lg border px-3.5 py-3 transition-all duration-150 flex items-center gap-3 cursor-pointer",
                  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tech",
                  "disabled:opacity-60 disabled:cursor-not-allowed",
                  isSelected
                    ? "border-tech bg-tech-soft shadow-sm"
                    : "border-line bg-surface hover:bg-surface-subtle"
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                    isSelected
                      ? "border-tech bg-tech text-ink-inverse"
                      : "border-line bg-surface-subtle text-ink-2"
                  )}
                >
                  <Icon icon={option.icon} size={18} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink">
                      {option.title}
                    </span>
                    {option.badge && (
                      <span className="rounded-full bg-tech/15 px-2 py-0.5 text-[10px] font-bold text-tech">
                        {option.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-2">{option.subtitle}</p>
                </div>

                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                    isSelected
                      ? "border-tech bg-tech text-ink-inverse"
                      : "border-line bg-surface"
                  )}
                  aria-hidden="true"
                >
                  {isSelected && <Icon icon={Check} size={12} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Checkout CTA */}
      <button
        type="button"
        disabled={isSubmitting || items.length === 0}
        aria-busy={isSubmitting}
        onClick={onSubmit}
        className={cn(
          "w-full min-h-[48px] rounded-lg px-5 py-3 text-base font-bold text-ink-inverse transition-all duration-150 flex items-center justify-center gap-2 shadow-sm cursor-pointer",
          "bg-tech hover:bg-tech-hover active:scale-[0.99]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech",
          "disabled:opacity-60 disabled:pointer-events-none"
        )}
      >
        {isSubmitting ? (
          <>
            <Loader2 size={18} className="animate-spin shrink-0" aria-hidden="true" />
            <span>Đang xử lý đơn hàng...</span>
          </>
        ) : (
          <>
            <Icon icon={Lock} size={16} />
            <span>{submitLabel}</span>
          </>
        )}
      </button>

      <div className="flex items-center justify-center gap-1.5 text-xs text-ink-3">
        <Icon icon={ShieldCheck} size={14} className="text-checkout-success" />
        <span>Mã hóa SSL · Cam kết hoàn tiền nếu giao dịch lỗi</span>
      </div>
    </aside>
  );
}
