"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, ShieldAlert, UserPlus } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/context/AuthContext";
import {
  deleteAdminAccountPermanentApi,
  getAdminAccountsApi,
  lockAdminAccountApi,
  unlockAdminAccountApi,
} from "@/api/admin-accounts";
import {
  AdminToastStack,
  type AdminToastItem,
} from "@/components/admin/AdminToast";
import { AdminAccountFilters } from "@/components/admin/accounts/AdminAccountFilters";
import { AdminAccountTable } from "@/components/admin/accounts/AdminAccountTable";
import { AdminAccountFormModal } from "@/components/admin/accounts/AdminAccountFormModal";
import { AdminAccountDeleteModal } from "@/components/admin/accounts/AdminAccountDeleteModal";
import type {
  AdminAccountSort,
  AdminAccountStatus,
  PagedModelMetadata,
  UserResponse,
} from "@/types/admin-account";

export interface AdminAccountsViewProps {
  title?: string;
  subtitle?: string;
}

export function AdminAccountsView({
  title = "Quản lý tài khoản khách hàng",
  subtitle = "Tìm kiếm, lọc trạng thái, thêm mới, cập nhật, khóa/mở khóa và quản lý tài khoản khách hàng trên hệ thống.",
}: AdminAccountsViewProps) {
  const { auth, isAppLoading } = useAuth();
  const isAdminUser =
    auth.isAuthenticated && auth.user?.role?.toLowerCase() === "admin";

  // Filter & Pagination State (mapped to AccountFilter)
  const [keywordInput, setKeywordInput] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<AdminAccountStatus | "">("");
  const [sort, setSort] = useState<AdminAccountSort>("newest");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [reloadTick, setReloadTick] = useState(0);

  // Data State
  const [accounts, setAccounts] = useState<UserResponse[]>([]);
  const [pageMeta, setPageMeta] = useState<PagedModelMetadata>({
    number: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  });
  const [settledQueryKey, setSettledQueryKey] = useState<string>("");
  const [loadError, setLoadError] = useState<string | null>(null);

  // Per-row & Modal State
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
    account: UserResponse | null;
  }>({
    isOpen: false,
    mode: "create",
    account: null,
  });

  const [deleteTarget, setDeleteTarget] = useState<UserResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Toast Notifications
  const [toasts, setToasts] = useState<AdminToastItem[]>([]);

  const pushToast = useCallback(
    (toast: Omit<AdminToastItem, "id">) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Debounce keyword input (350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keywordInput.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const currentQueryKey = `${debouncedKeyword}|${statusFilter}|${sort}|${page}|${size}|${reloadTick}`;
  const isLoading = !isAppLoading && settledQueryKey !== currentQueryKey;

  useEffect(() => {
    if (isAppLoading) return;

    let cancelled = false;

    async function fetchAccounts() {
      const res = await getAdminAccountsApi({
        keyword: debouncedKeyword || undefined,
        status: statusFilter || undefined,
        sort,
        page,
        size,
      });

      if (cancelled) return;

      if (res.ok) {
        setAccounts(res.data.content);
        setPageMeta(res.data.page);
        setLoadError(null);
      } else {
        setAccounts([]);
        setLoadError(
          res.status === 401 || res.status === 403
            ? "Phiên đăng nhập chưa có quyền ADMIN hoặc đã hết hạn. Vui lòng đăng nhập bằng tài khoản Quản trị viên."
            : res.error
        );
      }
      setSettledQueryKey(currentQueryKey);
    }

    void fetchAccounts();

    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    currentQueryKey,
    debouncedKeyword,
    statusFilter,
    sort,
    page,
    size,
  ]);

  const triggerReload = () => {
    setReloadTick((prev) => prev + 1);
  };

  const handleResetFilters = () => {
    setKeywordInput("");
    setDebouncedKeyword("");
    setStatusFilter("");
    setSort("newest");
    setSize(10);
    setPage(0);
  };

  const handleOpenCreate = () => {
    setFormModalState({
      isOpen: true,
      mode: "create",
      account: null,
    });
  };

  const handleOpenEdit = (account: UserResponse) => {
    setFormModalState({
      isOpen: true,
      mode: "edit",
      account,
    });
  };

  const handleFormSuccess = (saved: UserResponse, mode: "create" | "edit") => {
    setFormModalState({ isOpen: false, mode: "create", account: null });
    pushToast({
      variant: "success",
      title:
        mode === "create"
          ? "Tạo tài khoản thành công"
          : "Cập nhật tài khoản thành công",
      description: `Tài khoản ${saved.name} (@${saved.username}) đã được lưu.`,
    });
    triggerReload();
  };

  const handleToggleLock = async (account: UserResponse) => {
    if (actionLoadingId !== null) return;

    const isCurrentlyLocked =
      String(account.status).toUpperCase() === "LOCKED";

    setActionLoadingId(account.id);
    const res = isCurrentlyLocked
      ? await unlockAdminAccountApi(account.id)
      : await lockAdminAccountApi(account.id);
    setActionLoadingId(null);

    if (!res.ok) {
      pushToast({
        variant: "danger",
        title: isCurrentlyLocked
          ? "Mở khóa tài khoản thất bại"
          : "Khóa tài khoản thất bại",
        description: res.error,
      });
      return;
    }

    setAccounts((prev) =>
      prev.map((item) =>
        item.id === account.id
          ? { ...item, status: isCurrentlyLocked ? "ACTIVE" : "LOCKED" }
          : item
      )
    );

    pushToast({
      variant: "success",
      title: isCurrentlyLocked
        ? "Đã mở khóa tài khoản"
        : "Đã khóa tài khoản",
      description:
        res.data.message ||
        `${account.name} (#${account.id}) hiện ở trạng thái ${
          isCurrentlyLocked ? "Hoạt động" : "Bị khóa"
        }.`,
    });
  };

  const handleRequestDelete = (account: UserResponse) => {
    setDeleteError(null);
    setDeleteTarget(account);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;

    setIsDeleting(true);
    setDeleteError(null);

    const res = await deleteAdminAccountPermanentApi(deleteTarget.id);
    setIsDeleting(false);

    if (!res.ok) {
      setDeleteError(res.error);
      pushToast({
        variant: "danger",
        title: "Xóa tài khoản thất bại",
        description: res.error,
      });
      return;
    }

    const removedName = deleteTarget.name;
    const removedId = deleteTarget.id;
    setDeleteTarget(null);

    pushToast({
      variant: "success",
      title: "Đã xóa vĩnh viễn tài khoản",
      description:
        res.data.message ||
        `Tài khoản ${removedName} (#${removedId}) đã bị xóa vĩnh viễn.`,
    });

    if (accounts.length === 1 && page > 0) {
      setPage((p) => Math.max(0, p - 1));
    } else {
      triggerReload();
    }
  };

  const hasActiveFilters =
    Boolean(debouncedKeyword) ||
    statusFilter !== "" ||
    sort !== "newest" ||
    size !== 10;

  return (
    <div className="space-y-5">
      <AdminToastStack toasts={toasts} onDismiss={dismissToast} />

      {/* Page Heading & Primary Actions */}
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            {title}
          </h1>
          <p className="max-w-2xl text-sm text-ink-2">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleOpenCreate}
          >
            <Icon icon={UserPlus} size={17} />
            <span>Thêm tài khoản</span>
          </Button>
        </div>
      </div>

      {/* Role Notice if user isn't signed in as ADMIN */}
      {!isAppLoading && !isAdminUser && (
        <Alert variant="warn" title="Yêu cầu quyền Quản trị viên (ADMIN)">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-1.5 text-xs sm:text-sm">
              <Icon icon={ShieldAlert} size={15} />
              <span>
                API <code className="font-mono">/api/admin/accounts</code> yêu cầu tài khoản có vai trò{" "}
                <strong>ADMIN</strong>.
              </span>
            </span>
            <Link
              href="/login?next=/admin/customers"
              className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-ink-inverse transition-colors hover:bg-brand-hover"
            >
              Đăng nhập tài khoản Admin
            </Link>
          </div>
        </Alert>
      )}

      {/* Filters Bar */}
      <AdminAccountFilters
        keyword={keywordInput}
        status={statusFilter}
        sort={sort}
        size={size}
        totalElements={pageMeta.totalElements}
        isLoading={isLoading}
        onKeywordChange={setKeywordInput}
        onStatusChange={(nextStatus) => {
          setStatusFilter(nextStatus);
          setPage(0);
        }}
        onSortChange={(nextSort) => {
          setSort(nextSort);
          setPage(0);
        }}
        onSizeChange={(nextSize) => {
          setSize(nextSize);
          setPage(0);
        }}
        onReset={handleResetFilters}
      />

      {/* Data Table & Pagination */}
      <AdminAccountTable
        accounts={accounts}
        pageMeta={pageMeta}
        isLoading={isLoading || isAppLoading}
        errorMessage={loadError}
        actionLoadingId={actionLoadingId}
        hasActiveFilters={hasActiveFilters}
        onRetry={triggerReload}
        onResetFilters={handleResetFilters}
        onPageChange={setPage}
        onEdit={handleOpenEdit}
        onToggleLock={handleToggleLock}
        onRequestDelete={handleRequestDelete}
      />

      {/* Shared Create / Edit Modal */}
      <AdminAccountFormModal
        isOpen={formModalState.isOpen}
        mode={formModalState.mode}
        account={formModalState.account}
        onClose={() =>
          setFormModalState({ isOpen: false, mode: "create", account: null })
        }
        onSuccess={handleFormSuccess}
      />

      {/* Permanent Delete Confirmation Modal */}
      <AdminAccountDeleteModal
        account={deleteTarget}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
