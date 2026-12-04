"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Ban,
  Check,
  CreditCard,
  FileDown,
  FileText,
  Mail,
  MapPin,
  MessageSquareWarning,
  Package,
  Phone,
  Receipt,
  User,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { getAdminOrderDetailApi } from "@/api/admin-orders";
import { AdminOrderStatusBadge } from "@/components/admin/orders/AdminOrderStatusBadge";
import { formatVND } from "@/lib/formatters";
import {
  formatOrderDateTime,
  formatVariantLabel,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
} from "@/types/customer-order";
import {
  canArchiveOrder,
  canStaffCancelOrder,
  getAdminOrderStatusVisual,
  getNextOrderStatus,
  getOrderPaymentReadinessError,
  type AdminOrderViewMode,
  type OrderDetailResponse,
  type PhieuXuatResponse,
} from "@/types/admin-order";

function toOrderSummary(detail: OrderDetailResponse): PhieuXuatResponse {
  const numericDiscount = detail.discountCode
    ? Number(detail.discountCode)
    : null;
  return {
    id: detail.id,
    thoiGian: detail.thoiGian,
    tongTien: Number(detail.tongTien ?? 0),
    makh: detail.customer?.id ?? null,
    codeCart: detail.codeCart,
    status: detail.status,
    payment: detail.payment,
    cartShipping: detail.shippingInfo?.shippingId ?? null,
    discountCode: Number.isNaN(numericDiscount) ? null : numericDiscount,
    save: detail.note ?? null,
    feeTransport: detail.feeTransport ?? 0,
    feeback: detail.feeback ?? null,
    updatedAt: detail.updatedAt,
    statusPayment: detail.statusPayment,
  };
}

export interface AdminOrderDetailModalProps {
  isOpen: boolean;
  orderId: number | null;
  viewMode: AdminOrderViewMode;
  reloadSignal: number;
  actionLoadingId: number | null;
  exportingOrderId: number | null;
  onClose: () => void;
  onAdvanceStatus: (order: PhieuXuatResponse, nextStatus: number) => void;
  onRequestCancel: (order: PhieuXuatResponse) => void;
  onRequestApproveCancel: (order: PhieuXuatResponse) => void;
  onRequestRejectCancel: (order: PhieuXuatResponse) => void;
  onRequestArchive: (order: PhieuXuatResponse) => void;
  onRequestRestore: (order: PhieuXuatResponse) => void;
  onExportWord: (order: PhieuXuatResponse) => void;
}

export function AdminOrderDetailModal({
  isOpen,
  orderId,
  viewMode,
  reloadSignal,
  actionLoadingId,
  exportingOrderId,
  onClose,
  onAdvanceStatus,
  onRequestCancel,
  onRequestApproveCancel,
  onRequestRejectCancel,
  onRequestArchive,
  onRequestRestore,
  onExportWord,
}: AdminOrderDetailModalProps) {
  if (!isOpen || orderId === null) return null;

  return (
    <AdminOrderDetailModalContent
      key={orderId}
      orderId={orderId}
      viewMode={viewMode}
      reloadSignal={reloadSignal}
      actionLoadingId={actionLoadingId}
      exportingOrderId={exportingOrderId}
      onClose={onClose}
      onAdvanceStatus={onAdvanceStatus}
      onRequestCancel={onRequestCancel}
      onRequestApproveCancel={onRequestApproveCancel}
      onRequestRejectCancel={onRequestRejectCancel}
      onRequestArchive={onRequestArchive}
      onRequestRestore={onRequestRestore}
      onExportWord={onExportWord}
    />
  );
}

function AdminOrderDetailModalContent({
  orderId,
  viewMode,
  reloadSignal,
  actionLoadingId,
  exportingOrderId,
  onClose,
  onAdvanceStatus,
  onRequestCancel,
  onRequestApproveCancel,
  onRequestRejectCancel,
  onRequestArchive,
  onRequestRestore,
  onExportWord,
}: Omit<AdminOrderDetailModalProps, "isOpen"> & { orderId: number }) {
  const [detail, setDetail] = useState<OrderDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [manualRetryTick, setManualRetryTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchDetail() {
      const res = await getAdminOrderDetailApi(orderId);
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
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [orderId, reloadSignal, manualRetryTick, onClose]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setManualRetryTick((t) => t + 1);
  };

  const summary = detail ? toOrderSummary(detail) : null;
  const isArchivedRecord =
    detail?.note?.trim().toLowerCase() === "disable" ||
    viewMode === "archived";
  const isBusy = detail ? actionLoadingId === detail.id : false;
  const isExporting = detail ? exportingOrderId === detail.id : false;

  const nextStatus = detail ? getNextOrderStatus(detail.status) : null;
  const nextVisual =
    nextStatus !== null ? getAdminOrderStatusVisual(nextStatus) : null;
  const paymentIssue = summary ? getOrderPaymentReadinessError(summary) : null;
  const paymentMeta = detail
    ? getPaymentStatusMeta(detail.statusPayment)
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-order-detail-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-ink/45 p-0 backdrop-blur-xs sm:p-4 animate-in fade-in duration-150"
    >
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[95vh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-2xl sm:max-h-[90vh] sm:max-w-4xl sm:rounded-2xl animate-in slide-in-from-bottom-4 duration-150">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-surface px-5 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="admin-order-detail-title"
                className="text-base font-bold text-ink sm:text-lg"
              >
                Chi tiết đơn hàng
              </h2>
              {detail && (
                <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                  {detail.codeCart} • #{detail.id}
                </span>
              )}
              {detail && (
                <AdminOrderStatusBadge
                  status={detail.status}
                  customLabel={detail.statusLabel}
                  size="sm"
                />
              )}
              {detail && isArchivedRecord && (
                <Badge variant="default" size="sm">
                  <Icon icon={Archive} size={12} />
                  <span>Đã lưu trữ</span>
                </Badge>
              )}
            </div>
            <p className="text-xs text-ink-2">
              Thông tin khách hàng, địa chỉ giao nhận, chi tiết sản phẩm và thao tác xử lý đơn hàng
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
        <div className="flex-1 space-y-4 overflow-y-auto bg-canvas/55 p-4 sm:p-6">
          {isLoading ? (
            <div className="space-y-4" aria-busy="true">
              <Skeleton className="h-32 w-full rounded-xl" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-32 w-full rounded-xl" />
                <Skeleton className="h-32 w-full rounded-xl" />
              </div>
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : error ? (
            <div className="space-y-4 rounded-xl border border-line bg-surface p-6">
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
              {/* Section 1: Order Info & Payment */}
              <section className="space-y-3.5 rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <div className="flex items-center gap-2">
                    <Icon icon={FileText} size={17} className="text-ink-2" />
                    <h3 className="text-sm font-semibold text-ink">
                      1. Thông tin đơn hàng &amp; thanh toán
                    </h3>
                  </div>
                  {paymentMeta && (
                    <Badge variant={paymentMeta.badgeVariant} size="sm">
                      {paymentMeta.label}
                    </Badge>
                  )}
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-xs text-ink-3">Mã phiếu xuất / Đơn</p>
                    <p className="mt-0.5 font-mono font-semibold text-ink">
                      {detail.codeCart}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-3">Phương thức TT</p>
                    <p className="mt-0.5 flex items-center gap-1.5 font-medium text-ink">
                      <Icon
                        icon={CreditCard}
                        size={14}
                        className="shrink-0 text-ink-2"
                      />
                      <span>{getPaymentMethodLabel(detail.payment)}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-3">Ngày tạo đơn</p>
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
                  !["active", "disable"].includes(
                    detail.note.trim().toLowerCase()
                  ) && (
                    <div className="rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-ink">Ghi chú: </span>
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

                {paymentIssue && !isArchivedRecord && (
                  <Alert variant="warn" title="Chưa thể duyệt đơn sang chuẩn bị hàng">
                    {paymentIssue}
                  </Alert>
                )}
              </section>

              {/* Section 2: Customer & Shipping Info */}
              <section className="space-y-3.5 rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex items-center gap-2 border-b border-line pb-3">
                  <Icon icon={MapPin} size={17} className="text-ink-2" />
                  <h3 className="text-sm font-semibold text-ink">
                    2. Khách hàng &amp; thông tin người nhận
                  </h3>
                </div>

                <div className="grid gap-4 text-sm sm:grid-cols-2">
                  <div className="space-y-1.5 rounded-lg border border-line bg-canvas/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">
                      Thông tin người nhận hàng
                    </p>
                    <p className="font-semibold text-ink">
                      {detail.shippingInfo?.recipientName ||
                        "Chưa có tên người nhận"}
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-ink-2">
                      <Icon icon={Phone} size={13} className="text-ink-3" />
                      <span>
                        {detail.shippingInfo?.phone || "Chưa có số điện thoại"}
                      </span>
                    </p>
                    <p className="text-xs leading-5 text-ink-2">
                      {detail.shippingInfo?.fullAddress ||
                        [
                          detail.shippingInfo?.addressDetail,
                          detail.shippingInfo?.district,
                          detail.shippingInfo?.province,
                        ]
                          .filter(Boolean)
                          .join(", ") ||
                        "Chưa có địa chỉ giao hàng"}
                    </p>
                  </div>

                  <div className="space-y-1.5 rounded-lg border border-line bg-canvas/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">
                      Tài khoản khách hàng
                    </p>
                    <p className="flex items-center gap-1.5 font-semibold text-ink">
                      <Icon icon={User} size={14} className="text-ink-2" />
                      <span>
                        {detail.customer?.fullName || "Khách hàng"}
                        {detail.customer?.id !== undefined &&
                          detail.customer?.id !== null && (
                            <span className="ml-1.5 font-mono text-xs font-normal text-ink-2">
                              (#{detail.customer.id})
                            </span>
                          )}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5 break-all text-xs text-ink-2">
                      <Icon icon={Mail} size={13} className="text-ink-3" />
                      <span>{detail.customer?.email || "—"}</span>
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-ink-2">
                      <Icon icon={Phone} size={13} className="text-ink-3" />
                      <span>{detail.customer?.phone || "—"}</span>
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 3: Order Items */}
              <section className="space-y-3.5 rounded-xl border border-line bg-surface p-4 sm:p-5">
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
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                          <th className="py-2 pr-3">Sản phẩm &amp; Phiên bản</th>
                          <th className="px-3 py-2 text-center">SL</th>
                          <th className="px-3 py-2 text-right">Đơn giá</th>
                          <th className="py-2 pl-3 text-right">Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {detail.items.map((item, idx) => {
                          const variantText = formatVariantLabel(item);
                          return (
                            <tr key={`${item.variantId ?? "item"}-${idx}`}>
                              <td className="py-3 pr-3">
                                <div className="flex items-center gap-3">
                                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
                                    <Image
                                      src={
                                        item.thumbnail ||
                                        "/images/ecommerce-phone.webp"
                                      }
                                      alt={item.productName || "Sản phẩm"}
                                      width={48}
                                      height={48}
                                      unoptimized
                                      className="h-full w-full object-contain p-1"
                                    />
                                  </div>
                                  <div className="min-w-0 space-y-0.5">
                                    <p className="truncate text-sm font-semibold text-ink">
                                      {item.productName || "Sản phẩm"}
                                    </p>
                                    <p className="text-xs text-ink-2">
                                      {variantText || "Phiên bản tiêu chuẩn"}
                                      {item.variantId ? ` • PB #${item.variantId}` : ""}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3 text-center font-mono text-sm font-semibold text-ink">
                                {item.quantity}
                              </td>
                              <td className="px-3 py-3 text-right font-mono text-ink-2 tabular-nums whitespace-nowrap">
                                {formatVND(Number(item.unitPrice ?? 0))}
                              </td>
                              <td className="py-3 pl-3 text-right font-mono text-sm font-bold text-ink tabular-nums whitespace-nowrap">
                                {formatVND(Number(item.lineTotal ?? 0))}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Section 4: Payment Summary */}
              <section className="space-y-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex items-center gap-2 border-b border-line pb-3">
                  <Icon icon={Receipt} size={17} className="text-ink-2" />
                  <h3 className="text-sm font-semibold text-ink">
                    4. Tổng kết thanh toán
                  </h3>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-ink-2">
                    <span>Tạm tính</span>
                    <span className="font-mono font-medium text-ink tabular-nums">
                      {formatVND(Number(detail.subtotal ?? 0))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-ink-2">
                    <span>Phí vận chuyển</span>
                    <span className="font-mono font-medium text-ink tabular-nums">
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
                    <span className="font-mono font-medium text-success tabular-nums">
                      -{formatVND(Number(detail.discountAmount ?? 0))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-line pt-3 text-base font-bold text-ink">
                    <span>Tổng thanh toán</span>
                    <span className="font-mono text-lg tabular-nums">
                      {formatVND(Number(detail.tongTien ?? 0))}
                    </span>
                  </div>
                </div>
              </section>
            </>
          ) : null}
        </div>

        {/* Footer with Quick Actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-line bg-surface px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {summary && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={isExporting}
                onClick={() => onExportWord(summary)}
              >
                {!isExporting && <Icon icon={FileDown} size={15} />}
                <span>Xuất Word</span>
              </Button>
            )}

            {summary && !isArchivedRecord && (
              <>
                {nextStatus !== null && nextVisual && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    loading={isBusy}
                    disabled={Boolean(paymentIssue)}
                    title={paymentIssue ?? undefined}
                    onClick={() => onAdvanceStatus(summary, nextStatus)}
                  >
                    {!isBusy && <Icon icon={ArrowRight} size={15} />}
                    <span>
                      {nextVisual.nextActionLabel || nextVisual.label}
                    </span>
                  </Button>
                )}

                {canStaffCancelOrder(summary.status) && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => onRequestCancel(summary)}
                  >
                    <Icon icon={Ban} size={15} />
                    <span>Hủy đơn</span>
                  </Button>
                )}

                {summary.status === -2 && (
                  <>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => onRequestApproveCancel(summary)}
                    >
                      <Icon icon={Check} size={15} />
                      <span>Duyệt yêu cầu hủy</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => onRequestRejectCancel(summary)}
                    >
                      <Icon icon={X} size={15} />
                      <span>Từ chối hủy</span>
                    </Button>
                  </>
                )}

                {canArchiveOrder(summary.status) && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => onRequestArchive(summary)}
                  >
                    <Icon icon={Archive} size={15} />
                    <span>Lưu trữ</span>
                  </Button>
                )}
              </>
            )}

            {summary && isArchivedRecord && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={isBusy}
                onClick={() => onRequestRestore(summary)}
              >
                {!isBusy && <Icon icon={ArchiveRestore} size={15} />}
                <span>Khôi phục đơn hàng</span>
              </Button>
            )}
          </div>

          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
