"use client";

import React from "react";
import { RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import {
  ADMIN_ORDER_QUICK_TABS,
  ADMIN_ORDER_SORT_OPTIONS,
  ADMIN_ORDER_STATUS_OPTIONS,
  ORDER_TIME_RANGE_OPTIONS,
  type AdminOrderSortField,
  type AdminOrderViewMode,
  type OrderTimeRange,
  type SortDirection,
} from "@/types/admin-order";

export interface AdminOrderFiltersProps {
  viewMode: AdminOrderViewMode;
  codeCart: string;
  status: string;
  timeRange: OrderTimeRange | "";
  sortBy: AdminOrderSortField;
  direction: SortDirection;
  size: number;
  totalElements: number;
  isLoading: boolean;
  onCodeCartChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onTimeRangeChange: (value: OrderTimeRange | "") => void;
  onSortChange: (sortBy: AdminOrderSortField, direction: SortDirection) => void;
  onSizeChange: (size: number) => void;
  onReset: () => void;
}

export function AdminOrderFilters({
  viewMode,
  codeCart,
  status,
  timeRange,
  sortBy,
  direction,
  size,
  totalElements,
  isLoading,
  onCodeCartChange,
  onStatusChange,
  onTimeRangeChange,
  onSortChange,
  onSizeChange,
  onReset,
}: AdminOrderFiltersProps) {
  const sortValue = `${sortBy}:${direction}` as `${AdminOrderSortField}:${SortDirection}`;

  const hasFilters =
    codeCart.trim().length > 0 ||
    status !== "" ||
    timeRange !== "" ||
    sortValue !== "thoiGian:desc" ||
    size !== 10;

  const quickTabs =
    viewMode === "archived"
      ? ADMIN_ORDER_QUICK_TABS.filter((tab) =>
          ["", "4", "-1", "-3"].includes(tab.value)
        )
      : ADMIN_ORDER_QUICK_TABS;

  const statusOptions =
    viewMode === "archived"
      ? ADMIN_ORDER_STATUS_OPTIONS.filter((opt) =>
          ["", "4", "-1", "-3"].includes(opt.value)
        )
      : ADMIN_ORDER_STATUS_OPTIONS;

  return (
    <div className="space-y-3.5 rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      {/* Quick Status Pills */}
      <div
        role="group"
        aria-label="Lọc nhanh theo trạng thái đơn hàng"
        className="flex flex-wrap items-center gap-1.5"
      >
        {quickTabs.map((tab) => {
          const isSelected = status === tab.value;
          const isUrgentTab = tab.value === "-2" || tab.value === "0";
          return (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => onStatusChange(tab.value)}
              className={cn(
                "inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                isSelected
                  ? "border-brand bg-brand text-ink-inverse shadow-xs"
                  : isUrgentTab
                    ? "border-warn/35 bg-warn-soft/50 text-warn hover:bg-warn-soft"
                    : "border-line bg-canvas text-ink-2 hover:bg-surface-subtle hover:text-ink"
              )}
            >
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Filter Inputs Grid */}
      <div className="grid gap-3 md:grid-cols-12">
        {/* Search by codeCart */}
        <div className="md:col-span-4">
          <label
            htmlFor="admin-order-search"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Tìm theo mã đơn hàng
          </label>
          <div className="relative">
            <Icon
              icon={Search}
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
            />
            <input
              id="admin-order-search"
              type="text"
              value={codeCart}
              onChange={(e) => onCodeCartChange(e.target.value)}
              placeholder="Nhập mã đơn (VD: ORD...)"
              className="h-11 w-full rounded-lg border border-line bg-canvas pl-10 pr-9 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand"
            />
            {codeCart && (
              <button
                type="button"
                onClick={() => onCodeCartChange("")}
                aria-label="Xóa mã đơn tìm kiếm"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-surface-subtle hover:text-ink cursor-pointer"
              >
                <Icon icon={X} size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Status Select */}
        <div className="md:col-span-3">
          <label
            htmlFor="admin-order-status"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Trạng thái đơn hàng
          </label>
          <select
            id="admin-order-status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            {statusOptions.map((opt) => (
              <option key={opt.value || "all"} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Time Range */}
        <div className="md:col-span-2">
          <label
            htmlFor="admin-order-timerange"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Khoảng thời gian
          </label>
          <select
            id="admin-order-timerange"
            value={timeRange}
            onChange={(e) =>
              onTimeRangeChange(e.target.value as OrderTimeRange | "")
            }
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            {ORDER_TIME_RANGE_OPTIONS.map((opt) => (
              <option key={opt.value || "all"} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div className="md:col-span-2">
          <label
            htmlFor="admin-order-sort"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Sắp xếp
          </label>
          <select
            id="admin-order-sort"
            value={sortValue}
            onChange={(e) => {
              const [nextField, nextDir] = e.target.value.split(":") as [
                AdminOrderSortField,
                SortDirection,
              ];
              onSortChange(nextField, nextDir);
            }}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            {ADMIN_ORDER_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Page Size */}
        <div className="md:col-span-1">
          <label
            htmlFor="admin-order-size"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Số dòng
          </label>
          <select
            id="admin-order-size"
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Summary & Reset Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-2">
        <p>
          {isLoading ? (
            viewMode === "archived" ? (
              "Đang tải danh sách đơn hàng đã lưu trữ..."
            ) : (
              "Đang tải danh sách đơn hàng..."
            )
          ) : (
            <>
              Tổng cộng{" "}
              <span className="font-semibold text-ink">{totalElements}</span>{" "}
              {viewMode === "archived"
                ? "đơn hàng đã lưu trữ"
                : "đơn hàng đang quản lý"}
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
