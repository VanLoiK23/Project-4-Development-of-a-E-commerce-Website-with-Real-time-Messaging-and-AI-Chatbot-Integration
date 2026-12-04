"use client";

import React, { useEffect } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatVND } from "@/lib/formatters";
import type { AdminProductResponse } from "@/types/admin-product";

export interface AdminProductSoftDeleteModalProps {
  product: AdminProductResponse | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Confirmation modal before soft-deleting (`DELETE /api/admin/products/{id}`).
 */
export function AdminProductSoftDeleteModal({
  product,
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}: AdminProductSoftDeleteModalProps) {
  useEffect(() => {
    if (!product) return;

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
  }, [product, isDeleting, onCancel]);

  if (!product) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-soft-delete-product-title"
      aria-describedby="admin-soft-delete-product-desc"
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
                id="admin-soft-delete-product-title"
                className="text-base font-bold text-ink"
              >
                Chuyển sản phẩm vào thùng rác?
              </h2>
              <p className="text-xs text-ink-2">
                Mã sản phẩm:{" "}
                <span className="font-mono font-semibold">#{product.id}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Đóng hộp thoại xác nhận"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div
            id="admin-soft-delete-product-desc"
            className="rounded-xl border border-warn/30 bg-warn-soft/50 p-3.5 text-xs leading-relaxed text-ink"
          >
            <p className="font-semibold text-warn">
              Sản phẩm sẽ bị ẩn khỏi danh sách chính
            </p>
            <p className="mt-1 text-ink-2">
              Thao tác này thực hiện xóa mềm (đưa vào{" "}
              <strong>Thùng rác sản phẩm</strong>). Bạn có thể khôi phục lại
              sản phẩm bất kỳ lúc nào từ mục Thùng rác.
            </p>
          </div>

          {errorMessage && (
            <Alert variant="danger" title="Không thể xóa sản phẩm">
              {errorMessage}
            </Alert>
          )}

          {/* Product summary */}
          <div className="space-y-2 rounded-xl border border-line bg-canvas p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Tên sản phẩm</span>
              <span className="max-w-[230px] truncate font-semibold text-ink">
                {product.name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Thương hiệu</span>
              <span className="font-medium text-ink">
                {product.brand || "—"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Giá niêm yết / bán</span>
              <span className="font-semibold text-ink">
                {product.price != null ? formatVND(product.price) : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Tồn kho hiện tại</span>
              <Badge variant="info" size="sm">
                {product.stockQuantity ?? 0} máy
              </Badge>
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
              className="w-full sm:w-auto sm:min-w-[160px]"
            >
              <Icon icon={Trash2} size={16} />
              <span>Chuyển vào thùng rác</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
