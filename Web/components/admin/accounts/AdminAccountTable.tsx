"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Loader2,
  Lock,
  Trash2,
  Unlock,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  AdminAccountRoleBadge,
  AdminAccountStatusBadge,
} from "@/components/admin/accounts/AdminAccountStatusBadge";
import { cn } from "@/lib/utils";
import type { PagedModelMetadata, UserResponse } from "@/types/admin-account";

export interface AdminAccountTableProps {
  accounts: UserResponse[];
  pageMeta: PagedModelMetadata;
  isLoading: boolean;
  errorMessage: string | null;
  actionLoadingId: number | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
  onEdit: (account: UserResponse) => void;
  onToggleLock: (account: UserResponse) => void;
  onRequestDelete: (account: UserResponse) => void;
}

function buildPageNumbers(current: number, totalPages: number): (number | "...")[] {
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

export function AdminAccountTable({
  accounts,
  pageMeta,
  isLoading,
  errorMessage,
  actionLoadingId,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onPageChange,
  onEdit,
  onToggleLock,
  onRequestDelete,
}: AdminAccountTableProps) {
  if (isLoading) {
    return (
      <div
        className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm"
        aria-busy="true"
        aria-label="Đang tải danh sách tài khoản"
      >
        <div className="border-b border-line bg-surface-subtle px-5 py-3.5">
          <Skeleton className="h-5 w-64" />
        </div>
        <div className="divide-y divide-line p-4 sm:p-5 space-y-3">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="grid grid-cols-12 items-center gap-3 pt-3 first:pt-0">
              <Skeleton className="col-span-1 h-5 w-10" />
              <Skeleton className="col-span-3 h-5 w-40" />
              <Skeleton className="col-span-3 h-5 w-44" />
              <Skeleton className="col-span-2 h-6 w-24 rounded-full" />
              <Skeleton className="col-span-3 h-8 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <ErrorState
        title="Không thể tải danh sách khách hàng"
        message={errorMessage}
        onRetry={onRetry}
      />
    );
  }

  if (accounts.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title={
          hasActiveFilters
            ? "Không tìm thấy tài khoản phù hợp"
            : "Chưa có tài khoản khách hàng nào"
        }
        description={
          hasActiveFilters
            ? "Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc trạng thái để xem tất cả tài khoản."
            : "Tài khoản khách hàng mới tạo hoặc đăng ký sẽ hiển thị tại đây."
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
      {/* Horizontal Scroll Container */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-[10] border-b border-line bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-ink-2">
            <tr>
              <th scope="col" className="px-4 py-3.5 w-[72px]">
                ID
              </th>
              <th scope="col" className="px-4 py-3.5">
                Họ tên & Tài khoản
              </th>
              <th scope="col" className="px-4 py-3.5">
                Email & Số điện thoại
              </th>
              <th scope="col" className="px-4 py-3.5">
                Ngày sinh / Giới tính
              </th>
              <th scope="col" className="px-4 py-3.5">
                Vai trò
              </th>
              <th scope="col" className="px-4 py-3.5">
                Trạng thái
              </th>
              <th scope="col" className="px-4 py-3.5">
                Ngày tạo
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Thao tác
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {accounts.map((acc, index) => {
              const isRowBusy = actionLoadingId === acc.id;
              const isLocked = String(acc.status).toUpperCase() === "LOCKED";
              const isDeleted = Boolean(acc.deletedAt);
              const isAdminRole = String(acc.role).toUpperCase() === "ADMIN";

              return (
                <tr
                  key={acc.id}
                  className={cn(
                    "transition-colors hover:bg-surface-subtle/55",
                    index % 2 === 1 && "bg-canvas/45"
                  )}
                >
                  {/* ID */}
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-ink-2">
                    #{acc.id}
                  </td>

                  {/* Name & Username */}
                  <td className="px-4 py-3.5">
                    <div className="min-w-[170px]">
                      <p className="font-semibold text-ink">{acc.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-ink-2">
                        @{acc.username}
                      </p>
                    </div>
                  </td>

                  {/* Email & Phone */}
                  <td className="px-4 py-3.5">
                    <div className="min-w-[190px]">
                      <p className="font-medium text-ink">{acc.email}</p>
                      <p className="mt-0.5 font-mono text-xs text-ink-2">
                        {acc.phone || "Chưa có SĐT"}
                      </p>
                    </div>
                  </td>

                  {/* Birthday & Gender */}
                  <td className="px-4 py-3.5 text-xs text-ink-2">
                    <p>{acc.ngaySinh || "—"}</p>
                    <p className="mt-0.5 text-ink-3">{acc.gender || "—"}</p>
                  </td>

                  {/* Role */}
                  <td className="px-4 py-3.5">
                    <AdminAccountRoleBadge role={acc.role} />
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3.5">
                    <AdminAccountStatusBadge
                      status={acc.status}
                      deletedAt={acc.deletedAt}
                    />
                  </td>

                  {/* Created At */}
                  <td className="px-4 py-3.5 text-xs text-ink-2 whitespace-nowrap">
                    {acc.timeCreateAcc || "—"}
                  </td>

                  {/* Row Actions */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(acc)}
                        disabled={isRowBusy}
                        aria-label={`Chỉnh sửa tài khoản ${acc.name}`}
                        title="Chỉnh sửa"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                      >
                        <Icon icon={Edit3} size={14} />
                        <span>Sửa</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleLock(acc)}
                        disabled={isRowBusy || isDeleted || (isAdminRole && !isLocked)}
                        aria-label={
                          isLocked
                            ? `Mở khóa tài khoản ${acc.name}`
                            : `Khóa tài khoản ${acc.name}`
                        }
                        title={
                          isAdminRole && !isLocked
                            ? "Không thể khóa tài khoản ADMIN"
                            : isLocked
                              ? "Mở khóa tài khoản"
                              : "Khóa tài khoản"
                        }
                        className={cn(
                          "inline-flex min-h-[36px] min-w-[96px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
                          isLocked
                            ? "border-success/35 bg-success-soft text-success hover:brightness-95"
                            : "border-warn/35 bg-warn-soft text-warn hover:brightness-95"
                        )}
                      >
                        {isRowBusy ? (
                          <Loader2
                            size={14}
                            className="animate-spin shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Icon icon={isLocked ? Unlock : Lock} size={14} />
                        )}
                        <span>{isLocked ? "Mở khóa" : "Khóa"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRequestDelete(acc)}
                        disabled={isRowBusy}
                        aria-label={`Xóa vĩnh viễn tài khoản ${acc.name}`}
                        title="Xóa vĩnh viễn"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-danger/35 bg-danger-soft px-2.5 py-1.5 text-xs font-medium text-danger transition-colors hover:brightness-95 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                      >
                        <Icon icon={Trash2} size={14} />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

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
          tài khoản (Trang {pageMeta.number + 1}/{Math.max(pageMeta.totalPages, 1)})
        </p>

        {pageMeta.totalPages > 1 && (
          <nav
            aria-label="Phân trang danh sách tài khoản"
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
