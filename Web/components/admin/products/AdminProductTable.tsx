"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  ArchiveRestore,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Loader2,
  PackagePlus,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCollectionLabel } from "@/lib/collections";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  parseProductImages,
  type AdminProductResponse,
  type AdminProductTrashMode,
  type PagedModelMetadata,
} from "@/types/admin-product";

export interface AdminProductTableProps {
  viewMode: Exclude<AdminProductTrashMode, "all">;
  products: AdminProductResponse[];
  pageMeta: PagedModelMetadata;
  isLoading: boolean;
  errorMessage: string | null;
  statusLoadingId: number | null;
  restoreLoadingId: number | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
  onCreateNew: () => void;
  onToggleStatus: (product: AdminProductResponse) => void;
  onOpenImport: (product: AdminProductResponse) => void;
  onViewDetail: (product: AdminProductResponse) => void;
  onEdit: (product: AdminProductResponse) => void;
  onRequestSoftDelete: (product: AdminProductResponse) => void;
  onRestore: (product: AdminProductResponse) => void;
}

function buildPageNumbers(
  current: number,
  totalPages: number
): (number | "...")[] {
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

function ProductThumbnail({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink-3">
        <Icon icon={Smartphone} size={20} />
      </div>
    );
  }

  return (
    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
      <Image
        src={src}
        alt={alt}
        fill
        sizes="48px"
        unoptimized
        className="object-contain p-1"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function AdminProductTable({
  viewMode,
  products,
  pageMeta,
  isLoading,
  errorMessage,
  statusLoadingId,
  restoreLoadingId,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onPageChange,
  onCreateNew,
  onToggleStatus,
  onOpenImport,
  onViewDetail,
  onEdit,
  onRequestSoftDelete,
  onRestore,
}: AdminProductTableProps) {
  if (isLoading) {
    return (
      <div
        className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm"
        aria-busy="true"
        aria-label="Đang tải danh sách sản phẩm"
      >
        <div className="border-b border-line bg-surface-subtle px-5 py-3.5">
          <Skeleton className="h-5 w-64" />
        </div>
        <div className="divide-y divide-line p-4 sm:p-5 space-y-3">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 items-center gap-3 pt-3 first:pt-0"
            >
              <Skeleton className="col-span-1 h-5 w-10" />
              <Skeleton className="col-span-4 h-12 w-full" />
              <Skeleton className="col-span-2 h-5 w-24" />
              <Skeleton className="col-span-2 h-5 w-28" />
              <Skeleton className="col-span-1 h-8 w-8 rounded-full" />
              <Skeleton className="col-span-2 h-8 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <ErrorState
        title={
          viewMode === "disable"
            ? "Không thể tải thùng rác sản phẩm"
            : "Không thể tải danh sách sản phẩm"
        }
        message={errorMessage}
        onRetry={onRetry}
      />
    );
  }

  if (products.length === 0) {
    if (viewMode === "disable") {
      return (
        <EmptyState
          icon={Trash2}
          title={
            hasActiveFilters
              ? "Không tìm thấy sản phẩm nào phù hợp trong thùng rác"
              : "Thùng rác sản phẩm đang trống"
          }
          description={
            hasActiveFilters
              ? "Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc."
              : "Các sản phẩm bị xóa mềm sẽ nằm tại đây và có thể khôi phục bất kỳ lúc nào."
          }
          actionLabel={hasActiveFilters ? "Đặt lại bộ lọc" : undefined}
          onAction={hasActiveFilters ? onResetFilters : undefined}
        />
      );
    }

    return (
      <EmptyState
        icon={Smartphone}
        title={
          hasActiveFilters
            ? "Không tìm thấy sản phẩm phù hợp"
            : "Chưa có sản phẩm nào"
        }
        description={
          hasActiveFilters
            ? "Thử thay đổi từ khóa hoặc đặt lại bộ lọc để xem toàn bộ sản phẩm."
            : "Tạo sản phẩm điện thoại mới để bắt đầu quản lý kho và bán hàng."
        }
        actionLabel={hasActiveFilters ? "Đặt lại bộ lọc" : "Thêm sản phẩm"}
        onAction={hasActiveFilters ? onResetFilters : onCreateNew}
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
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-[10] border-b border-line bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-ink-2">
            <tr>
              <th scope="col" className="w-[70px] px-4 py-3.5">
                ID
              </th>
              <th scope="col" className="px-4 py-3.5">
                Sản phẩm
              </th>
              <th scope="col" className="px-4 py-3.5">
                Thương hiệu & Kho
              </th>
              <th scope="col" className="px-4 py-3.5">
                Giá bán
              </th>
              <th scope="col" className="px-4 py-3.5 text-center">
                Tồn kho / Đã bán
              </th>
              <th scope="col" className="w-[120px] px-4 py-3.5 text-center">
                Trạng thái
              </th>
              <th scope="col" className="w-[210px] px-4 py-3.5 text-right">
                Hành động
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {products.map((product) => {
              const images = parseProductImages(product.hinhAnh, product.image);
              const thumbUrl = images[0] ?? null;
              const isSelling = product.status === 1;
              const isStatusLoading = statusLoadingId === product.id;
              const isRestoreLoading = restoreLoadingId === product.id;
              const stockQty = product.stockQuantity ?? 0;
              const soldQty = product.soldCount ?? 0;
              const variantCount = product.variants?.length ?? 0;
              const hasSale =
                product.originalPrice != null &&
                product.price != null &&
                product.originalPrice > product.price;

              return (
                <tr
                  key={product.id}
                  className="transition-colors hover:bg-canvas/70"
                >
                  {/* ID */}
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-ink-2">
                    #{product.id}
                  </td>

                  {/* Product info + Thumbnail */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <ProductThumbnail src={thumbUrl} alt={product.name} />
                      <div className="min-w-0 max-w-[300px]">
                        <button
                          type="button"
                          onClick={() => onViewDetail(product)}
                          className="truncate block w-full text-left font-semibold text-ink hover:underline cursor-pointer"
                          title={product.name}
                        >
                          {product.name}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-ink-3">
                            {variantCount} phiên bản
                          </span>
                          {product.collections &&
                            product.collections.slice(0, 2).map((col) => (
                              <Badge key={col} variant="default" size="sm">
                                {getCollectionLabel(col)}
                              </Badge>
                            ))}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Brand, origin & warehouse */}
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-ink">
                      {product.brand || "Chưa phân loại"}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-2">
                      {product.tenKhuVucKho || "Chưa gán kho"}
                      {product.tenXuatXu ? ` • ${product.tenXuatXu}` : ""}
                    </p>
                  </td>

                  {/* Price */}
                  <td className="px-4 py-3.5">
                    {product.price != null ? (
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-ink tabular-nums">
                            {formatVND(product.price)}
                          </span>
                          {hasSale && product.discountPercent ? (
                            <Badge variant="sale" size="sm">
                              -{product.discountPercent}%
                            </Badge>
                          ) : null}
                        </div>
                        {hasSale && product.originalPrice != null && (
                          <p className="text-xs text-ink-3 line-through tabular-nums">
                            {formatVND(product.originalPrice)}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-ink-3">Chưa có giá</span>
                    )}
                  </td>

                  {/* Read-only stock & sold count */}
                  <td className="px-4 py-3.5 text-center">
                    <div className="inline-flex flex-col items-center gap-1">
                      <Badge
                        variant={stockQty > 0 ? "info" : "warning"}
                        size="sm"
                      >
                        Kho: {stockQty}
                      </Badge>
                      <span className="text-xs text-ink-2 tabular-nums">
                        Đã bán: {soldQty}
                      </span>
                    </div>
                  </td>

                  {/* Status Column: Tick xanh (1) / X đỏ (0) */}
                  <td className="px-4 py-3.5 text-center">
                    {viewMode === "active" ? (
                      <button
                        type="button"
                        onClick={() => onToggleStatus(product)}
                        disabled={isStatusLoading || statusLoadingId !== null}
                        title={
                          isSelling
                            ? "Đang bán — Bấm để chuyển sang ngừng bán"
                            : "Ngừng bán — Bấm để chuyển sang đang bán"
                        }
                        aria-label={
                          isSelling
                            ? `Đang bán (${product.name}) — Bấm để chuyển sang ngừng bán`
                            : `Ngừng bán (${product.name}) — Bấm để chuyển sang đang bán`
                        }
                        className={cn(
                          "inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
                          isSelling
                            ? "border-success/35 bg-success-soft text-success hover:bg-success hover:text-ink-inverse"
                            : "border-danger/35 bg-danger-soft text-danger hover:bg-danger hover:text-ink-inverse"
                        )}
                      >
                        {isStatusLoading ? (
                          <Icon
                            icon={Loader2}
                            size={17}
                            className="animate-spin"
                          />
                        ) : (
                          <Icon icon={isSelling ? Check : X} size={17} />
                        )}
                      </button>
                    ) : (
                      <Badge
                        variant={isSelling ? "success" : "danger"}
                        size="sm"
                      >
                        {isSelling ? "Đang bán" : "Ngừng bán"}
                      </Badge>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3.5 text-right">
                    {viewMode === "active" ? (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenImport(product)}
                          title="Nhập hàng cho sản phẩm này"
                          aria-label={`Nhập hàng cho ${product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-canvas text-info transition-colors hover:bg-info-soft cursor-pointer"
                        >
                          <Icon icon={PackagePlus} size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onViewDetail(product)}
                          title="Xem chi tiết sản phẩm"
                          aria-label={`Xem chi tiết ${product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 transition-colors hover:bg-surface-subtle hover:text-ink cursor-pointer"
                        >
                          <Icon icon={Eye} size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onEdit(product)}
                          title="Chỉnh sửa sản phẩm"
                          aria-label={`Chỉnh sửa ${product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 transition-colors hover:bg-surface-subtle hover:text-ink cursor-pointer"
                        >
                          <Icon icon={Edit3} size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onRequestSoftDelete(product)}
                          title="Chuyển sản phẩm vào thùng rác"
                          aria-label={`Xóa mềm ${product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-danger/25 bg-danger-soft/50 text-danger transition-colors hover:bg-danger-soft cursor-pointer"
                        >
                          <Icon icon={Trash2} size={16} />
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewDetail(product)}
                          title="Xem chi tiết sản phẩm"
                          aria-label={`Xem chi tiết ${product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 transition-colors hover:bg-surface-subtle hover:text-ink cursor-pointer"
                        >
                          <Icon icon={Eye} size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onRestore(product)}
                          disabled={
                            isRestoreLoading || restoreLoadingId !== null
                          }
                          title="Khôi phục sản phẩm về danh sách bán"
                          aria-label={`Khôi phục ${product.name}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-success/35 bg-success-soft px-3 text-xs font-semibold text-success transition-colors hover:bg-success hover:text-ink-inverse disabled:opacity-60 cursor-pointer"
                        >
                          <Icon
                            icon={isRestoreLoading ? Loader2 : ArchiveRestore}
                            size={15}
                            className={
                              isRestoreLoading ? "animate-spin" : undefined
                            }
                          />
                          <span>Khôi phục</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3.5 sm:flex-row sm:px-5">
        <p className="text-xs text-ink-2">
          Hiển thị{" "}
          <span className="font-semibold text-ink">
            {startItem}–{endItem}
          </span>{" "}
          trên tổng{" "}
          <span className="font-semibold text-ink">
            {pageMeta.totalElements}
          </span>{" "}
          sản phẩm
        </p>

        {pageMeta.totalPages > 1 && (
          <nav
            aria-label="Phân trang danh sách sản phẩm"
            className="flex items-center gap-1"
          >
            <button
              type="button"
              disabled={pageMeta.number <= 0}
              onClick={() => onPageChange(pageMeta.number - 1)}
              aria-label="Trang trước"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 transition-colors hover:bg-surface-subtle disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <Icon icon={ChevronLeft} size={16} />
            </button>

            {pageNumbers.map((item, idx) =>
              item === "..." ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 text-xs text-ink-3 select-none"
                >
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={item === pageMeta.number ? "page" : undefined}
                  className={cn(
                    "flex h-9 min-w-[36px] items-center justify-center rounded-lg border px-2 text-xs font-semibold transition-colors cursor-pointer",
                    item === pageMeta.number
                      ? "border-brand bg-brand text-ink-inverse"
                      : "border-line bg-canvas text-ink-2 hover:bg-surface-subtle hover:text-ink"
                  )}
                >
                  {item + 1}
                </button>
              )
            )}

            <button
              type="button"
              disabled={pageMeta.number >= pageMeta.totalPages - 1}
              onClick={() => onPageChange(pageMeta.number + 1)}
              aria-label="Trang sau"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-canvas text-ink-2 transition-colors hover:bg-surface-subtle disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <Icon icon={ChevronRight} size={16} />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
