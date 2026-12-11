"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, Receipt, ShoppingCart, X } from "lucide-react";
import { getAdminOrderDetailApi } from "@/api/admin-orders";
import {
  AdminOrderStatusBadge,
  AdminPaymentBadge,
} from "@/components/admin/orders/AdminOrderStatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatVND } from "@/lib/formatters";
import {
  formatOrderDateTime,
  formatVariantLabel,
  type CustomerOrderDetail,
} from "@/types/customer-order";
import type { RecentOrderResponse } from "@/types/admin-dashboard";

export interface DashboardRecentOrdersProps {
  data: RecentOrderResponse[];
  loading: boolean;
  error: string | null;
  limit: number;
  onLimitChange: (limit: number) => void;
  onRetry: () => void;
}

function QuickOrderDetailModal({
  orderId,
  onClose,
}: {
  orderId: number | null;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<CustomerOrderDetail | null>(null);
  const [settledOrderId, setSettledOrderId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loading = orderId !== null && settledOrderId !== orderId;

  useEffect(() => {
    if (orderId === null) return;
    let cancelled = false;
    const currentId = orderId;

    async function load() {
      const res = await getAdminOrderDetailApi(currentId);
      if (cancelled) return;
      if (res.ok) {
        setDetail(res.data);
        setError(null);
      } else {
        setDetail(null);
        setError(res.error);
      }
      setSettledOrderId(currentId);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (orderId === null) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-3 sm:p-6"
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết nhanh đơn hàng"
        className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <Icon icon={Receipt} size={18} className="text-ink-2" />
            <h3 className="text-base font-bold text-ink">
              Chi tiết đơn hàng #{detail?.codeCart || orderId}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết đơn hàng"
            className="rounded-lg p-1.5 text-ink-2 hover:bg-surface-subtle hover:text-ink cursor-pointer"
          >
            <Icon icon={X} size={18} />
          </button>
        </header>

        <div className="max-h-[calc(90vh-128px)] overflow-y-auto p-5">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : error ? (
            <ErrorState
              title="Không thể tải chi tiết đơn hàng"
              message={error}
              className="py-6"
            />
          ) : detail ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas p-4">
                <div>
                  <p className="text-xs text-ink-2">
                    Đặt lúc {formatOrderDateTime(detail.thoiGian)}
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink">
                    {detail.customer?.fullName ||
                      detail.shippingInfo?.recipientName ||
                      "Khách hàng"}
                  </p>
                  <p className="text-xs text-ink-2">
                    {detail.shippingInfo?.phone || detail.customer?.phone || "—"}
                    {detail.shippingInfo?.fullAddress
                      ? ` · ${detail.shippingInfo.fullAddress}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <AdminOrderStatusBadge
                    status={detail.status}
                    customLabel={detail.statusLabel}
                  />
                  <AdminPaymentBadge
                    payment={detail.payment}
                    statusPayment={detail.statusPayment}
                    compact
                  />
                </div>
              </div>

              <div className="rounded-xl border border-line">
                <div className="border-b border-line px-4 py-2.5 text-xs font-bold text-ink">
                  Sản phẩm ({detail.totalItems ?? detail.items.length})
                </div>
                <div className="divide-y divide-line">
                  {detail.items.map((item) => (
                    <div
                      key={item.itemId}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">
                          {item.productName || "Sản phẩm"}
                        </p>
                        <p className="mt-0.5 text-ink-2">
                          {formatVariantLabel(item) || "Mặc định"} · SL:{" "}
                          <strong className="text-ink">{item.quantity}</strong>
                        </p>
                      </div>
                      <span className="shrink-0 font-bold text-ink tabular-nums">
                        {formatVND(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-line bg-canvas p-4 text-xs">
                <div className="flex justify-between text-ink-2">
                  <span>Tạm tính</span>
                  <span className="tabular-nums">{formatVND(detail.subtotal)}</span>
                </div>
                <div className="flex justify-between text-ink-2">
                  <span>Phí vận chuyển</span>
                  <span className="tabular-nums">
                    {formatVND(detail.feeTransport)}
                  </span>
                </div>
                {detail.discountAmount > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Giảm giá</span>
                    <span className="tabular-nums">
                      -{formatVND(detail.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-line pt-2 text-sm font-bold text-ink">
                  <span>Tổng thanh toán</span>
                  <span className="tabular-nums">{formatVND(detail.tongTien)}</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-line bg-canvas px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-line bg-surface px-4 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer"
          >
            Đóng
          </button>
          <Link
            href={`/admin/orders?orderId=${orderId}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-4 text-xs font-semibold text-ink-inverse hover:bg-brand-hover"
          >
            <span>Xử lý tại trang Đơn hàng</span>
            <Icon icon={ArrowRight} size={13} />
          </Link>
        </footer>
      </section>
    </div>
  );
}

export function DashboardRecentOrders({
  data,
  loading,
  error,
  limit,
  onLimitChange,
  onRetry,
}: DashboardRecentOrdersProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  return (
    <section
      aria-label="Đơn hàng gần nhất"
      className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-sm"
    >
      <div>
        <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-ink">Đơn hàng gần nhất</h2>
            <p className="mt-0.5 text-xs text-ink-2">
              Các đơn đặt hàng mới nhất cần theo dõi
            </p>
          </div>

          <select
            aria-label="Số đơn hàng gần nhất hiển thị"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="h-8 self-start rounded-md border border-line bg-canvas px-2.5 text-xs font-semibold text-ink outline-none focus:border-brand sm:self-auto"
          >
            {[5, 10, 20].map((val) => (
              <option key={val} value={val}>
                {val} đơn mới nhất
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line p-3"
                >
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-44" />
                  </div>
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <ErrorState
              title="Không thể tải đơn hàng gần nhất"
              message={error}
              onRetry={onRetry}
              className="py-6"
            />
          ) : data.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="Chưa có đơn hàng nào"
              description="Danh sách đơn hàng gần đây sẽ xuất hiện khi có khách đặt mua."
              className="py-8"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                    <th className="py-2.5 pr-3">Mã đơn / Khách</th>
                    <th className="py-2.5 px-3">Trạng thái</th>
                    <th className="py-2.5 px-3">Thanh toán</th>
                    <th className="py-2.5 px-3 text-right">Tổng tiền</th>
                    <th className="py-2.5 pl-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.map((order) => (
                    <tr
                      key={order.id}
                      className="transition-colors hover:bg-canvas/70"
                    >
                      <td className="py-3 pr-3 align-top">
                        <p className="font-bold text-ink">
                          #{order.codeCart || order.id}
                        </p>
                        <p className="mt-0.5 text-ink-2">
                          {order.customerName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-3">
                          {formatOrderDateTime(order.createdAt)}
                        </p>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <AdminOrderStatusBadge
                          status={order.status}
                          customLabel={order.statusLabel}
                          size="sm"
                        />
                      </td>
                      <td className="py-3 px-3 align-top">
                        <AdminPaymentBadge
                          payment={order.paymentMethod}
                          statusPayment={order.paymentStatus}
                          compact
                        />
                      </td>
                      <td className="py-3 px-3 text-right align-top font-bold text-ink tabular-nums">
                        {formatVND(order.totalAmount)}
                      </td>
                      <td className="py-3 pl-3 text-right align-top">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(order.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-line bg-canvas px-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:bg-surface-subtle cursor-pointer"
                        >
                          <Icon icon={Eye} size={13} />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-3 text-right">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2 hover:text-ink hover:underline"
        >
          <span>Xem toàn bộ đơn hàng</span>
          <Icon icon={ArrowRight} size={13} />
        </Link>
      </div>

      <QuickOrderDetailModal
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
      />
    </section>
  );
}
