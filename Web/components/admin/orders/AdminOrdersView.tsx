"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/context/AuthContext";
import {
  AdminToastStack,
  type AdminToastItem,
} from "@/components/admin/AdminToast";
import {
  approveAdminCancelRequestApi,
  archiveAdminOrderApi,
  cancelAdminOrderApi,
  exportAdminOrderWordApi,
  getAdminArchivedOrdersApi,
  getAdminOrdersApi,
  rejectAdminCancelRequestApi,
  restoreAdminOrderApi,
  updateAdminOrderStatusApi,
} from "@/api/admin-orders";
import { AdminOrderFilters } from "@/components/admin/orders/AdminOrderFilters";
import { AdminOrderTable } from "@/components/admin/orders/AdminOrderTable";
import { AdminOrderDetailModal } from "@/components/admin/orders/AdminOrderDetailModal";
import {
  AdminOrderConfirmModal,
  AdminOrderReasonModal,
  type AdminOrderConfirmMode,
  type AdminOrderReasonModalMode,
} from "@/components/admin/orders/AdminOrderActionModals";
import {
  getAdminOrderStatusVisual,
  type AdminOrderSortField,
  type AdminOrderViewMode,
  type OrderTimeRange,
  type PagedModelMetadata,
  type PhieuXuatResponse,
  type SortDirection,
} from "@/types/admin-order";

export interface AdminOrdersViewProps {
  title?: string;
  subtitle?: string;
}

export function AdminOrdersView({
  title = "Quản lý đơn hàng",
  subtitle = "Theo dõi đơn đặt hàng, duyệt xử lý, cập nhật trạng thái giao vận, xử lý yêu cầu hủy, lưu trữ và xuất phiếu Word.",
}: AdminOrdersViewProps) {
  const searchParams = useSearchParams();
  const initialStatusParam = searchParams.get("status") ?? "";
  const initialCodeCartParam = searchParams.get("codeCart") ?? "";
  const rawOrderIdParam = searchParams.get("orderId");
  const parsedOrderIdParam =
    rawOrderIdParam && /^\d+$/.test(rawOrderIdParam)
      ? Number(rawOrderIdParam)
      : null;

  const { auth, isAppLoading } = useAuth();
  const isAdminUser =
    auth.isAuthenticated && auth.user?.role?.toLowerCase() === "admin";

  // Active vs Archived View Mode
  const [viewMode, setViewMode] = useState<AdminOrderViewMode>("active");

  // OrderFilter State
  const [codeCartInput, setCodeCartInput] = useState(initialCodeCartParam);
  const [debouncedCodeCart, setDebouncedCodeCart] = useState(
    initialCodeCartParam.trim()
  );
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusParam);
  const [timeRange, setTimeRange] = useState<OrderTimeRange | "">("");
  const [sortBy, setSortBy] = useState<AdminOrderSortField>("thoiGian");
  const [direction, setDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [reloadTick, setReloadTick] = useState(0);

  // List Data & Pagination State
  const [orders, setOrders] = useState<PhieuXuatResponse[]>([]);
  const [pageMeta, setPageMeta] = useState<PagedModelMetadata>({
    number: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  });
  const [archivedCount, setArchivedCount] = useState<number | null>(null);
  const [settledQueryKey, setSettledQueryKey] = useState<string>("");
  const [loadError, setLoadError] = useState<string | null>(null);

  // Per-row & Modal Operation State
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [exportingOrderId, setExportingOrderId] = useState<number | null>(null);
  const [detailOrderId, setDetailOrderId] = useState<number | null>(
    parsedOrderIdParam
  );
  const [detailReloadSignal, setDetailReloadSignal] = useState(0);

  const [reasonModal, setReasonModal] = useState<{
    isOpen: boolean;
    mode: AdminOrderReasonModalMode;
    order: PhieuXuatResponse | null;
  }>({
    isOpen: false,
    mode: "cancel",
    order: null,
  });
  const [isReasonSubmitting, setIsReasonSubmitting] = useState(false);
  const [reasonError, setReasonError] = useState<string | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    mode: AdminOrderConfirmMode;
    order: PhieuXuatResponse | null;
  }>({
    isOpen: false,
    mode: "archive",
    order: null,
  });
  const [isConfirmSubmitting, setIsConfirmSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<AdminToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<AdminToastItem, "id">) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Debounce codeCart input (350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCodeCart(codeCartInput.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [codeCartInput]);

  const currentQueryKey = `${viewMode}|${debouncedCodeCart}|${statusFilter}|${timeRange}|${sortBy}|${direction}|${page}|${size}|${reloadTick}`;
  const isLoading = !isAppLoading && settledQueryKey !== currentQueryKey;

  // Fetch active or archived orders list
  useEffect(() => {
    if (isAppLoading) return;

    let cancelled = false;

    async function fetchOrders() {
      const filterPayload = {
        codeCart: debouncedCodeCart || undefined,
        status: statusFilter !== "" ? Number(statusFilter) : null,
        timeRange: timeRange || undefined,
        sortBy,
        direction,
        page,
        size,
      };

      const res =
        viewMode === "archived"
          ? await getAdminArchivedOrdersApi(filterPayload)
          : await getAdminOrdersApi(filterPayload);

      if (cancelled) return;

      if (res.ok) {
        setOrders(res.data.content);
        setPageMeta(res.data.page);
        setLoadError(null);
        if (
          viewMode === "archived" &&
          !debouncedCodeCart &&
          statusFilter === "" &&
          timeRange === ""
        ) {
          setArchivedCount(res.data.page.totalElements);
        }
      } else {
        setOrders([]);
        setLoadError(
          res.status === 401 || res.status === 403
            ? "Phiên đăng nhập chưa có quyền ADMIN hoặc đã hết hạn. Vui lòng đăng nhập bằng tài khoản Quản trị viên."
            : res.error
        );
      }

      setSettledQueryKey(currentQueryKey);
    }

    void fetchOrders();

    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    currentQueryKey,
    viewMode,
    debouncedCodeCart,
    statusFilter,
    timeRange,
    sortBy,
    direction,
    page,
    size,
  ]);

  // Keep archived count badge up-to-date while viewing active list
  useEffect(() => {
    if (isAppLoading || viewMode !== "active") return;
    let cancelled = false;

    async function fetchArchivedBadge() {
      const res = await getAdminArchivedOrdersApi({ page: 0, size: 1 });
      if (!cancelled && res.ok) {
        setArchivedCount(res.data.page.totalElements);
      }
    }

    void fetchArchivedBadge();
    return () => {
      cancelled = true;
    };
  }, [isAppLoading, viewMode, reloadTick]);

  const triggerReload = () => {
    setReloadTick((prev) => prev + 1);
  };

  const resetFiltersState = () => {
    setCodeCartInput("");
    setDebouncedCodeCart("");
    setStatusFilter("");
    setTimeRange("");
    setSortBy("thoiGian");
    setDirection("desc");
    setSize(10);
    setPage(0);
  };

  const handleSwitchViewMode = (nextMode: AdminOrderViewMode) => {
    if (nextMode === viewMode) return;
    setViewMode(nextMode);
    resetFiltersState();
  };

  const syncUpdatedOrderInList = (updated: PhieuXuatResponse) => {
    setOrders((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    if (detailOrderId === updated.id) {
      setDetailReloadSignal((s) => s + 1);
    }
  };

  const handleAdvanceStatus = async (
    order: PhieuXuatResponse,
    nextStatus: number
  ) => {
    if (actionLoadingId !== null) return;

    setActionLoadingId(order.id);
    const res = await updateAdminOrderStatusApi(order.id, nextStatus);
    setActionLoadingId(null);

    if (!res.ok) {
      pushToast({
        variant: "danger",
        title: "Cập nhật trạng thái thất bại",
        description: res.error,
      });
      return;
    }

    const nextVisual = getAdminOrderStatusVisual(res.data.status);
    syncUpdatedOrderInList(res.data);

    pushToast({
      variant: "success",
      title: "Đã cập nhật trạng thái đơn hàng",
      description: `Đơn ${res.data.codeCart} đã chuyển sang "${nextVisual.label}".`,
    });
  };

  const handleOpenReasonModal = (
    mode: AdminOrderReasonModalMode,
    order: PhieuXuatResponse
  ) => {
    setReasonError(null);
    setReasonModal({ isOpen: true, mode, order });
  };

  const handleSubmitReasonModal = async (reason: string) => {
    if (!reasonModal.order || isReasonSubmitting) return;
    const target = reasonModal.order;

    setIsReasonSubmitting(true);
    setReasonError(null);

    const res =
      reasonModal.mode === "cancel"
        ? await cancelAdminOrderApi(target.id, reason)
        : await rejectAdminCancelRequestApi(target.id, reason);

    setIsReasonSubmitting(false);

    if (!res.ok) {
      setReasonError(res.error);
      pushToast({
        variant: "danger",
        title:
          reasonModal.mode === "cancel"
            ? "Hủy đơn hàng thất bại"
            : "Từ chối yêu cầu hủy thất bại",
        description: res.error,
      });
      return;
    }

    const modeUsed = reasonModal.mode;
    setReasonModal({ isOpen: false, mode: "cancel", order: null });
    syncUpdatedOrderInList(res.data);

    pushToast({
      variant: "success",
      title:
        modeUsed === "cancel"
          ? "Đã hủy đơn hàng"
          : "Đã từ chối yêu cầu hủy đơn",
      description:
        modeUsed === "cancel"
          ? `Đơn ${res.data.codeCart} đã bị hủy bởi cửa hàng và hoàn tồn kho.`
          : `Đơn ${res.data.codeCart} đã quay lại trạng thái "Chờ xác nhận".`,
    });
  };

  const handleOpenConfirmModal = (
    mode: AdminOrderConfirmMode,
    order: PhieuXuatResponse
  ) => {
    setConfirmError(null);
    setConfirmModal({ isOpen: true, mode, order });
  };

  const handleConfirmModalAction = async () => {
    if (!confirmModal.order || isConfirmSubmitting) return;
    const target = confirmModal.order;
    const mode = confirmModal.mode;

    setIsConfirmSubmitting(true);
    setConfirmError(null);

    const res =
      mode === "approve-cancel"
        ? await approveAdminCancelRequestApi(target.id)
        : mode === "archive"
          ? await archiveAdminOrderApi(target.id)
          : await restoreAdminOrderApi(target.id);

    setIsConfirmSubmitting(false);

    if (!res.ok) {
      setConfirmError(res.error);
      pushToast({
        variant: "danger",
        title: "Thao tác không thành công",
        description: res.error,
      });
      return;
    }

    setConfirmModal({ isOpen: false, mode: "archive", order: null });

    if (mode === "approve-cancel") {
      syncUpdatedOrderInList(res.data);
      pushToast({
        variant: "success",
        title: "Đã duyệt yêu cầu hủy đơn",
        description: `Đơn ${res.data.codeCart} đã chuyển sang "Đã hủy đơn" và hoàn tồn kho.`,
      });
      return;
    }

    // Archive or Restore removes item from current active/archived list
    if (detailOrderId === res.data.id) {
      setDetailOrderId(null);
    }

    pushToast({
      variant: "success",
      title:
        mode === "archive"
          ? "Đã lưu trữ đơn hàng"
          : "Đã khôi phục đơn hàng",
      description:
        mode === "archive"
          ? `Đơn ${res.data.codeCart} đã được chuyển vào Đơn hàng đã lưu trữ.`
          : `Đơn ${res.data.codeCart} đã quay lại danh sách đơn hàng hoạt động.`,
    });

    if (orders.length === 1 && page > 0) {
      setPage((p) => Math.max(0, p - 1));
    } else {
      triggerReload();
    }
  };

  const handleExportWord = async (order: PhieuXuatResponse) => {
    if (exportingOrderId !== null) return;

    setExportingOrderId(order.id);
    const res = await exportAdminOrderWordApi(order.id, order.codeCart);
    setExportingOrderId(null);

    if (!res.ok) {
      pushToast({
        variant: "danger",
        title: "Xuất file Word thất bại",
        description: res.error,
      });
      return;
    }

    pushToast({
      variant: "success",
      title: "Đã tải xuống phiếu xuất Word",
      description: `Tệp ${res.data.fileName} đã được tải xuống.`,
    });
  };

  const hasActiveFilters =
    Boolean(debouncedCodeCart) ||
    statusFilter !== "" ||
    timeRange !== "" ||
    `${sortBy}:${direction}` !== "thoiGian:desc" ||
    size !== 10;

  return (
    <div className="space-y-5">
      <AdminToastStack toasts={toasts} onDismiss={dismissToast} />

      {/* Page Header & View Mode Switcher */}
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {viewMode === "archived" ? "Đơn hàng đã lưu trữ" : title}
            </h1>
            {viewMode === "archived" && (
              <span className="inline-flex items-center gap-1 rounded-full border border-warn/35 bg-warn-soft px-2.5 py-0.5 text-xs font-semibold text-warn">
                <Icon icon={Archive} size={13} />
                <span>Kho lưu trữ</span>
              </span>
            )}
          </div>
          <p className="max-w-2xl text-sm text-ink-2">
            {viewMode === "archived"
              ? "Xem lại các đơn hàng đã hoàn tất hoặc đã hủy được lưu trữ, xuất chứng từ Word hoặc khôi phục về danh sách hoạt động."
              : subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {viewMode === "active" ? (
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => handleSwitchViewMode("archived")}
              title="Chuyển sang danh sách đơn hàng đã lưu trữ"
              className="border-warn/40 bg-warn-soft/45 text-ink hover:bg-warn-soft"
            >
              <Icon icon={Archive} size={16} className="text-warn" />
              <span>Đơn hàng đã lưu trữ</span>
              {archivedCount !== null && (
                <span className="ml-0.5 inline-flex min-w-[22px] items-center justify-center rounded-full bg-surface px-1.5 py-0.5 font-mono text-xs font-bold text-ink border border-line">
                  {archivedCount}
                </span>
              )}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => handleSwitchViewMode("active")}
              title="Quay lại danh sách đơn hàng hoạt động"
            >
              <Icon icon={ArrowLeft} size={16} />
              <span>Quay lại đơn hàng chính</span>
            </Button>
          )}

          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={triggerReload}
            disabled={isLoading}
          >
            <Icon icon={RefreshCw} size={16} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      {/* Role Notice if not ADMIN */}
      {!isAppLoading && !isAdminUser && (
        <Alert variant="warn" title="Yêu cầu quyền Quản trị viên (ADMIN)">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-1.5 text-xs sm:text-sm">
              <Icon icon={ShieldAlert} size={15} />
              <span>
                API <code className="font-mono">/api/admin/orders</code> yêu cầu tài khoản có vai trò{" "}
                <strong>ADMIN</strong>.
              </span>
            </span>
            <Link
              href="/login?next=/admin/orders"
              className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-ink-inverse transition-colors hover:bg-brand-hover"
            >
              Đăng nhập tài khoản Admin
            </Link>
          </div>
        </Alert>
      )}

      {/* Filters Bar */}
      <AdminOrderFilters
        viewMode={viewMode}
        codeCart={codeCartInput}
        status={statusFilter}
        timeRange={timeRange}
        sortBy={sortBy}
        direction={direction}
        size={size}
        totalElements={pageMeta.totalElements}
        isLoading={isLoading}
        onCodeCartChange={setCodeCartInput}
        onStatusChange={(nextStatus) => {
          setStatusFilter(nextStatus);
          setPage(0);
        }}
        onTimeRangeChange={(nextRange) => {
          setTimeRange(nextRange);
          setPage(0);
        }}
        onSortChange={(nextField, nextDir) => {
          setSortBy(nextField);
          setDirection(nextDir);
          setPage(0);
        }}
        onSizeChange={(nextSize) => {
          setSize(nextSize);
          setPage(0);
        }}
        onReset={resetFiltersState}
      />

      {/* Orders Table & Pagination */}
      <AdminOrderTable
        viewMode={viewMode}
        orders={orders}
        pageMeta={pageMeta}
        isLoading={isLoading || isAppLoading}
        errorMessage={loadError}
        actionLoadingId={actionLoadingId}
        exportingOrderId={exportingOrderId}
        hasActiveFilters={hasActiveFilters}
        onRetry={triggerReload}
        onResetFilters={resetFiltersState}
        onPageChange={setPage}
        onViewDetail={(id) => setDetailOrderId(id)}
        onAdvanceStatus={handleAdvanceStatus}
        onRequestCancel={(order) => handleOpenReasonModal("cancel", order)}
        onRequestApproveCancel={(order) =>
          handleOpenConfirmModal("approve-cancel", order)
        }
        onRequestRejectCancel={(order) =>
          handleOpenReasonModal("reject-cancel", order)
        }
        onRequestArchive={(order) => handleOpenConfirmModal("archive", order)}
        onRequestRestore={(order) => handleOpenConfirmModal("restore", order)}
        onExportWord={handleExportWord}
      />

      {/* Detail Modal */}
      <AdminOrderDetailModal
        isOpen={detailOrderId !== null}
        orderId={detailOrderId}
        viewMode={viewMode}
        reloadSignal={detailReloadSignal}
        actionLoadingId={actionLoadingId}
        exportingOrderId={exportingOrderId}
        onClose={() => setDetailOrderId(null)}
        onAdvanceStatus={handleAdvanceStatus}
        onRequestCancel={(order) => handleOpenReasonModal("cancel", order)}
        onRequestApproveCancel={(order) =>
          handleOpenConfirmModal("approve-cancel", order)
        }
        onRequestRejectCancel={(order) =>
          handleOpenReasonModal("reject-cancel", order)
        }
        onRequestArchive={(order) => handleOpenConfirmModal("archive", order)}
        onRequestRestore={(order) => handleOpenConfirmModal("restore", order)}
        onExportWord={handleExportWord}
      />

      {/* Reason Modal (Cancel / Reject Cancel Request) */}
      <AdminOrderReasonModal
        isOpen={reasonModal.isOpen}
        mode={reasonModal.mode}
        order={reasonModal.order}
        isSubmitting={isReasonSubmitting}
        errorMessage={reasonError}
        onClose={() => {
          if (!isReasonSubmitting) {
            setReasonModal({ isOpen: false, mode: "cancel", order: null });
            setReasonError(null);
          }
        }}
        onConfirm={handleSubmitReasonModal}
      />

      {/* Confirm Modal (Approve Cancel / Archive / Restore) */}
      <AdminOrderConfirmModal
        isOpen={confirmModal.isOpen}
        mode={confirmModal.mode}
        order={confirmModal.order}
        isSubmitting={isConfirmSubmitting}
        errorMessage={confirmError}
        onClose={() => {
          if (!isConfirmSubmitting) {
            setConfirmModal({ isOpen: false, mode: "archive", order: null });
            setConfirmError(null);
          }
        }}
        onConfirm={handleConfirmModalAction}
      />
    </div>
  );
}
