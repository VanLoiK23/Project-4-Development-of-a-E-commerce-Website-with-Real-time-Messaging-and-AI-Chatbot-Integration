"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Ban,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileDown,
  Loader2,
  ShoppingBag,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  AdminOrderStatusBadge,
  AdminPaymentBadge,
} from "@/components/admin/orders/AdminOrderStatusBadge";
import { formatVND } from "@/lib/formatters";
import { formatOrderDateTime } from "@/types/customer-order";
import { cn } from "@/lib/utils";
import {
  canArchiveOrder,
  canStaffCancelOrder,
  getAdminOrderStatusVisual,
  getNextOrderStatus,
  getOrderPaymentReadinessError,
  type AdminOrderViewMode,
  type PagedModelMetadata,
  type PhieuXuatResponse,
} from "@/types/admin-order";

export interface AdminOrderTableProps {
  viewMode: AdminOrderViewMode;
  orders: PhieuXuatResponse[];
  pageMeta: PagedModelMetadata;
  isLoading: boolean;
  errorMessage: string | null;
  actionLoadingId: number | null;
  exportingOrderId: number | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
  onViewDetail: (orderId: number) => void;
  onAdvanceStatus: (order: PhieuXuatResponse, nextStatus: number) => void;
  onRequestCancel: (order: PhieuXuatResponse) => void;
  onRequestApproveCancel: (order: PhieuXuatResponse) => void;
  onRequestRejectCancel: (order: PhieuXuatResponse) => void;
  onRequestArchive: (order: PhieuXuatResponse) => void;
  onRequestRestore: (order: PhieuXuatResponse) => void;
  onExportWord: (order: PhieuXuatResponse) => void;
}

function buildPageNumbers(
  current: number,
  totalPages: number
): (number | "...")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx);
  }

  const pages: (number | "...")[] = [0];
  const start = Math.max(1, current - 1);
  const end = Math.min(totalPages - 2, current + 1);

  if (start > 1) pages.push("...");
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }
  if (end < totalPages - 2) pages.push("...");
  pages.push(totalPages - 1);

  return pages;
}

interface StatusActionMenuState {
  order: PhieuXuatResponse;
  top: number;
  left: number;
  openUpward: boolean;
}

export function AdminOrderTable({
  viewMode,
  orders,
  pageMeta,
  isLoading,
  errorMessage,
  actionLoadingId,
  exportingOrderId,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onPageChange,
  onViewDetail,
  onAdvanceStatus,
  onRequestCancel,
  onRequestApproveCancel,
  onRequestRejectCancel,
  onRequestArchive,
  onRequestRestore,
  onExportWord,
}: AdminOrderTableProps) {
  const [openMenu, setOpenMenu] = useState<StatusActionMenuState | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;

    const closeMenu = () => setOpenMenu(null);

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-order-status-trigger='true']")) return;
      if (menuRef.current && !menuRef.current.contains(target)) {
        closeMenu();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", closeMenu, true);
    window.addEventListener("resize", closeMenu);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", closeMenu, true);
      window.removeEventListener("resize", closeMenu);
    };
  }, [openMenu]);

  const handleToggleStatusMenu = (
    event: React.MouseEvent<HTMLButtonElement>,
    order: PhieuXuatResponse
  ) => {
    if (openMenu?.order.id === order.id) {
      setOpenMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 264;
    const estimatedMenuHeight = 190;
    const openUpward =
      window.innerHeight - rect.bottom < estimatedMenuHeight &&
      rect.top > estimatedMenuHeight;

    const clampedLeft = Math.min(
      Math.max(12, rect.left),
      Math.max(12, window.innerWidth - menuWidth - 12)
    );

    setOpenMenu({
      order,
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: clampedLeft,
      openUpward,
    });
  };

  if (isLoading) {
    return (
      <div
        className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm"
        aria-busy="true"
        aria-label="Đang tải danh sách đơn hàng"
      >
        <div className="border-b border-line bg-surface-subtle px-5 py-3.5">
          <Skeleton className="h-5 w-64" />
        </div>
        <div className="divide-y divide-line space-y-3 p-4 sm:p-5">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 items-center gap-3 pt-3 first:pt-0"
            >
              <Skeleton className="col-span-2 h-5 w-28" />
              <Skeleton className="col-span-2 h-5 w-28" />
              <Skeleton className="col-span-2 h-6 w-24 rounded-full" />
              <Skeleton className="col-span-2 h-5 w-24" />
              <Skeleton className="col-span-2 h-6 w-32 rounded-full" />
              <Skeleton className="col-span-2 h-8 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <ErrorState
        title={
          viewMode === "archived"
            ? "Không thể tải đơn hàng đã lưu trữ"
            : "Không thể tải danh sách đơn hàng"
        }
        message={errorMessage}
        onRetry={onRetry}
      />
    );
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={viewMode === "archived" ? Archive : ShoppingBag}
        title={
          hasActiveFilters
            ? "Không tìm thấy đơn hàng phù hợp"
            : viewMode === "archived"
              ? "Chưa có đơn hàng nào được lưu trữ"
              : "Chưa có đơn hàng nào"
        }
        description={
          hasActiveFilters
            ? "Thử thay đổi mã đơn, khoảng thời gian hoặc đặt lại bộ lọc trạng thái."
            : viewMode === "archived"
              ? "Các đơn hàng đã hoàn tất hoặc đã hủy được lưu trữ sẽ xuất hiện tại đây."
              : "Đơn hàng mới từ khách hàng sẽ tự động hiển thị tại đây."
        }
        actionLabel={hasActiveFilters ? "Đặt lại bộ lọc" : undefined}
        onAction={hasActiveFilters ? onResetFilters : undefined}
      />
    );
  }

  const startItem = pageMeta.number * pageMeta.size + 1;
  const endItem = Math.min(
    pageMeta.totalElements,
    (pageMeta.number + 1) * pageMeta.size
  );
  const pageNumbers = buildPageNumbers(pageMeta.number, pageMeta.totalPages);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-[10] border-b border-line bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-ink-2">
            <tr>
              <th scope="col" className="px-4 py-3.5">
                Mã đơn &amp; ID
              </th>
              <th scope="col" className="px-4 py-3.5">
                Thời gian đặt
              </th>
              <th scope="col" className="px-4 py-3.5">
                Thanh toán
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Tổng tiền
              </th>
              <th scope="col" className="px-4 py-3.5">
                Trạng thái &amp; Xử lý nhanh
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Hành động
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {orders.map((order, index) => {
              const isRowBusy = actionLoadingId === order.id;
              const isExporting = exportingOrderId === order.id;
              const nextStatus = getNextOrderStatus(order.status);
              const nextVisual =
                nextStatus !== null
                  ? getAdminOrderStatusVisual(nextStatus)
                  : null;
              const isCancelRequested = order.status === -2;
              const archivable = canArchiveOrder(order.status);
              const isMenuOpen = openMenu?.order.id === order.id;

              return (
                <tr
                  key={order.id}
                  className={cn(
                    "transition-colors hover:bg-surface-subtle/55",
                    index % 2 === 1 && "bg-canvas/45"
                  )}
                >
                  {/* Order Code & ID */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="min-w-[155px] space-y-1">
                      <button
                        type="button"
                        onClick={() => onViewDetail(order.id)}
                        className="group inline-flex items-center gap-1.5 text-left font-mono text-sm font-bold text-ink hover:text-tech hover:underline cursor-pointer"
                        title="Xem chi tiết đơn hàng"
                      >
                        <span>{order.codeCart || `ORD-${order.id}`}</span>
                      </button>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
                        <span className="font-mono">#{order.id}</span>
                        {order.makh !== null && (
                          <>
                            <span aria-hidden="true">•</span>
                            <span>KH #{order.makh}</span>
                          </>
                        )}
                      </div>
                      {order.feeback && order.feeback.trim() && (
                        <p
                          title={order.feeback}
                          className="max-w-[220px] truncate rounded-md border border-line bg-canvas px-2 py-0.5 text-[11px] text-ink-2"
                        >
                          {order.feeback}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Timestamps */}
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <p className="text-xs font-medium text-ink">
                      {formatOrderDateTime(order.thoiGian)}
                    </p>
                    {order.updatedAt && (
                      <p className="mt-0.5 text-[11px] text-ink-3">
                        Cập nhật: {formatOrderDateTime(order.updatedAt)}
                      </p>
                    )}
                  </td>

                  {/* Payment */}
                  <td className="px-4 py-3.5 align-top">
                    <AdminPaymentBadge
                      payment={order.payment}
                      statusPayment={order.statusPayment}
                      compact
                    />
                  </td>

                  {/* Total */}
                  <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                    <p className="font-mono text-sm font-bold text-ink tabular-nums">
                      {formatVND(Number(order.tongTien ?? 0))}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-2">
                      Phí VC:{" "}
                      {Number(order.feeTransport ?? 0) > 0
                        ? formatVND(Number(order.feeTransport))
                        : "Miễn phí"}
                    </p>
                  </td>

                  {/* Status Badge + Quick Transition Control */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex flex-col items-start gap-2">
                      <AdminOrderStatusBadge status={order.status} size="sm" />

                      {viewMode === "active" && (
                        <>
                          {(nextStatus !== null ||
                            canStaffCancelOrder(order.status)) && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                data-order-status-trigger="true"
                                disabled={isRowBusy}
                                aria-expanded={isMenuOpen}
                                aria-haspopup="menu"
                                onClick={(e) => handleToggleStatusMenu(e, order)}
                                className={cn(
                                  "inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
                                  isMenuOpen
                                    ? "border-brand bg-brand text-ink-inverse"
                                    : "border-line bg-surface text-ink hover:bg-surface-subtle"
                                )}
                              >
                                {isRowBusy ? (
                                  <Loader2
                                    size={13}
                                    className="animate-spin shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <span
                                    className={cn(
                                      "h-2 w-2 rounded-full shrink-0",
                                      nextVisual
                                        ? nextVisual.dotClassName ===
                                          "bg-ink-inverse"
                                          ? "bg-info"
                                          : nextVisual.dotClassName
                                        : "bg-ink-3"
                                    )}
                                    aria-hidden="true"
                                  />
                                )}
                                <span>Cập nhật</span>
                                <Icon icon={ChevronDown} size={13} />
                              </button>
                            </div>
                          )}

                          {isCancelRequested && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => onRequestApproveCancel(order)}
                                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-danger/35 bg-danger-soft px-2.5 py-1 text-xs font-semibold text-danger transition-colors hover:brightness-95 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                              >
                                {isRowBusy ? (
                                  <Loader2
                                    size={13}
                                    className="animate-spin shrink-0"
                                  />
                                ) : (
                                  <Icon icon={Check} size={13} />
                                )}
                                <span>Duyệt hủy</span>
                              </button>

                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => onRequestRejectCancel(order)}
                                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-warn/35 bg-warn-soft px-2.5 py-1 text-xs font-semibold text-warn transition-colors hover:brightness-95 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                              >
                                <Icon icon={X} size={13} />
                                <span>Từ chối</span>
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </td>

                  {/* Row Actions: View Detail, Export Word, Archive / Restore */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDetail(order.id)}
                        aria-label={`Xem chi tiết đơn hàng ${order.codeCart}`}
                        title="Xem chi tiết đơn hàng"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle cursor-pointer"
                      >
                        <Icon icon={Eye} size={14} />
                        <span className="hidden xl:inline">Chi tiết</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onExportWord(order)}
                        disabled={isExporting}
                        aria-label={`Xuất file Word đơn hàng ${order.codeCart}`}
                        title="Xuất phiếu xuất Word (.doc)"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-tech/35 bg-tech-soft px-2.5 py-1.5 text-xs font-medium text-tech transition-colors hover:brightness-95 disabled:pointer-events-none disabled:opacity-55 cursor-pointer"
                      >
                        {isExporting ? (
                          <Loader2
                            size={14}
                            className="animate-spin shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Icon icon={FileDown} size={14} />
                        )}
                        <span className="hidden xl:inline">
                          {isExporting ? "Đang xuất..." : "Xuất Word"}
                        </span>
                      </button>

                      {viewMode === "active" ? (
                        <button
                          type="button"
                          onClick={() => onRequestArchive(order)}
                          disabled={isRowBusy || !archivable}
                          aria-label={`Lưu trữ đơn hàng ${order.codeCart}`}
                          title={
                            archivable
                              ? "Lưu trữ đơn hàng"
                              : "Chỉ lưu trữ được đơn đã giao thành công hoặc đã hủy"
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:bg-surface-subtle hover:text-ink disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
                        >
                          <Icon icon={Archive} size={14} />
                          <span className="hidden xl:inline">Lưu trữ</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRequestRestore(order)}
                          disabled={isRowBusy}
                          aria-label={`Khôi phục đơn hàng ${order.codeCart}`}
                          title="Khôi phục đơn hàng về danh sách chính"
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-success/35 bg-success-soft px-2.5 py-1.5 text-xs font-medium text-success transition-colors hover:brightness-95 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                        >
                          {isRowBusy ? (
                            <Loader2
                              size={14}
                              className="animate-spin shrink-0"
                            />
                          ) : (
                            <Icon icon={ArchiveRestore} size={14} />
                          )}
                          <span>Khôi phục</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Fixed-positioned Status Transition Dropdown (avoids clipping in overflow table) */}
      {openMenu && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Cập nhật trạng thái đơn ${openMenu.order.codeCart}`}
          style={{
            top: openMenu.top,
            left: openMenu.left,
            transform: openMenu.openUpward ? "translateY(-100%)" : undefined,
          }}
          className="fixed z-[1280] w-[264px] rounded-xl border border-line bg-surface p-2 shadow-xl"
        >
          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-ink-3">
            Thao tác trạng thái • {openMenu.order.codeCart}
          </p>

          {(() => {
            const targetOrder = openMenu.order;
            const nextStatus = getNextOrderStatus(targetOrder.status);
            const nextVisual =
              nextStatus !== null
                ? getAdminOrderStatusVisual(nextStatus)
                : null;
            const paymentIssue = getOrderPaymentReadinessError(targetOrder);
            const canCancel = canStaffCancelOrder(targetOrder.status);

            return (
              <div className="mt-1 space-y-1">
                {nextStatus !== null && nextVisual && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={Boolean(paymentIssue)}
                    onClick={() => {
                      setOpenMenu(null);
                      onAdvanceStatus(targetOrder, nextStatus);
                    }}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                      paymentIssue
                        ? "cursor-not-allowed bg-canvas/70 text-ink-3 opacity-80"
                        : "cursor-pointer hover:bg-surface-subtle text-ink"
                    )}
                  >
                    <Icon
                      icon={ArrowRight}
                      size={14}
                      className="mt-0.5 shrink-0 text-info"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-semibold">
                        {nextVisual.nextActionLabel || nextVisual.label}
                      </p>
                      <AdminOrderStatusBadge status={nextStatus} size="sm" />
                      {paymentIssue && (
                        <p className="text-[11px] leading-snug text-danger">
                          {paymentIssue}
                        </p>
                      )}
                    </div>
                  </button>
                )}

                {canCancel && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      onRequestCancel(targetOrder);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-danger transition-colors hover:bg-danger-soft/70 cursor-pointer"
                  >
                    <Icon icon={Ban} size={14} className="shrink-0" />
                    <span>Hủy đơn hàng (Cửa hàng hủy)</span>
                  </button>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Pagination Footer */}
      <div className="flex flex-col gap-3 border-t border-line bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-xs text-ink-2">
          Hiển thị{" "}
          <span className="font-semibold text-ink">
            {startItem}–{endItem}
          </span>{" "}
          trên tổng số{" "}
          <span className="font-semibold text-ink">
            {pageMeta.totalElements}
          </span>{" "}
          đơn hàng (Trang {pageMeta.number + 1}/
          {Math.max(pageMeta.totalPages, 1)})
        </p>

        {pageMeta.totalPages > 1 && (
          <nav
            aria-label="Phân trang danh sách đơn hàng"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => onPageChange(pageMeta.number - 1)}
              disabled={pageMeta.number <= 0}
              aria-label="Trang trước"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
            >
              <Icon icon={ChevronLeft} size={15} />
              <span className="hidden sm:inline">Trước</span>
            </button>

            {pageNumbers.map((item, idx) =>
              item === "..." ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1.5 text-xs text-ink-3"
                  aria-hidden="true"
                >
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-label={`Trang ${item + 1}`}
                  aria-current={pageMeta.number === item ? "page" : undefined}
                  className={cn(
                    "flex h-9 min-w-[36px] items-center justify-center rounded-lg border px-2 text-xs font-semibold transition-colors cursor-pointer",
                    pageMeta.number === item
                      ? "border-brand bg-brand text-ink-inverse"
                      : "border-line bg-surface text-ink-2 hover:bg-surface-subtle hover:text-ink"
                  )}
                >
                  {item + 1}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => onPageChange(pageMeta.number + 1)}
              disabled={pageMeta.number >= pageMeta.totalPages - 1}
              aria-label="Trang sau"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
            >
              <span className="hidden sm:inline">Sau</span>
              <Icon icon={ChevronRight} size={15} />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
