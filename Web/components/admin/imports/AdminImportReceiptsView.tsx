"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
  archiveAdminImportReceiptApi,
  exportAdminImportReceiptWordApi,
  getAdminArchivedImportReceiptsApi,
  getAdminImportReceiptsApi,
  restoreAdminImportReceiptApi,
} from "@/api/admin-import-receipts";
import { AdminImportReceiptFilters } from "@/components/admin/imports/AdminImportReceiptFilters";
import { AdminImportReceiptTable } from "@/components/admin/imports/AdminImportReceiptTable";
import { AdminImportReceiptDetailModal } from "@/components/admin/imports/AdminImportReceiptDetailModal";
import {
  AdminImportReceiptConfirmModal,
  type AdminImportReceiptConfirmMode,
} from "@/components/admin/imports/AdminImportReceiptConfirmModal";
import {
  formatImportReceiptCode,
  type AdminImportReceiptViewMode,
  type ImportReceiptSortField,
  type ImportReceiptTimeRange,
  type PagedModelMetadata,
  type PhieuNhapResponse,
  type SortDirection,
} from "@/types/admin-import-receipt";

export interface AdminImportReceiptsViewProps {
  title?: string;
  subtitle?: string;
}

export function AdminImportReceiptsView({
  title = "Quản lý phiếu nhập",
  subtitle = "Tra cứu chứng từ nhập kho, xem chi tiết sản phẩm và mã IMEI, xuất phiếu Word và quản lý kho lưu trữ phiếu nhập.",
}: AdminImportReceiptsViewProps) {
  const { auth, isAppLoading } = useAuth();
  const isAdminUser =
    auth.isAuthenticated && auth.user?.role?.toLowerCase() === "admin";

  // Active vs Archived View Mode
  const [viewMode, setViewMode] =
    useState<AdminImportReceiptViewMode>("active");

  // ImportReceiptFilter State
  const [timeRange, setTimeRange] = useState<ImportReceiptTimeRange | "">("");
  const [sortBy, setSortBy] = useState<ImportReceiptSortField>("thoiGian");
  const [direction, setDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [reloadTick, setReloadTick] = useState(0);

  // List Data & Pagination State
  const [receipts, setReceipts] = useState<PhieuNhapResponse[]>([]);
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
  const [exportingReceiptId, setExportingReceiptId] = useState<number | null>(
    null
  );
  const [detailReceiptId, setDetailReceiptId] = useState<number | null>(null);
  const [detailReloadSignal, setDetailReloadSignal] = useState(0);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    mode: AdminImportReceiptConfirmMode;
    receipt: PhieuNhapResponse | null;
  }>({
    isOpen: false,
    mode: "archive",
    receipt: null,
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

  const currentQueryKey = `${viewMode}|${timeRange}|${sortBy}|${direction}|${page}|${size}|${reloadTick}`;
  const isLoading = !isAppLoading && settledQueryKey !== currentQueryKey;

  // Fetch active or archived import receipts
  useEffect(() => {
    if (isAppLoading) return;

    let cancelled = false;

    async function fetchReceipts() {
      const filterPayload = {
        timeRange: timeRange || undefined,
        sortBy,
        direction,
        page,
        size,
      };

      const res =
        viewMode === "archived"
          ? await getAdminArchivedImportReceiptsApi(filterPayload)
          : await getAdminImportReceiptsApi(filterPayload);

      if (cancelled) return;

      if (res.ok) {
        setReceipts(res.data.content);
        setPageMeta(res.data.page);
        setLoadError(null);
        if (viewMode === "archived" && timeRange === "") {
          setArchivedCount(res.data.page.totalElements);
        }
      } else {
        setReceipts([]);
        setLoadError(
          res.status === 401 || res.status === 403
            ? "Phiên đăng nhập chưa có quyền ADMIN hoặc đã hết hạn. Vui lòng đăng nhập bằng tài khoản Quản trị viên."
            : res.error
        );
      }

      setSettledQueryKey(currentQueryKey);
    }

    void fetchReceipts();

    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    currentQueryKey,
    viewMode,
    timeRange,
    sortBy,
    direction,
    page,
    size,
  ]);

  // Keep archived count badge synchronized
  useEffect(() => {
    if (isAppLoading) return;
    if (viewMode === "archived" && timeRange === "") return;

    let cancelled = false;

    async function fetchArchivedBadge() {
      const res = await getAdminArchivedImportReceiptsApi({ page: 0, size: 1 });
      if (!cancelled && res.ok) {
        setArchivedCount(res.data.page.totalElements);
      }
    }

    void fetchArchivedBadge();
    return () => {
      cancelled = true;
    };
  }, [isAppLoading, viewMode, timeRange, reloadTick]);

  const triggerReload = () => {
    setReloadTick((prev) => prev + 1);
  };

  const resetFiltersState = () => {
    setTimeRange("");
    setSortBy("thoiGian");
    setDirection("desc");
    setSize(10);
    setPage(0);
  };

  const handleSwitchViewMode = (nextMode: AdminImportReceiptViewMode) => {
    if (nextMode === viewMode) return;
    setViewMode(nextMode);
    resetFiltersState();
  };

  const handleOpenConfirmModal = (
    mode: AdminImportReceiptConfirmMode,
    receipt: PhieuNhapResponse
  ) => {
    setConfirmError(null);
    setConfirmModal({ isOpen: true, mode, receipt });
  };

  const handleConfirmModalAction = async () => {
    if (!confirmModal.receipt || isConfirmSubmitting) return;
    const target = confirmModal.receipt;
    const mode = confirmModal.mode;

    setIsConfirmSubmitting(true);
    setActionLoadingId(target.id);
    setConfirmError(null);

    const res =
      mode === "archive"
        ? await archiveAdminImportReceiptApi(target.id)
        : await restoreAdminImportReceiptApi(target.id);

    setIsConfirmSubmitting(false);
    setActionLoadingId(null);

    if (!res.ok) {
      setConfirmError(res.error);
      pushToast({
        variant: "danger",
        title:
          mode === "archive"
            ? "Lưu trữ phiếu nhập thất bại"
            : "Khôi phục phiếu nhập thất bại",
        description: res.error,
      });
      return;
    }

    setConfirmModal({ isOpen: false, mode: "archive", receipt: null });

    if (detailReceiptId === res.data.id) {
      setDetailReceiptId(null);
      setDetailReloadSignal((s) => s + 1);
    }

    const receiptCode = formatImportReceiptCode(res.data.id);
    pushToast({
      variant: "success",
      title:
        mode === "archive"
          ? "Đã lưu trữ phiếu nhập"
          : "Đã khôi phục phiếu nhập",
      description:
        mode === "archive"
          ? `Phiếu nhập ${receiptCode} đã được chuyển vào mục Phiếu nhập đã lưu trữ.`
          : `Phiếu nhập ${receiptCode} đã quay lại danh sách phiếu nhập chính.`,
    });

    if (receipts.length === 1 && page > 0) {
      setPage((p) => Math.max(0, p - 1));
    } else {
      triggerReload();
    }
  };

  const handleExportWord = async (receipt: PhieuNhapResponse) => {
    if (exportingReceiptId !== null) return;

    setExportingReceiptId(receipt.id);
    const res = await exportAdminImportReceiptWordApi(receipt.id);
    setExportingReceiptId(null);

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
      title: "Đã tải xuống phiếu nhập Word",
      description: `Tệp ${res.data.fileName} đã được tải xuống.`,
    });
  };

  const hasActiveFilters =
    timeRange !== "" || `${sortBy}:${direction}` !== "thoiGian:desc" || size !== 10;

  return (
    <div className="space-y-5">
      <AdminToastStack toasts={toasts} onDismiss={dismissToast} />

      {/* Page Header & View Mode Switcher */}
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {viewMode === "archived" ? "Phiếu nhập đã lưu trữ" : title}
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
              ? "Xem lại các phiếu nhập kho đã được lưu trữ, xuất chứng từ Word hoặc khôi phục về danh sách chính."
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
              title="Chuyển sang danh sách phiếu nhập đã lưu trữ"
              className="rounded-full border-warn/40 bg-warn-soft/45 text-ink hover:bg-warn-soft"
            >
              <Icon icon={Archive} size={16} className="text-warn" />
              <span>Phiếu nhập đã lưu trữ</span>
              {archivedCount !== null && (
                <span className="ml-0.5 inline-flex min-w-[22px] items-center justify-center rounded-full border border-line bg-surface px-1.5 py-0.5 font-mono text-xs font-bold text-ink">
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
              title="Quay lại danh sách phiếu nhập chính"
            >
              <Icon icon={ArrowLeft} size={16} />
              <span>Quay lại phiếu nhập chính</span>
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
                API{" "}
                <code className="font-mono">/api/admin/import-receipts</code>{" "}
                yêu cầu tài khoản có vai trò <strong>ADMIN</strong>.
              </span>
            </span>
            <Link
              href="/login?next=/admin/imports"
              className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-ink-inverse transition-colors hover:bg-brand-hover"
            >
              Đăng nhập tài khoản Admin
            </Link>
          </div>
        </Alert>
      )}

      {/* Filters Bar */}
      <AdminImportReceiptFilters
        viewMode={viewMode}
        timeRange={timeRange}
        sortBy={sortBy}
        direction={direction}
        size={size}
        totalElements={pageMeta.totalElements}
        isLoading={isLoading}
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

      {/* Import Receipts Table & Pagination */}
      <AdminImportReceiptTable
        viewMode={viewMode}
        receipts={receipts}
        pageMeta={pageMeta}
        isLoading={isLoading || isAppLoading}
        errorMessage={loadError}
        actionLoadingId={actionLoadingId}
        exportingReceiptId={exportingReceiptId}
        hasActiveFilters={hasActiveFilters}
        onRetry={triggerReload}
        onResetFilters={resetFiltersState}
        onPageChange={setPage}
        onViewDetail={(id) => setDetailReceiptId(id)}
        onRequestArchive={(receipt) =>
          handleOpenConfirmModal("archive", receipt)
        }
        onRequestRestore={(receipt) =>
          handleOpenConfirmModal("restore", receipt)
        }
        onExportWord={handleExportWord}
      />

      {/* Detail Modal */}
      <AdminImportReceiptDetailModal
        isOpen={detailReceiptId !== null}
        receiptId={detailReceiptId}
        viewMode={viewMode}
        reloadSignal={detailReloadSignal}
        actionLoadingId={actionLoadingId}
        exportingReceiptId={exportingReceiptId}
        onClose={() => setDetailReceiptId(null)}
        onRequestArchive={(receipt) =>
          handleOpenConfirmModal("archive", receipt)
        }
        onRequestRestore={(receipt) =>
          handleOpenConfirmModal("restore", receipt)
        }
        onExportWord={handleExportWord}
      />

      {/* Confirm Modal (Archive / Restore) */}
      <AdminImportReceiptConfirmModal
        isOpen={confirmModal.isOpen}
        mode={confirmModal.mode}
        receipt={confirmModal.receipt}
        isSubmitting={isConfirmSubmitting}
        errorMessage={confirmError}
        onClose={() => {
          if (!isConfirmSubmitting) {
            setConfirmModal({ isOpen: false, mode: "archive", receipt: null });
            setConfirmError(null);
          }
        }}
        onConfirm={handleConfirmModalAction}
      />
    </div>
  );
}
