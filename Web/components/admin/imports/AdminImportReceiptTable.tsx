"use client";

import React from "react";
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileDown,
  FileInput,
  Loader2,
  MapPin,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatVND } from "@/lib/formatters";
import { formatOrderDateTime } from "@/types/customer-order";
import { cn } from "@/lib/utils";
import {
  formatImportReceiptCode,
  isImportReceiptArchived,
  type AdminImportReceiptViewMode,
  type PagedModelMetadata,
  type PhieuNhapResponse,
} from "@/types/admin-import-receipt";

export interface AdminImportReceiptTableProps {
  viewMode: AdminImportReceiptViewMode;
  receipts: PhieuNhapResponse[];
  pageMeta: PagedModelMetadata;
  isLoading: boolean;
  errorMessage: string | null;
  actionLoadingId: number | null;
  exportingReceiptId: number | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
  onViewDetail: (receiptId: number) => void;
  onRequestArchive: (receipt: PhieuNhapResponse) => void;
  onRequestRestore: (receipt: PhieuNhapResponse) => void;
  onExportWord: (receipt: PhieuNhapResponse) => void;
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

export function AdminImportReceiptTable({
  viewMode,
  receipts,
  pageMeta,
  isLoading,
  errorMessage,
  actionLoadingId,
  exportingReceiptId,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onPageChange,
  onViewDetail,
  onRequestArchive,
  onRequestRestore,
  onExportWord,
}: AdminImportReceiptTableProps) {
  if (isLoading) {
    return (
      <div
        className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm"
        aria-busy="true"
        aria-label="Đang tải danh sách phiếu nhập"
      >
        <div className="border-b border-line bg-surface-subtle px-5 py-3.5">
          <Skeleton className="h-5 w-64" />
        </div>
        <div className="divide-y divide-line space-y-3 p-4 sm:p-5">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 items-center gap-3 pt-3 first:pt-0"
            >
              <Skeleton className="col-span-2 h-5 w-24" />
              <Skeleton className="col-span-3 h-5 w-40" />
              <Skeleton className="col-span-2 h-5 w-28" />
              <Skeleton className="col-span-2 h-5 w-24" />
              <Skeleton className="col-span-1 h-5 w-14" />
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
          viewMode === "archived"
            ? "Không thể tải phiếu nhập đã lưu trữ"
            : "Không thể tải danh sách phiếu nhập"
        }
        message={errorMessage}
        onRetry={onRetry}
      />
    );
  }

  if (receipts.length === 0) {
    return (
      <EmptyState
        icon={viewMode === "archived" ? Archive : FileInput}
        title={
          hasActiveFilters
            ? "Không tìm thấy phiếu nhập phù hợp"
            : viewMode === "archived"
              ? "Chưa có phiếu nhập nào được lưu trữ"
              : "Chưa có phiếu nhập nào"
        }
        description={
          hasActiveFilters
            ? "Thử thay đổi khoảng thời gian hoặc đặt lại bộ lọc để xem thêm phiếu nhập."
            : viewMode === "archived"
              ? "Các phiếu nhập đã lưu trữ sẽ xuất hiện tại đây để tra cứu hoặc khôi phục."
              : "Các phiếu nhập kho mới tạo sẽ được hiển thị tại đây."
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
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-[10] border-b border-line bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-ink-2">
            <tr>
              <th scope="col" className="px-4 py-3.5">
                Mã phiếu nhập
              </th>
              <th scope="col" className="px-4 py-3.5">
                Nhà cung cấp
              </th>
              <th scope="col" className="px-4 py-3.5">
                Người tạo phiếu
              </th>
              <th scope="col" className="px-4 py-3.5">
                Ngày lập
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Tổng SL
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Tổng tiền
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Thao tác
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {receipts.map((receipt, index) => {
              const receiptCode = formatImportReceiptCode(receipt.id);
              const isRowBusy = actionLoadingId === receipt.id;
              const isExporting = exportingReceiptId === receipt.id;
              const archived = isImportReceiptArchived(receipt.save);

              return (
                <tr
                  key={receipt.id}
                  className={cn(
                    "transition-colors hover:bg-surface-subtle/55",
                    index % 2 === 1 && "bg-canvas/45"
                  )}
                >
                  {/* Receipt Code */}
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onViewDetail(receipt.id)}
                      className="inline-flex items-center gap-1.5 text-left font-mono text-sm font-bold text-ink hover:text-tech hover:underline cursor-pointer"
                      title="Xem chi tiết phiếu nhập"
                    >
                      <span>{receiptCode}</span>
                    </button>
                    <p className="mt-0.5 font-mono text-xs text-ink-3">
                      #{receipt.id}
                    </p>
                  </td>

                  {/* Supplier */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="max-w-[260px] space-y-0.5">
                      <p className="truncate font-semibold text-ink">
                        {receipt.tenNhaCungCap ||
                          (receipt.maNhaCungCap !== null
                            ? `Nhà cung cấp #${receipt.maNhaCungCap}`
                            : "Chưa xác định")}
                      </p>
                      {receipt.diaChiNhaCungCap && (
                        <p
                          title={receipt.diaChiNhaCungCap}
                          className="flex items-center gap-1 truncate text-xs text-ink-2"
                        >
                          <Icon
                            icon={MapPin}
                            size={12}
                            className="shrink-0 text-ink-3"
                          />
                          <span className="truncate">
                            {receipt.diaChiNhaCungCap}
                          </span>
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Creator */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="space-y-0.5">
                      <p className="flex items-center gap-1.5 font-medium text-ink">
                        <Icon
                          icon={UserCheck}
                          size={14}
                          className="shrink-0 text-ink-3"
                        />
                        <span>
                          {receipt.tenNguoiTaoPhieu ||
                            (receipt.nguoiTaoPhieuNhap !== null
                              ? `Nhân viên #${receipt.nguoiTaoPhieuNhap}`
                              : "Chưa rõ")}
                        </span>
                      </p>
                      {receipt.nguoiTaoPhieuNhap !== null && (
                        <p className="font-mono text-xs text-ink-3">
                          Mã NV: {receipt.nguoiTaoPhieuNhap}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Created Date */}
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <p className="text-xs font-medium text-ink">
                      {formatOrderDateTime(receipt.thoiGian)}
                    </p>
                  </td>

                  {/* Total Quantity */}
                  <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                    <span className="inline-flex min-w-[36px] items-center justify-center rounded-md border border-line bg-canvas px-2 py-0.5 font-mono text-xs font-semibold text-ink tabular-nums">
                      {receipt.tongSoLuong ?? 0}
                    </span>
                  </td>

                  {/* Total Amount */}
                  <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                    <p className="font-mono text-sm font-bold text-ink tabular-nums">
                      {formatVND(Number(receipt.tongTien ?? 0))}
                    </p>
                  </td>

                  {/* Row Actions */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDetail(receipt.id)}
                        aria-label={`Xem chi tiết phiếu nhập ${receiptCode}`}
                        title="Xem chi tiết phiếu nhập"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle cursor-pointer"
                      >
                        <Icon icon={Eye} size={14} />
                        <span className="hidden xl:inline">Chi tiết</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onExportWord(receipt)}
                        disabled={isExporting}
                        aria-label={`Xuất file Word phiếu nhập ${receiptCode}`}
                        title="Xuất phiếu nhập Word (.doc)"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-tech/35 bg-tech-soft px-2.5 py-1.5 text-xs font-medium text-tech transition-colors hover:brightness-95 disabled:pointer-events-none disabled:opacity-55 cursor-pointer"
                      >
                        {isExporting ? (
                          <Loader2
                            size={14}
                            className="animate-spin shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Icon icon={FileDown} size={14} />
                        )}
                        <span className="hidden xl:inline">
                          {isExporting ? "Đang xuất..." : "Xuất Word"}
                        </span>
                      </button>

                      {viewMode === "active" ? (
                        <button
                          type="button"
                          onClick={() => onRequestArchive(receipt)}
                          disabled={isRowBusy}
                          aria-label={`Lưu trữ phiếu nhập ${receiptCode}`}
                          title="Lưu trữ phiếu nhập"
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:bg-surface-subtle hover:text-ink disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
                        >
                          {isRowBusy ? (
                            <Loader2
                              size={14}
                              className="animate-spin shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Icon icon={Archive} size={14} />
                          )}
                          <span className="hidden xl:inline">Lưu trữ</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRequestRestore(receipt)}
                          disabled={isRowBusy}
                          aria-label={`Khôi phục phiếu nhập ${receiptCode}`}
                          title="Khôi phục phiếu nhập về danh sách chính"
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-success/35 bg-success-soft px-2.5 py-1.5 text-xs font-medium text-success transition-colors hover:brightness-95 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                        >
                          {isRowBusy ? (
                            <Loader2
                              size={14}
                              className="animate-spin shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Icon icon={ArchiveRestore} size={14} />
                          )}
                          <span>Khôi phục</span>
                        </button>
                      )}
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
          phiếu nhập (Trang {pageMeta.number + 1}/
          {Math.max(pageMeta.totalPages, 1)})
        </p>

        {pageMeta.totalPages > 1 && (
          <nav
            aria-label="Phân trang danh sách phiếu nhập"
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
