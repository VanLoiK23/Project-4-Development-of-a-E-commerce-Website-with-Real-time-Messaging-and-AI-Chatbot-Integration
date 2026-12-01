"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  Home,
  Loader2,
  RefreshCw,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatVND } from "@/lib/formatters";
import { formatPaymentMethodLabel } from "@/lib/checkout-storage";
import { Icon } from "@/components/ui/Icon";
import type { PaymentGatewayStatus } from "@/types/checkout";

export interface PaymentResultModalProps {
  isOpen: boolean;
  isChecking: boolean;
  status: PaymentGatewayStatus;
  title: string;
  description: string;
  failureReason?: string;
  orderCode: string;
  paymentMethod?: string | null;
  totalAmount?: number | null;
  onCloseToDetails: () => void;
  onRetryStatus: () => void;
}

/**
 * Prominent modal popup shown on page load of /payment/result over the
 * canvas backdrop, reflecting the real order status from backend.
 */
export function PaymentResultModal({
  isOpen,
  isChecking,
  status,
  title,
  description,
  failureReason,
  orderCode,
  paymentMethod,
  totalAmount,
  onCloseToDetails,
  onRetryStatus,
}: PaymentResultModalProps) {
  if (!isOpen) return null;

  const isCompleted = status === "COMPLETED";
  const isFailed = status === "FAILED";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-result-modal-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-canvas/85 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-xl">
        {/* Close button */}
        {!isChecking && (
          <button
            type="button"
            onClick={onCloseToDetails}
            aria-label="Đóng thông báo"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-ink-3 hover:bg-surface-subtle hover:text-ink transition-colors cursor-pointer"
          >
            <Icon icon={X} size={18} />
          </button>
        )}

        {isChecking ? (
          <div className="py-4 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-tech-soft text-tech">
              <Loader2 size={32} className="animate-spin" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2
                id="payment-result-modal-title"
                className="text-xl font-bold text-ink"
              >
                Đang kiểm tra kết quả thanh toán...
              </h2>
              <p className="text-sm text-ink-2 leading-relaxed">
                Hệ thống Phone Store đang đối soát trạng thái giao dịch{" "}
                {orderCode && (
                  <span className="font-mono font-semibold text-ink">
                    {orderCode}
                  </span>
                )}{" "}
                với cổng thanh toán. Vui lòng đợi trong giây lát.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Icon & Heading */}
            <div className="text-center space-y-3">
              <div
                className={cn(
                  "mx-auto flex h-16 w-16 items-center justify-center rounded-full",
                  isCompleted
                    ? "bg-checkout-success-soft text-checkout-success"
                    : isFailed
                      ? "bg-checkout-error-soft text-checkout-error"
                      : "bg-warn-soft text-warn"
                )}
              >
                <Icon
                  icon={
                    isCompleted
                      ? CheckCircle2
                      : isFailed
                        ? XCircle
                        : Clock
                  }
                  size={34}
                />
              </div>

              <div className="space-y-1.5">
                <h2
                  id="payment-result-modal-title"
                  className={cn(
                    "text-xl sm:text-2xl font-bold",
                    isCompleted
                      ? "text-checkout-success"
                      : isFailed
                        ? "text-checkout-error"
                        : "text-ink"
                  )}
                >
                  {title}
                </h2>
                <p className="text-sm text-ink-2 leading-relaxed">
                  {description}
                </p>
              </div>
            </div>

            {/* Failure reason box */}
            {isFailed && failureReason && (
              <div
                role="alert"
                className="rounded-xl border border-checkout-error/30 bg-checkout-error-soft px-4 py-3 text-xs sm:text-sm font-medium text-checkout-error"
              >
                {failureReason}
              </div>
            )}

            {/* Order Summary Strip */}
            <div className="rounded-xl border border-line bg-surface-subtle p-4 space-y-2 text-sm">
              {orderCode && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink-2">Mã đơn hàng</span>
                  <span className="font-mono font-bold text-ink">{orderCode}</span>
                </div>
              )}
              {paymentMethod && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink-2">Phương thức</span>
                  <span className="font-semibold text-tech">
                    {formatPaymentMethodLabel(paymentMethod)}
                  </span>
                </div>
              )}
              {typeof totalAmount === "number" && totalAmount > 0 && (
                <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
                  <span className="font-semibold text-ink">Tổng thanh toán</span>
                  <span className="text-base font-bold text-ink">
                    {formatVND(totalAmount)}
                  </span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            {isCompleted ? (
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={onCloseToDetails}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-checkout-success px-4 py-2.5 text-sm font-bold text-ink-inverse hover:brightness-95 transition-all cursor-pointer"
                >
                  <Icon icon={FileText} size={16} />
                  <span>Xem chi tiết xác nhận đơn hàng</span>
                </button>

                <Link
                  href="/"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle transition-colors"
                >
                  <Icon icon={Home} size={16} />
                  <span>Về trang chủ</span>
                </Link>
              </div>
            ) : isFailed ? (
              <div className="flex flex-col gap-2.5">
                <Link
                  href="/checkout"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-tech px-4 py-2.5 text-sm font-bold text-ink-inverse hover:bg-tech-hover transition-colors"
                >
                  <Icon icon={ArrowLeft} size={16} />
                  <span>Quay lại trang thanh toán</span>
                </Link>

                <Link
                  href="/"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle transition-colors"
                >
                  <Icon icon={Home} size={16} />
                  <span>Về trang chủ</span>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={onRetryStatus}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-tech px-4 py-2.5 text-sm font-bold text-ink-inverse hover:bg-tech-hover transition-colors cursor-pointer"
                >
                  <Icon icon={RefreshCw} size={16} />
                  <span>Kiểm tra lại trạng thái</span>
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/checkout"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs sm:text-sm font-semibold text-ink hover:bg-surface-subtle transition-colors"
                  >
                    <Icon icon={ArrowLeft} size={15} />
                    <span>Trang thanh toán</span>
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs sm:text-sm font-semibold text-ink hover:bg-surface-subtle transition-colors"
                  >
                    <Icon icon={Home} size={15} />
                    <span>Về trang chủ</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
