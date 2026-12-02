"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatVND } from "@/lib/formatters";
import { formatCartItemVariant, type CartItemResponse } from "@/types/cart";

export type CartConfirmTarget =
  | { type: "item"; item: CartItemResponse }
  | { type: "clear"; itemCount: number };

export interface CartConfirmModalProps {
  target: CartConfirmTarget | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Accessible confirmation modal shown before removing a cart item
 * (via Delete button or decrementing quantity to 0) or clearing all items.
 */
export function CartConfirmModal({
  target,
  isSubmitting,
  onCancel,
  onConfirm,
}: CartConfirmModalProps) {
  useEffect(() => {
    if (!target) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [target, isSubmitting, onCancel]);

  if (!target) return null;

  const isClear = target.type === "clear";
  const title = isClear
    ? "Xác nhận xóa toàn bộ giỏ hàng"
    : "Xác nhận xóa sản phẩm";
  const message = isClear
    ? "Bạn có chắc muốn xóa toàn bộ sản phẩm khỏi giỏ hàng?"
    : "Bạn có chắc muốn xóa sản phẩm này khỏi giỏ hàng?";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-confirm-modal-title"
      aria-describedby="cart-confirm-modal-desc"
      className="fixed inset-0 z-[1300] flex items-center justify-center p-4 bg-ink/45 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="absolute inset-0"
        onClick={() => !isSubmitting && onCancel()}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-line bg-surface shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
              <Icon icon={AlertTriangle} size={20} />
            </div>
            <div>
              <h2
                id="cart-confirm-modal-title"
                className="text-base font-bold text-ink"
              >
                {title}
              </h2>
              {isClear && (
                <p className="text-xs text-ink-2">
                  {target.itemCount} dòng sản phẩm trong giỏ
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại xác nhận"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p id="cart-confirm-modal-desc" className="text-sm text-ink-2 leading-relaxed">
            {message}
          </p>

          {target.type === "item" && (
            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-subtle/60 p-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
                <Image
                  src={target.item.image || "/images/placeholder-phone.webp"}
                  alt={target.item.productName || "Sản phẩm"}
                  fill
                  sizes="56px"
                  className="object-contain p-1.5"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  {target.item.productName || "Sản phẩm"}
                </p>
                <p className="truncate text-xs text-ink-2">
                  {formatCartItemVariant(target.item)} · SL: {target.item.soluong}
                </p>
                <p className="mt-0.5 text-xs font-bold text-ink">
                  {formatVND(
                    target.item.subtotal ??
                      (target.item.price ?? 0) * target.item.soluong
                  )}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onCancel}
              disabled={isSubmitting}
              className="w-full sm:w-auto min-w-[100px]"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              loading={isSubmitting}
              onClick={onConfirm}
              className="w-full sm:w-auto min-w-[132px]"
            >
              Xác nhận xóa
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
