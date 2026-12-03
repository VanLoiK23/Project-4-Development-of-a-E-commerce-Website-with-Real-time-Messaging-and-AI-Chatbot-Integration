"use client";

import React, { useEffect } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import {
  AdminAccountRoleBadge,
  AdminAccountStatusBadge,
} from "@/components/admin/accounts/AdminAccountStatusBadge";
import type { UserResponse } from "@/types/admin-account";

export interface AdminAccountDeleteModalProps {
  account: UserResponse | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Confirmation modal before permanent deletion (`DELETE /api/admin/accounts/{id}/permanent`).
 */
export function AdminAccountDeleteModal({
  account,
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}: AdminAccountDeleteModalProps) {
  useEffect(() => {
    if (!account) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [account, isDeleting, onCancel]);

  if (!account) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-delete-account-title"
      aria-describedby="admin-delete-account-desc"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-xs"
    >
      <div
        className="absolute inset-0"
        onClick={() => !isDeleting && onCancel()}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
              <Icon icon={AlertTriangle} size={20} />
            </div>
            <div>
              <h2
                id="admin-delete-account-title"
                className="text-base font-bold text-ink"
              >
                Xác nhận xóa vĩnh viễn tài khoản
              </h2>
              <p className="text-xs text-ink-2">
                Mã tài khoản: <span className="font-mono font-semibold">#{account.id}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Đóng hộp thoại xác nhận xóa"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div
            id="admin-delete-account-desc"
            className="rounded-xl border border-danger/25 bg-danger-soft/60 p-3.5 text-xs leading-relaxed text-ink"
          >
            <p className="font-semibold text-danger">
              Cảnh báo: Thao tác xóa vĩnh viễn không thể hoàn tác!
            </p>
            <p className="mt-1 text-ink-2">
              Toàn bộ dữ liệu liên quan đến tài khoản này sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể khôi phục sau khi xác nhận.
            </p>
          </div>

          {errorMessage && (
            <Alert variant="danger" title="Không thể xóa tài khoản">
              {errorMessage}
            </Alert>
          )}

          {/* Selected account details */}
          <div className="space-y-2 rounded-xl border border-line bg-canvas p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Họ và tên</span>
              <span className="font-semibold text-ink">{account.name}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Username</span>
              <span className="font-mono text-ink">@{account.username}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Email</span>
              <span className="truncate font-medium text-ink">{account.email}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Số điện thoại</span>
              <span className="font-mono text-ink">{account.phone || "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-ink-2">Vai trò & Trạng thái</span>
              <div className="flex items-center gap-1.5">
                <AdminAccountRoleBadge role={account.role} />
                <AdminAccountStatusBadge
                  status={account.status}
                  deletedAt={account.deletedAt}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onCancel}
              disabled={isDeleting}
              className="w-full sm:w-auto sm:min-w-[100px]"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              loading={isDeleting}
              onClick={onConfirm}
              className="w-full sm:w-auto sm:min-w-[144px]"
            >
              <Icon icon={Trash2} size={16} />
              <span>Xác nhận xóa</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
