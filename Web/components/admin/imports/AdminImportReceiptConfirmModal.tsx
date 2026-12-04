"use client";

import React, { useEffect } from "react";
import { Archive, ArchiveRestore, CheckCircle2, X } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatVND } from "@/lib/formatters";
import { formatOrderDateTime } from "@/types/customer-order";
import { cn } from "@/lib/utils";
import {
  formatImportReceiptCode,
  isImportReceiptArchived,
  type PhieuNhapResponse,
} from "@/types/admin-import-receipt";

export type AdminImportReceiptConfirmMode = "archive" | "restore";

export interface AdminImportReceiptConfirmModalProps {
  isOpen: boolean;
  mode: AdminImportReceiptConfirmMode;
  receipt: PhieuNhapResponse | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function AdminImportReceiptConfirmModal({
  isOpen,
  mode,
  receipt,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: AdminImportReceiptConfirmModalProps) {
  useEffect(() => {
    if (!isOpen || !receipt) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, receipt, isSubmitting, onClose]);

  if (!isOpen || !receipt) return null;

  const receiptCode = formatImportReceiptCode(receipt.id);
  const archived = isImportReceiptArchived(receipt.save);

  const config = {
    archive: {
      title: "Xác nhận lưu trữ phiếu nhập",
      description:
        "Phiếu nhập sẽ được chuyển vào danh sách Phiếu nhập đã lưu trữ để giữ danh sách chính gọn gàng. Bạn có thể khôi phục bất kỳ lúc nào.",
      icon: Archive,
      iconBg: "bg-warn-soft text-warn",
      confirmLabel: "Lưu trữ phiếu",
      noticeClass: "border-line bg-canvas",
      noticeTitleClass: "text-ink",
      noticeTitle: "Phiếu nhập vẫn được giữ nguyên dữ liệu lịch sử & chứng từ.",
    },
    restore: {
      title: "Khôi phục phiếu nhập",
      description:
        "Phiếu nhập sẽ được đưa trở lại danh sách Phiếu nhập đang hoạt động chính.",
      icon: ArchiveRestore,
      iconBg: "bg-success-soft text-success",
      confirmLabel: "Khôi phục phiếu",
      noticeClass: "border-success/25 bg-success-soft/55",
      noticeTitleClass: "text-success",
      noticeTitle: "Khôi phục không làm thay đổi số liệu tồn kho hay chi tiết nhập.",
    },
  }[mode];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-import-confirm-modal-title"
      className="fixed inset-0 z-[1350] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="absolute inset-0"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                config.iconBg
              )}
            >
              <Icon icon={config.icon} size={20} />
            </div>
            <div>
              <h2
                id="admin-import-confirm-modal-title"
                className="text-base font-bold text-ink"
              >
                {config.title}
              </h2>
              <p className="text-xs text-ink-2">
                Mã phiếu:{" "}
                <span className="font-mono font-semibold text-ink">
                  {receiptCode}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại xác nhận"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div
            className={cn(
              "rounded-xl border p-3.5 text-xs leading-relaxed",
              config.noticeClass
            )}
          >
            <p className={cn("font-semibold", config.noticeTitleClass)}>
              {config.noticeTitle}
            </p>
            <p className="mt-1 text-ink-2">{config.description}</p>
          </div>

          {errorMessage && (
            <Alert variant="danger" title="Thao tác thất bại">
              {errorMessage}
            </Alert>
          )}

          {/* Receipt Summary */}
          <div className="space-y-2.5 rounded-xl border border-line bg-canvas p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Mã phiếu nhập</span>
              <span className="font-mono font-semibold text-ink">
                {receiptCode} (#{receipt.id})
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Nhà cung cấp</span>
              <span className="max-w-[220px] truncate text-right font-semibold text-ink">
                {receipt.tenNhaCungCap ||
                  (receipt.maNhaCungCap !== null
                    ? `NCC #${receipt.maNhaCungCap}`
                    : "—")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Người lập phiếu</span>
              <span className="font-medium text-ink">
                {receipt.tenNguoiTaoPhieu ||
                  (receipt.nguoiTaoPhieuNhap !== null
                    ? `NV #${receipt.nguoiTaoPhieuNhap}`
                    : "—")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Ngày lập</span>
              <span className="font-medium text-ink">
                {formatOrderDateTime(receipt.thoiGian)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Tổng giá trị</span>
              <span className="font-mono font-bold text-ink">
                {formatVND(Number(receipt.tongTien ?? 0))}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Trạng thái hiện tại</span>
              <Badge variant={archived ? "warning" : "success"} size="sm">
                {archived ? "Đã lưu trữ" : "Đang hoạt động"}
              </Badge>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto sm:min-w-[100px]"
            >
              Hủy bỏ
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              loading={isSubmitting}
              onClick={onConfirm}
              className="w-full sm:w-auto sm:min-w-[144px]"
            >
              {mode === "restore" && <Icon icon={CheckCircle2} size={16} />}
              {mode === "archive" && <Icon icon={Archive} size={16} />}
              <span>{config.confirmLabel}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
