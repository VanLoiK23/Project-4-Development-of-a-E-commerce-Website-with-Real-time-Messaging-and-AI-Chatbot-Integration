"use client";

import React from "react";
import { RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import {
  ADMIN_PRODUCT_SORT_OPTIONS,
  type AdminProductSort,
  type AdminProductTrashMode,
} from "@/types/admin-product";

export interface AdminProductFiltersProps {
  viewMode: Exclude<AdminProductTrashMode, "all">;
  keyword: string;
  status: string;
  inStock: string;
  sort: AdminProductSort;
  size: number;
  totalElements: number;
  isLoading: boolean;
  onKeywordChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onInStockChange: (value: string) => void;
  onSortChange: (value: AdminProductSort) => void;
  onSizeChange: (size: number) => void;
  onReset: () => void;
}

const STATUS_QUICK_TABS: { value: string; label: string }[] = [
  { value: "", label: "Tất cả" },
  { value: "1", label: "Đang bán" },
  { value: "0", label: "Ngừng bán" },
];

export function AdminProductFilters({
  viewMode,
  keyword,
  status,
  inStock,
  sort,
  size,
  totalElements,
  isLoading,
  onKeywordChange,
  onStatusChange,
  onInStockChange,
  onSortChange,
  onSizeChange,
  onReset,
}: AdminProductFiltersProps) {
  const hasFilters =
    keyword.trim().length > 0 ||
    status !== "" ||
    inStock !== "" ||
    sort !== "newest" ||
    size !== 10;

  return (
    <div className="space-y-3.5 rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      {/* Quick Status Filter Pills */}
      <div
        role="group"
        aria-label="Lọc nhanh theo trạng thái bán"
        className="flex flex-wrap items-center gap-1.5"
      >
        {STATUS_QUICK_TABS.map((tab) => {
          const isSelected = status === tab.value;
          return (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => onStatusChange(tab.value)}
              className={cn(
                "inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                isSelected
                  ? "border-brand bg-brand text-ink-inverse shadow-xs"
                  : "border-line bg-canvas text-ink-2 hover:bg-surface-subtle hover:text-ink"
              )}
            >
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Filter Inputs */}
      <div className="grid gap-3 md:grid-cols-12">
        {/* Keyword search (tên sản phẩm hoặc thương hiệu) */}
        <div className="md:col-span-5">
          <label
            htmlFor="admin-product-search"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Tìm kiếm sản phẩm / thương hiệu
          </label>
          <div className="relative">
            <Icon
              icon={Search}
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
            />
            <input
              id="admin-product-search"
              type="text"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="Nhập tên sản phẩm hoặc thương hiệu..."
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

        {/* Status Select */}
        <div className="md:col-span-2">
          <label
            htmlFor="admin-product-status"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Trạng thái bán
          </label>
          <select
            id="admin-product-status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            <option value="">Tất cả</option>
            <option value="1">Đang bán</option>
            <option value="0">Ngừng bán</option>
          </select>
        </div>

        {/* Stock Filter */}
        <div className="md:col-span-2">
          <label
            htmlFor="admin-product-stock"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Tình trạng kho
          </label>
          <select
            id="admin-product-stock"
            value={inStock}
            onChange={(e) => onInStockChange(e.target.value)}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            <option value="">Tất cả</option>
            <option value="true">Còn hàng</option>
            <option value="false">Hết hàng</option>
          </select>
        </div>

        {/* Sort */}
        <div className="md:col-span-2">
          <label
            htmlFor="admin-product-sort"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Sắp xếp
          </label>
          <select
            id="admin-product-sort"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as AdminProductSort)}
            className="h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand cursor-pointer"
          >
            {ADMIN_PRODUCT_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Page size */}
        <div className="md:col-span-1">
          <label
            htmlFor="admin-product-size"
            className="mb-1.5 block text-xs font-semibold text-ink-2"
          >
            Số dòng
          </label>
          <select
            id="admin-product-size"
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
            viewMode === "disable" ? (
              "Đang tải danh sách sản phẩm trong thùng rác..."
            ) : (
              "Đang tải danh sách sản phẩm..."
            )
          ) : (
            <>
              Tổng cộng{" "}
              <span className="font-semibold text-ink">{totalElements}</span>{" "}
              {viewMode === "disable"
                ? "sản phẩm trong thùng rác"
                : "sản phẩm đang quản lý"}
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
