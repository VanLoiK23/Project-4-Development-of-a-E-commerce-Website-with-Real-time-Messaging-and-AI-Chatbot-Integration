"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  FileText,
  MapPin,
  MessageSquareWarning,
  Package,
  Phone,
  Receipt,
  Star,
  User,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCustomerOrderDetailApi } from "@/api/customer-orders";
import {
  formatOrderDateTime,
  formatVariantLabel,
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  type CustomerOrderDetail,
  type CustomerOrderItem,
} from "@/types/customer-order";
import { formatVND } from "@/lib/formatters";

export interface OrderDetailModalProps {
  isOpen: boolean;
  orderId: number | null;
  reviewedVariantKeys?: Set<string>;
  onClose: () => void;
  onReviewItem: (order: CustomerOrderDetail, item: CustomerOrderItem) => void;
}

export function OrderDetailModal({
  isOpen,
  orderId,
  reviewedVariantKeys,
  onClose,
  onReviewItem,
}: OrderDetailModalProps) {
  if (!isOpen || orderId === null) return null;

  return (
    <OrderDetailModalContent
      key={orderId}
      orderId={orderId}
      reviewedVariantKeys={reviewedVariantKeys}
      onClose={onClose}
      onReviewItem={onReviewItem}
    />
  );
}

interface OrderDetailModalContentProps {
  orderId: number;
  reviewedVariantKeys?: Set<string>;
  onClose: () => void;
  onReviewItem: (order: CustomerOrderDetail, item: CustomerOrderItem) => void;
}

function OrderDetailModalContent({
  orderId,
  reviewedVariantKeys,
  onClose,
  onReviewItem,
}: OrderDetailModalContentProps) {
  const [detail, setDetail] = useState<CustomerOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchDetail() {
      const res = await getCustomerOrderDetailApi(orderId);
      if (cancelled) return;
      if (res.ok) {
        setDetail(res.data);
        setError(null);
      } else {
        setError(res.error);
        setDetail(null);
      }
      setIsLoading(false);
    }

    void fetchDetail();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [orderId, retryTick, onClose]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setRetryTick((t) => t + 1);
  };

  const statusMeta = detail
    ? getOrderStatusMeta(detail.status, detail.statusLabel)
    : null;
  const paymentMeta = detail
    ? getPaymentStatusMeta(detail.statusPayment)
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-detail-modal-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center p-0 sm:p-4 bg-ink/45 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full sm:max-w-3xl max-h-[94vh] sm:max-h-[88vh] flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-line bg-surface shadow-2xl animate-in slide-in-from-bottom-4 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="order-detail-modal-title"
                className="text-base font-bold text-ink sm:text-lg"
              >
                Chi tiết đơn hàng
              </h2>
              {detail && (
                <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                  {detail.codeCart}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-ink-2">
              Thông tin trạng thái, giao nhận, sản phẩm và thanh toán
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết đơn hàng"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink cursor-pointer"
          >
            <Icon icon={X} size={17} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-canvas/50 p-4 sm:p-6 space-y-4">
          {isLoading ? (
            <div className="space-y-4" aria-busy="true">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-28 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-line bg-surface p-6 space-y-4">
              <Alert variant="danger" title="Không thể tải chi tiết đơn hàng">
                {error}
              </Alert>
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleRetry}
                >
                  Thử lại
                </Button>
              </div>
            </div>
          ) : detail ? (
            <>
              {/* Phần 1: Trạng thái & thông tin đơn */}
              <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <div className="flex items-center gap-2">
                    <Icon icon={FileText} size={17} className="text-ink-2" />
                    <h3 className="text-sm font-semibold text-ink">
                      1. Trạng thái &amp; thông tin đơn hàng
                    </h3>
                  </div>
                  {statusMeta && (
                    <Badge variant={statusMeta.badgeVariant}>
                      {statusMeta.label}
                    </Badge>
                  )}
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-ink-3">Mã đơn hàng</p>
                    <p className="mt-0.5 font-mono font-semibold text-ink">
                      {detail.codeCart}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-3">Phương thức &amp; thanh toán</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-medium text-ink">
                        <Icon icon={CreditCard} size={14} className="text-ink-2" />
                        {getPaymentMethodLabel(detail.payment)}
                      </span>
                      {paymentMeta && (
                        <Badge variant={paymentMeta.badgeVariant} size="sm">
                          {paymentMeta.label}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-ink-3">Thời gian đặt hàng</p>
                    <p className="mt-0.5 font-medium text-ink">
                      {formatOrderDateTime(detail.thoiGian)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-3">Cập nhật gần nhất</p>
                    <p className="mt-0.5 font-medium text-ink">
                      {formatOrderDateTime(detail.updatedAt)}
                    </p>
                  </div>
                </div>

                {detail.note &&
                  detail.note.trim() &&
                  detail.note.trim().toLowerCase() !== "active" && (
                    <div className="rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-ink">
                        Ghi chú đơn hàng:{" "}
                      </span>
                      <span className="text-ink-2">{detail.note}</span>
                    </div>
                  )}

                {detail.feeback && detail.feeback.trim() && (
                  <div className="rounded-lg border border-danger/30 bg-danger-soft/60 px-3.5 py-3">
                    <div className="flex items-start gap-2.5">
                      <Icon
                        icon={MessageSquareWarning}
                        size={17}
                        className="mt-0.5 shrink-0 text-danger"
                      />
                      <div className="text-xs leading-5">
                        <p className="font-semibold text-danger">
                          Lý do hủy / Phản hồi đơn hàng
                        </p>
                        <p className="mt-0.5 text-ink">{detail.feeback}</p>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Phần 2: Người nhận & giao hàng */}
              <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center gap-2 border-b border-line pb-3">
                  <Icon icon={MapPin} size={17} className="text-ink-2" />
                  <h3 className="text-sm font-semibold text-ink">
                    2. Người nhận &amp; thông tin giao hàng
                  </h3>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div className="space-y-1.5 rounded-lg border border-line bg-canvas/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">
                      Thông tin nhận hàng
                    </p>
                    <p className="font-semibold text-ink">
                      {detail.shippingInfo?.recipientName ||
                        "Chưa có tên người nhận"}
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-ink-2">
                      <Icon icon={Phone} size={13} className="text-ink-3" />
                      {detail.shippingInfo?.phone || "Chưa có số điện thoại"}
                    </p>
                    <p className="text-xs leading-5 text-ink-2">
                      {detail.shippingInfo?.fullAddress ||
                        "Chưa có địa chỉ giao hàng"}
                    </p>
                  </div>

                  <div className="space-y-1.5 rounded-lg border border-line bg-canvas/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">
                      Tài khoản đặt hàng
                    </p>
                    <p className="flex items-center gap-1.5 font-semibold text-ink">
                      <Icon icon={User} size={14} className="text-ink-2" />
                      {detail.customer?.fullName || "Khách hàng"}
                    </p>
                    <p className="text-xs text-ink-2 break-all">
                      {detail.customer?.email || "—"}
                    </p>
                    {detail.customer?.phone && (
                      <p className="text-xs text-ink-2">
                        SĐT: {detail.customer.phone}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Phần 3: Danh sách sản phẩm */}
              <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
                  <div className="flex items-center gap-2">
                    <Icon icon={Package} size={17} className="text-ink-2" />
                    <h3 className="text-sm font-semibold text-ink">
                      3. Danh sách sản phẩm (
                      {detail.totalItems ?? detail.items.length} sản phẩm)
                    </h3>
                  </div>
                </div>

                {detail.items.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-2">
                    Không có thông tin sản phẩm trong đơn hàng này.
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {detail.items.map((item, idx) => {
                      const variantText = formatVariantLabel(item);
                      const isDelivered = detail.status === 4;
                      const canReview = isDelivered && item.variantId !== null;
                      const hasReviewed =
                        item.variantId !== null &&
                        reviewedVariantKeys?.has(
                          `${detail.id}-${item.variantId}`
                        );

                      return (
                        <li
                          key={`${item.variantId ?? "item"}-${idx}`}
                          className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
                              <img
                                src={
                                  item.thumbnail ||
                                  "/images/placeholder-phone.webp"
                                }
                                alt={item.productName || "Sản phẩm"}
                                className="h-full w-full object-contain p-1"
                              />
                            </div>
                            <div className="min-w-0 space-y-1">
                              {item.slug ? (
                                <Link
                                  href={`/products/${item.slug}`}
                                  className="block truncate text-sm font-semibold text-ink hover:underline"
                                >
                                  {item.productName || "Sản phẩm"}
                                </Link>
                              ) : (
                                <p className="truncate text-sm font-semibold text-ink">
                                  {item.productName || "Sản phẩm"}
                                </p>
                              )}
                              {variantText && (
                                <p className="text-xs text-ink-2">
                                  Phân loại: {variantText}
                                </p>
                              )}
                              <p className="text-xs text-ink-2">
                                Đơn giá:{" "}
                                <span className="font-medium text-ink">
                                  {formatVND(Number(item.unitPrice ?? 0))}
                                </span>{" "}
                                × {item.quantity}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center shrink-0">
                            <p className="text-sm font-bold text-ink">
                              {formatVND(Number(item.lineTotal ?? 0))}
                            </p>
                            {canReview && (
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => onReviewItem(detail, item)}
                                className="text-xs"
                              >
                                <Icon
                                  icon={Star}
                                  size={14}
                                  className="text-amber-500"
                                />
                                {hasReviewed
                                  ? "Sửa đánh giá"
                                  : "Đánh giá sản phẩm"}
                              </Button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Phần 4: Tổng kết thanh toán */}
              <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 border-b border-line pb-3">
                  <Icon icon={Receipt} size={17} className="text-ink-2" />
                  <h3 className="text-sm font-semibold text-ink">
                    4. Tổng kết thanh toán
                  </h3>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-ink-2">
                    <span>Tạm tính</span>
                    <span className="font-medium text-ink">
                      {formatVND(Number(detail.subtotal ?? 0))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-ink-2">
                    <span>Phí vận chuyển</span>
                    <span className="font-medium text-ink">
                      {Number(detail.feeTransport ?? 0) > 0
                        ? formatVND(Number(detail.feeTransport))
                        : "Miễn phí"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-ink-2">
                    <span>
                      Giảm giá
                      {detail.discountCode
                        ? ` (Mã #${detail.discountCode})`
                        : ""}
                    </span>
                    <span className="font-medium text-success">
                      -{formatVND(Number(detail.discountAmount ?? 0))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-line pt-3 text-base font-bold text-ink">
                    <span>Tổng thanh toán</span>
                    <span className="text-lg">
                      {formatVND(Number(detail.tongTien ?? 0))}
                    </span>
                  </div>
                </div>
              </section>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-line bg-surface px-5 py-3.5 shrink-0">
          <Button type="button" variant="primary" size="md" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
