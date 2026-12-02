"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  Package,
  Search,
  Star,
  Truck,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  getCustomerOrdersFinishApi,
  getCustomerOrdersNotFinishApi,
} from "@/api/customer-orders";
import {
  formatOrderDateTime,
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  NOT_FINISH_STATUS_FILTERS,
  type CustomerOrderDetail,
  type CustomerOrderItem,
  type CustomerOrderSummary,
  type OrderTabKey,
} from "@/types/customer-order";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { OrderDetailModal } from "@/components/account/orders/OrderDetailModal";
import { CancelOrderModal } from "@/components/account/orders/CancelOrderModal";
import { OrderReviewModal } from "@/components/account/orders/OrderReviewModal";

const PAGE_SIZE = 6;

export function CustomerOrdersPanel() {
  const { auth, isAppLoading } = useAuth();

  // Main tabs
  const [activeTab, setActiveTab] = useState<OrderTabKey>("not-finish");

  // Search & filters
  const [searchInput, setSearchInput] = useState("");
  const [debouncedCodeCart, setDebouncedCodeCart] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Pagination & reload trigger
  const [page, setPage] = useState<number>(0);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const [settledQueryKey, setSettledQueryKey] = useState<string>("");

  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalElements, setTotalElements] = useState<number>(0);
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Feedback banner
  const [feedbackBanner, setFeedbackBanner] = useState<{
    variant: "success" | "danger";
    message: string;
  } | null>(null);

  // Modals state
  const [detailOrderId, setDetailOrderId] = useState<number | null>(null);
  const [cancelOrderTarget, setCancelOrderTarget] =
    useState<CustomerOrderSummary | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    orderId: number;
    orderCode?: string | null;
    items?: CustomerOrderItem[];
    variantId?: number | null;
  } | null>(null);

  // Track reviewed variants in current session so UI updates immediately
  const [reviewedVariantKeys, setReviewedVariantKeys] = useState<Set<string>>(
    () => new Set()
  );

  // Debounce search input (350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCodeCart(searchInput.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Auto-hide feedback banner after 5s
  useEffect(() => {
    if (!feedbackBanner) return;
    const timer = setTimeout(() => {
      setFeedbackBanner(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [feedbackBanner]);

  const currentQueryKey =
    !isAppLoading && auth.isAuthenticated
      ? `${activeTab}|${statusFilter}|${debouncedCodeCart}|${page}|${reloadTick}`
      : "";

  const isLoading =
    !isAppLoading &&
    auth.isAuthenticated &&
    settledQueryKey !== currentQueryKey;

  useEffect(() => {
    if (isAppLoading || !auth.isAuthenticated || !currentQueryKey) return;

    let cancelled = false;

    async function loadOrders() {
      const res =
        activeTab === "not-finish"
          ? await getCustomerOrdersNotFinishApi({
              status: statusFilter !== "" ? Number(statusFilter) : null,
              codeCart: debouncedCodeCart || undefined,
              page,
              size: PAGE_SIZE,
              sortBy: "thoiGian",
              direction: "desc",
            })
          : await getCustomerOrdersFinishApi({
              codeCart: debouncedCodeCart || undefined,
              page,
              size: PAGE_SIZE,
              sortBy: "thoiGian",
              direction: "desc",
            });

      if (cancelled) return;

      if (res.ok) {
        setOrders(res.data.content || []);
        setTotalPages(res.data.totalPages ?? 0);
        setTotalElements(res.data.totalElements ?? 0);
        setLoadError(null);
      } else {
        setLoadError(res.error);
        setOrders([]);
      }
      setSettledQueryKey(currentQueryKey);
    }

    void loadOrders();

    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    auth.isAuthenticated,
    currentQueryKey,
    activeTab,
    statusFilter,
    debouncedCodeCart,
    page,
  ]);

  const triggerReload = () => {
    setReloadTick((t) => t + 1);
  };

  const handleTabChange = (nextTab: OrderTabKey) => {
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    setPage(0);
    setStatusFilter("");
    setSearchInput("");
    setDebouncedCodeCart("");
    setFeedbackBanner(null);
  };

  const handleStatusFilterChange = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    setPage(0);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setDebouncedCodeCart("");
    setPage(0);
  };

  const handleCancelSuccess = (updatedOrder: CustomerOrderSummary) => {
    setCancelOrderTarget(null);
    setFeedbackBanner({
      variant: "success",
      message: `Đã gửi yêu cầu hủy đơn hàng ${updatedOrder.codeCart} thành công.`,
    });
    triggerReload();
  };

  const handleOpenReviewFromDetail = (
    order: CustomerOrderDetail,
    item: CustomerOrderItem
  ) => {
    setReviewTarget({
      orderId: order.id,
      orderCode: order.codeCart,
      items: order.items,
      variantId: item.variantId,
    });
  };

  const handleReviewSuccess = (result: {
    orderId: number;
    variantId: number;
    isEdit: boolean;
  }) => {
    setReviewedVariantKeys((prev) => {
      const next = new Set(prev);
      next.add(`${result.orderId}-${result.variantId}`);
      return next;
    });
    setReviewTarget(null);
    setFeedbackBanner({
      variant: "success",
      message: result.isEdit
        ? "Đã cập nhật đánh giá sản phẩm thành công."
        : "Cảm ơn bạn đã gửi đánh giá sản phẩm!",
    });
  };

  if (isAppLoading) {
    return (
      <div
        className="space-y-4 rounded-xl border border-line bg-surface p-5 sm:p-7"
        aria-label="Đang tải danh sách đơn hàng"
        aria-busy="true"
      >
        <Skeleton className="h-8 w-56" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-40 rounded-lg" />
          <Skeleton className="h-10 w-40 rounded-lg" />
        </div>
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    );
  }

  if (!auth.isAuthenticated || !auth.user) {
    return (
      <div className="rounded-xl border border-line bg-surface p-6 text-center shadow-sm sm:p-8">
        <h2 className="text-lg font-semibold text-ink">Bạn chưa đăng nhập</h2>
        <p className="mt-2 text-sm text-ink-2">
          Đăng nhập để theo dõi trạng thái, hủy đơn hoặc đánh giá các đơn hàng
          của bạn.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-md bg-brand px-4 py-2 text-base font-medium text-ink-inverse transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  const hasActiveFilters =
    Boolean(debouncedCodeCart) ||
    (activeTab === "not-finish" && statusFilter !== "");

  return (
    <>
      <section className="rounded-xl border border-line bg-surface p-5 shadow-sm sm:p-7 space-y-5">
        {/* Card Header & Primary Tabs */}
        <div className="flex flex-col gap-4 border-b border-line pb-5">
          <div>
            <h2 className="text-lg font-semibold text-ink">Quản lý đơn hàng</h2>
            <p className="mt-1 text-sm leading-6 text-ink-2">
              Theo dõi trạng thái, xem chi tiết, hủy đơn hoặc đánh giá sản phẩm
              đã mua.
            </p>
          </div>

          {/* 2 Main Tabs */}
          <div
            role="tablist"
            aria-label="Phân loại đơn hàng"
            className="inline-flex w-full sm:w-auto rounded-lg border border-line bg-canvas p-1 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "not-finish"}
              onClick={() => handleTabChange("not-finish")}
              className={cn(
                "flex-1 sm:flex-initial min-h-[40px] rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                activeTab === "not-finish"
                  ? "bg-brand text-ink-inverse shadow-xs"
                  : "text-ink-2 hover:text-ink hover:bg-surface-subtle"
              )}
            >
              Đơn hàng chưa giao
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "finish"}
              onClick={() => handleTabChange("finish")}
              className={cn(
                "flex-1 sm:flex-initial min-h-[40px] rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                activeTab === "finish"
                  ? "bg-brand text-ink-inverse shadow-xs"
                  : "text-ink-2 hover:text-ink hover:bg-surface-subtle"
              )}
            >
              Đơn hàng đã giao
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedbackBanner && (
          <Alert variant={feedbackBanner.variant}>
            {feedbackBanner.message}
          </Alert>
        )}

        {/* Search & Status Filter Bar */}
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Icon
                icon={Search}
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm theo mã đơn hàng (VD: ORD...)"
                aria-label="Tìm kiếm theo mã đơn hàng"
                className="h-11 w-full rounded-lg border border-line bg-surface pl-10 pr-9 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-3 hover:bg-surface-subtle hover:text-ink cursor-pointer"
                >
                  <Icon icon={X} size={15} />
                </button>
              )}
            </div>

            {!isLoading && (
              <p className="text-xs font-medium text-ink-2">
                Tìm thấy{" "}
                <span className="font-semibold text-ink">{totalElements}</span>{" "}
                đơn hàng
              </p>
            )}
          </div>

          {/* Status filter pills (only on Tab 1) */}
          {activeTab === "not-finish" && (
            <div
              role="group"
              aria-label="Lọc theo trạng thái đơn hàng"
              className="flex flex-wrap gap-2"
            >
              {NOT_FINISH_STATUS_FILTERS.map((opt) => {
                const isSelected = statusFilter === opt.value;
                return (
                  <button
                    key={opt.value || "all"}
                    type="button"
                    onClick={() => handleStatusFilterChange(opt.value)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      isSelected
                        ? "border-brand bg-brand text-ink-inverse"
                        : "border-line bg-canvas text-ink-2 hover:bg-surface-subtle hover:text-ink"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Orders List / States */}
        {isLoading ? (
          <div
            className="space-y-3.5"
            aria-busy="true"
            aria-label="Đang tải đơn hàng"
          >
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-6 w-28 rounded-full" />
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3">
                  <Skeleton className="h-6 w-32" />
                  <div className="flex gap-2">
                    <Skeleton className="h-9 w-28 rounded-md" />
                    <Skeleton className="h-9 w-28 rounded-md" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-line bg-canvas p-5 space-y-3">
            <Alert variant="danger" title="Không thể tải danh sách đơn hàng">
              {loadError}
            </Alert>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={triggerReload}
              >
                Thử lại
              </Button>
            </div>
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title={
              hasActiveFilters
                ? "Không tìm thấy đơn hàng phù hợp"
                : activeTab === "not-finish"
                  ? "Bạn chưa có đơn hàng nào đang xử lý"
                  : "Bạn chưa có đơn hàng nào đã giao"
            }
            description={
              hasActiveFilters
                ? "Thử thay đổi từ khóa mã đơn hàng hoặc chọn lại bộ lọc trạng thái."
                : "Khi bạn đặt mua sản phẩm tại Phone Store, đơn hàng sẽ xuất hiện tại đây."
            }
            actionLabel={hasActiveFilters ? "Xóa bộ lọc" : "Khám phá sản phẩm"}
            onAction={
              hasActiveFilters
                ? () => {
                    setSearchInput("");
                    setDebouncedCodeCart("");
                    setStatusFilter("");
                    setPage(0);
                  }
                : undefined
            }
            actionHref={hasActiveFilters ? undefined : "/products"}
          />
        ) : (
          <div className="space-y-3.5">
            {orders.map((order) => {
              const statusMeta = getOrderStatusMeta(order.status);
              const paymentMeta = getPaymentStatusMeta(order.statusPayment);
              const canCancel = activeTab === "not-finish" && order.status === 0;
              const canReview = activeTab === "finish" && order.status === 4;

              return (
                <article
                  key={order.id}
                  className="rounded-xl border border-line bg-surface p-4 sm:p-5 transition-colors hover:border-ink-3/50"
                >
                  {/* Top row: Code + Status */}
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-ink-3">
                          Mã đơn:
                        </span>
                        <span className="font-mono text-sm font-bold text-ink">
                          {order.codeCart}
                        </span>
                      </div>
                      <p className="text-xs text-ink-2">
                        Ngày đặt: {formatOrderDateTime(order.thoiGian)}
                      </p>
                    </div>

                    <Badge variant={statusMeta.badgeVariant}>
                      {statusMeta.label}
                    </Badge>
                  </div>

                  {/* Middle row: Payment & Shipping Fee */}
                  <div className="mt-3 grid gap-2.5 text-xs sm:grid-cols-3">
                    <div className="flex items-center gap-2 text-ink-2">
                      <Icon
                        icon={CreditCard}
                        size={15}
                        className="shrink-0 text-ink-3"
                      />
                      <span>
                        Thanh toán:{" "}
                        <strong className="font-semibold text-ink">
                          {getPaymentMethodLabel(order.payment)}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-ink-2">Trạng thái TT:</span>
                      <Badge variant={paymentMeta.badgeVariant} size="sm">
                        {paymentMeta.label}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 text-ink-2 sm:justify-end">
                      <Icon
                        icon={Truck}
                        size={15}
                        className="shrink-0 text-ink-3"
                      />
                      <span>
                        Phí vận chuyển:{" "}
                        <strong className="font-semibold text-ink">
                          {Number(order.feeTransport ?? 0) > 0
                            ? formatVND(Number(order.feeTransport))
                            : "Miễn phí"}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {order.feeback && order.feeback.trim() && (
                    <div className="mt-3 rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-2">
                      <span className="font-semibold text-ink">
                        Lý do / Phản hồi:{" "}
                      </span>
                      {order.feeback}
                    </div>
                  )}

                  {/* Bottom row: Total + Actions */}
                  <div className="mt-4 flex flex-col gap-3 border-t border-line pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <span className="text-xs text-ink-2">Tổng tiền: </span>
                      <span className="text-base font-bold text-ink">
                        {formatVND(Number(order.tongTien ?? 0))}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setDetailOrderId(order.id)}
                      >
                        <Icon icon={Eye} size={15} />
                        Xem chi tiết
                      </Button>

                      {canCancel && (
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          onClick={() => setCancelOrderTarget(order)}
                        >
                          <Icon icon={Ban} size={15} />
                          Hủy đơn hàng
                        </Button>
                      )}

                      {canReview && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            setReviewTarget({
                              orderId: order.id,
                              orderCode: order.codeCart,
                            })
                          }
                        >
                          <Icon icon={Star} size={15} />
                          Đánh giá sản phẩm
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!isLoading && !loadError && totalPages > 0 && (
          <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-ink-2">
              Trang <strong className="text-ink">{page + 1}</strong> /{" "}
              <strong className="text-ink">{totalPages}</strong> (Tổng{" "}
              <strong className="text-ink">{totalElements}</strong> đơn hàng)
            </p>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={page <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <Icon icon={ChevronLeft} size={15} />
                Trước
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Sau
                <Icon icon={ChevronRight} size={15} />
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Modals */}
      <OrderDetailModal
        isOpen={detailOrderId !== null}
        orderId={detailOrderId}
        reviewedVariantKeys={reviewedVariantKeys}
        onClose={() => setDetailOrderId(null)}
        onReviewItem={handleOpenReviewFromDetail}
      />

      <CancelOrderModal
        isOpen={cancelOrderTarget !== null}
        order={cancelOrderTarget}
        onClose={() => setCancelOrderTarget(null)}
        onSuccess={handleCancelSuccess}
      />

      <OrderReviewModal
        isOpen={reviewTarget !== null}
        orderId={reviewTarget?.orderId ?? null}
        orderCode={reviewTarget?.orderCode}
        initialItems={reviewTarget?.items}
        initialVariantId={reviewTarget?.variantId}
        onClose={() => setReviewTarget(null)}
        onSuccess={handleReviewSuccess}
      />
    </>
  );
}
