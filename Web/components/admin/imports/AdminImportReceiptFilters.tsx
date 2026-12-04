"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import {
  IMPORT_RECEIPT_SORT_OPTIONS,
  IMPORT_RECEIPT_TIME_RANGE_OPTIONS,
  type AdminImportReceiptViewMode,
  type ImportReceiptSortField,
  type ImportReceiptTimeRange,
  type SortDirection,
} from "@/types/admin-import-receipt";

export interface AdminImportReceiptFiltersProps {
  viewMode: AdminImportReceiptViewMode;
  timeRange: ImportReceiptTimeRange | "";
  sortBy: ImportReceiptSortField;
  direction: SortDirection;
  size: number;
  totalElements: number;
  isLoading: boolean;
  onTimeRangeChange: (value: ImportReceiptTimeRange | "") => void;
  onSortChange: (sortBy: ImportReceiptSortField, direction: SortDirection) => void;
  onSizeChange: (size: number) => void;
  onReset: () => void;
}

export function AdminImportReceiptFilters({
  viewMode,
  timeRange,
  sortBy,
  direction,
  size,
  totalElements,
  isLoading,
  onTimeRangeChange,
  onSortChange,
  onSizeChange,
  onReset,
}: AdminImportReceiptFiltersProps) {
  const sortValue =
    `${sortBy}:${direction}` as `${ImportReceiptSortField}:${SortDirection}`;

  const hasFilters =
    timeRange !== "" || sortValue !== "thoiGian:desc" || size !== 10;

  return (
    <div className="space-y-3.5 rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      {/* Quick Time Range Pills */}
      <div
        role="group"
        aria-label="Lọc nhanh theo khoảng thời gian"
        className="flex flex-wrap items-center gap-1.5"
      >
        {IMPORT_RECEIPT_TIME_RANGE_OPTIONS.map((opt) => {
          const isSelected = timeRange === opt.value;
          return (
            <button
              key={opt.value || "all"}
              type="button"
              onClick={() => onTimeRangeChange(opt.value)}
              className={cn(
                "inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                isSelected
                  ? "border-brand bg-brand text-ink-inverse shadow-xs"
                  : "border-line bg-canvas text-ink-2 hover:bg-surface-subtle hover:text-ink"
              )}
            >
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filter Controls */}
      <div className="grid gap-3 sm:grid-cols-12">
        {/* Time Range Select */}
        <div className="sm:col-span-5 md:col-span-4">
          <label
            htmlFor="admin-import-timerange"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Khoảng thời gian lập phiếu
          </label>
          <select
            id="admin-import-timerange"
            value={timeRange}
            onChange={(e) =>
              onTimeRangeChange(e.target.value as ImportReceiptTimeRange | "")
            }
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            {IMPORT_RECEIPT_TIME_RANGE_OPTIONS.map((opt) => (
              <option key={opt.value || "all"} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div className="sm:col-span-5 md:col-span-5">
          <label
            htmlFor="admin-import-sort"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Sắp xếp danh sách
          </label>
          <select
            id="admin-import-sort"
            value={sortValue}
            onChange={(e) => {
              const [nextField, nextDir] = e.target.value.split(":") as [
                ImportReceiptSortField,
                SortDirection,
              ];
              onSortChange(nextField, nextDir);
            }}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            {IMPORT_RECEIPT_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Page Size */}
        <div className="sm:col-span-2 md:col-span-3">
          <label
            htmlFor="admin-import-size"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Số dòng / trang
          </label>
          <select
            id="admin-import-size"
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            <option value={10}>10 dòng</option>
            <option value={20}>20 dòng</option>
            <option value={50}>50 dòng</option>
          </select>
        </div>
      </div>

      {/* Summary & Reset Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-2">
        <p>
          {isLoading ? (
            viewMode === "archived" ? (
              "Đang tải danh sách phiếu nhập đã lưu trữ..."
            ) : (
              "Đang tải danh sách phiếu nhập..."
            )
          ) : (
            <>
              Tổng cộng{" "}
              <span className="font-semibold text-ink">{totalElements}</span>{" "}
              {viewMode === "archived"
                ? "phiếu nhập đã lưu trữ"
                : "phiếu nhập đang hoạt động"}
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
