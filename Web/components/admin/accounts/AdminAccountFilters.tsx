"use client";

import React from "react";
import { RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type {
  AdminAccountSort,
  AdminAccountStatus,
} from "@/types/admin-account";

export interface AdminAccountFiltersProps {
  keyword: string;
  status: AdminAccountStatus | "";
  sort: AdminAccountSort;
  size: number;
  totalElements: number;
  isLoading: boolean;
  onKeywordChange: (value: string) => void;
  onStatusChange: (value: AdminAccountStatus | "") => void;
  onSortChange: (value: AdminAccountSort) => void;
  onSizeChange: (value: number) => void;
  onReset: () => void;
}

export function AdminAccountFilters({
  keyword,
  status,
  sort,
  size,
  totalElements,
  isLoading,
  onKeywordChange,
  onStatusChange,
  onSortChange,
  onSizeChange,
  onReset,
}: AdminAccountFiltersProps) {
  const hasFilters =
    keyword.trim().length > 0 || status !== "" || sort !== "newest" || size !== 10;

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <div className="grid gap-3 md:grid-cols-12">
        {/* Keyword Search */}
        <div className="md:col-span-5">
          <label
            htmlFor="admin-account-search"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Tìm kiếm tài khoản
          </label>
          <div className="relative">
            <Icon
              icon={Search}
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
            />
            <input
              id="admin-account-search"
              type="text"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="Tìm theo họ tên, username hoặc email..."
              className="h-11 w-full rounded-lg border border-line bg-canvas pl-10 pr-9 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => onKeywordChange("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-surface-subtle hover:text-ink cursor-pointer"
              >
                <Icon icon={X} size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Status Filter */}
        <div className="md:col-span-3">
          <label
            htmlFor="admin-account-status"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Trạng thái
          </label>
          <select
            id="admin-account-status"
            value={status}
            onChange={(e) =>
              onStatusChange(e.target.value as AdminAccountStatus | "")
            }
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
            <option value="LOCKED">Đã bị khóa (LOCKED)</option>
          </select>
        </div>

        {/* Sort */}
        <div className="md:col-span-2">
          <label
            htmlFor="admin-account-sort"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Sắp xếp
          </label>
          <select
            id="admin-account-sort"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as AdminAccountSort)}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            <option value="newest">Mới nhất</option>
            <option value="oldest">Cũ nhất</option>
            <option value="name_asc">Tên A → Z</option>
            <option value="name_desc">Tên Z → A</option>
          </select>
        </div>

        {/* Page Size */}
        <div className="md:col-span-2">
          <label
            htmlFor="admin-account-size"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Hiển thị
          </label>
          <select
            id="admin-account-size"
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            <option value={10}>10 dòng / trang</option>
            <option value={20}>20 dòng / trang</option>
            <option value={50}>50 dòng / trang</option>
          </select>
        </div>
      </div>

      {/* Bottom Summary Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-2">
        <p>
          {isLoading ? (
            "Đang tải danh sách tài khoản..."
          ) : (
            <>
              Tổng cộng{" "}
              <span className="font-semibold text-ink">{totalElements}</span> tài
              khoản khách hàng
            </>
          )}
        </p>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-8 px-2.5 text-xs"
          >
            <Icon icon={RotateCcw} size={14} />
            <span>Đặt lại bộ lọc</span>
          </Button>
        )}
      </div>
    </div>
  );
}
