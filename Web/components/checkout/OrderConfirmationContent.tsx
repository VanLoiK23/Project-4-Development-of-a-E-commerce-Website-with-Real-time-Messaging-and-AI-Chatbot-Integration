"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Home,
  MapPin,
  PackageCheck,
  ReceiptText,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatVND } from "@/lib/formatters";
import { formatPaymentMethodLabel } from "@/lib/checkout-storage";
import { Icon } from "@/components/ui/Icon";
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
  isChecking?: boolean;
}

/**
 * Shared Order Confirmation presentation view rendered both on
 * /order-confirmation (COD) and as the full detail view behind /payment/result.
 */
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
  isChecking = false,
}: OrderConfirmationContentProps) {
  const displayOrderId = orderStatus?.id ?? snapshot?.orderId ?? fallbackOrderId;
  const displayCodeCart =
    orderStatus?.codeCart || snapshot?.codeCart || fallbackCodeCart || "";
  const displayOrderRef = displayCodeCart || (displayOrderId ? `#${displayOrderId}` : "Đang cập nhật");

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
      icon: CheckCircle2,
      bannerClass: "border-checkout-success/35 bg-checkout-success-soft",
      iconBg: "bg-checkout-success text-ink-inverse",
      badgeClass: "bg-checkout-success/15 text-checkout-success",
      badgeLabel: "Đặt hàng & thanh toán thành công",
    },
    FAILED: {
      icon: XCircle,
      bannerClass: "border-checkout-error/35 bg-checkout-error-soft",
      iconBg: "bg-checkout-error text-ink-inverse",
      badgeClass: "bg-checkout-error/15 text-checkout-error",
      badgeLabel: "Thanh toán thất bại / Đã hủy",
    },
    PENDING: {
      icon: Clock,
      bannerClass: "border-warn/35 bg-warn-soft",
      iconBg: "bg-warn text-ink-inverse",
      badgeClass: "bg-warn/15 text-warn",
      badgeLabel: "Đang chờ xác nhận thanh toán",
    },
  }[status];

  const StatusIcon = statusConfig.icon;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Status Banner */}
      <section
        aria-labelledby="order-confirmation-heading"
        className={cn(
          "rounded-2xl border p-6 sm:p-8 shadow-sm",
          statusConfig.bannerClass
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div
            className={cn(
              "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-sm",
              statusConfig.iconBg
            )}
          >
            <Icon icon={StatusIcon} size={30} />
          </div>

          <div className="flex-1 space-y-1.5">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
                statusConfig.badgeClass
              )}
            >
              {statusConfig.badgeLabel}
            </span>

            <h1
              id="order-confirmation-heading"
              className="text-xl sm:text-2xl font-bold text-ink"
            >
              {title}
            </h1>

            <p className="text-sm text-ink-2 leading-relaxed">{description}</p>

            {status === "FAILED" && failureReason && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-checkout-error/30 bg-surface px-3 py-2 text-xs font-medium text-checkout-error">
                <Icon icon={AlertTriangle} size={14} className="shrink-0" />
                <span>Lý do: {failureReason}</span>
              </p>
            )}
          </div>

          {onOpenPopup && (
            <button
              type="button"
              onClick={onOpenPopup}
              className="self-start rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
            >
              Xem tóm tắt
            </button>
          )}
        </div>
      </section>

      {/* Order Meta + Shipping Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Order Information Card */}
        <section
          aria-label="Thông tin đơn hàng"
          className="rounded-xl border border-line bg-surface p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tech-soft text-tech">
              <Icon icon={ReceiptText} size={17} />
            </span>
            <h2 className="text-base font-bold text-ink">Thông tin đơn hàng</h2>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-2">Mã đơn hàng</dt>
              <dd className="font-mono font-bold text-ink">{displayOrderRef}</dd>
            </div>
            {displayOrderId && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-2">Số phiếu xuất</dt>
                <dd className="font-mono font-semibold text-ink">#{displayOrderId}</dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-2">Ngày đặt</dt>
              <dd className="font-medium text-ink">{formatDate(displayCreatedAt)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-2">Hình thức thanh toán</dt>
              <dd className="font-semibold text-tech text-right">{displayMethod}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-3">
              <dt className="font-bold text-ink">Tổng tiền thanh toán</dt>
              <dd className="text-lg font-bold text-ink">
                {displayTotal > 0 ? formatVND(displayTotal) : "Đang cập nhật"}
              </dd>
            </div>
          </dl>
        </section>

        {/* Shipping Recipient Card */}
        <section
          aria-label="Thông tin giao hàng"
          className="rounded-xl border border-line bg-surface p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tech-soft text-tech">
              <Icon icon={MapPin} size={17} />
            </span>
            <h2 className="text-base font-bold text-ink">Thông tin nhận hàng</h2>
          </div>

          {snapshot?.shippingInfo ? (
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-2 shrink-0">Người nhận</dt>
                <dd className="font-semibold text-ink text-right">
                  {snapshot.shippingInfo.hoVaTen}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-2 shrink-0">Số điện thoại</dt>
                <dd className="font-medium text-ink text-right">
                  {snapshot.shippingInfo.soDienThoai}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-2 shrink-0">Email</dt>
                <dd className="font-medium text-ink text-right break-all">
                  {snapshot.shippingInfo.email}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-2 shrink-0">Địa chỉ</dt>
                <dd className="font-medium text-ink text-right">
                  {[
                    snapshot.shippingInfo.streetName,
                    snapshot.shippingInfo.district,
                    snapshot.shippingInfo.city,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </dd>
              </div>
              {snapshot.shippingInfo.note && (
                <div className="flex justify-between gap-3 border-t border-line pt-2.5">
                  <dt className="text-ink-2 shrink-0">Ghi chú</dt>
                  <dd className="text-ink-2 italic text-right">
                    {snapshot.shippingInfo.note}
                  </dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="text-sm text-ink-2 leading-relaxed">
              Thông tin địa chỉ giao hàng của bạn đã được lưu cùng mã đơn{" "}
              <span className="font-mono font-semibold text-ink">
                {displayOrderRef}
              </span>
              . Bạn có thể xem chi tiết đầy đủ trong mục Đơn hàng của tài khoản.
            </p>
          )}
        </section>
      </div>

      {/* Product Breakdown (from snapshot when available) */}
      {snapshot && snapshot.items.length > 0 && (
        <section
          aria-label="Chi tiết sản phẩm đã đặt"
          className="rounded-xl border border-line bg-surface p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tech-soft text-tech">
              <Icon icon={PackageCheck} size={17} />
            </span>
            <h2 className="text-base font-bold text-ink">
              Sản phẩm trong đơn ({snapshot.items.length})
            </h2>
          </div>

          <ul className="divide-y divide-line">
            {snapshot.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
                  <Image
                    src={item.image || "/images/placeholder-phone.webp"}
                    alt={item.productName}
                    fill
                    sizes="56px"
                    className="object-contain p-1.5"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {item.productName}
                  </p>
                  <p className="text-xs text-ink-2">
                    {item.variantLabel} · SL: {item.quantity}
                  </p>
                </div>
                <p className="text-sm font-bold text-ink shrink-0">
                  {formatVND(item.subtotal)}
                </p>
              </li>
            ))}
          </ul>

          <div className="rounded-lg border border-line bg-surface-subtle p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-2">Tạm tính</span>
              <span className="font-semibold text-ink">
                {formatVND(snapshot.subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-2">Phí ship</span>
              <span
                className={cn(
                  "font-semibold",
                  displayShippingFee === 0 ? "text-checkout-success" : "text-ink"
                )}
              >
                {displayShippingFee === 0
                  ? "Miễn phí"
                  : formatVND(displayShippingFee)}
              </span>
            </div>
            {snapshot.discountAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-tech font-medium">
                  Mã giảm giá ({snapshot.discountCode})
                </span>
                <span className="font-semibold text-checkout-success">
                  -{formatVND(snapshot.discountAmount)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-ink">
              <span>Tổng thanh toán</span>
              <span className="text-tech">{formatVND(displayTotal)}</span>
            </div>
          </div>
        </section>
      )}

      {/* Navigation Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
        {status === "PENDING" && onRetryCheck && (
          <button
            type="button"
            disabled={isChecking}
            onClick={onRetryCheck}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-tech px-5 py-2.5 text-sm font-bold text-ink-inverse hover:bg-tech-hover transition-colors cursor-pointer disabled:opacity-60"
          >
            <span>{isChecking ? "Đang kiểm tra..." : "Kiểm tra lại trạng thái"}</span>
          </button>
        )}

        {status === "FAILED" && (
          <Link
            href="/checkout"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-tech px-5 py-2.5 text-sm font-bold text-ink-inverse hover:bg-tech-hover transition-colors"
          >
            <Icon icon={ArrowLeft} size={16} />
            <span>Quay lại trang thanh toán</span>
          </Link>
        )}

        <Link
          href="/"
          className={cn(
            "inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition-colors",
            status === "COMPLETED"
              ? "bg-tech text-ink-inverse hover:bg-tech-hover"
              : "border border-line bg-surface text-ink hover:bg-surface-subtle"
          )}
        >
          <Icon icon={Home} size={16} />
          <span>Về trang chủ</span>
        </Link>

        <Link
          href="/account/orders"
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle transition-colors"
        >
          <Icon icon={ReceiptText} size={16} />
          <span>Xem đơn hàng</span>
        </Link>

        <Link
          href="/products"
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-subtle hover:text-ink transition-colors"
        >
          <Icon icon={ShoppingBag} size={16} />
          <span>Tiếp tục mua sắm</span>
        </Link>
      </div>
    </div>
  );
}
