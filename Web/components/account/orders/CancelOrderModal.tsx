"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Alert } from "@/components/ui/Alert";
import { cancelCustomerOrderApi } from "@/api/customer-orders";
import {
  CANCEL_REASON_SUGGESTIONS,
  type CustomerOrderSummary,
} from "@/types/customer-order";
import { cn } from "@/lib/utils";

export interface CancelOrderModalProps {
  isOpen: boolean;
  order: CustomerOrderSummary | null;
  onClose: () => void;
  onSuccess: (updatedOrder: CustomerOrderSummary) => void;
}

export function CancelOrderModal({
  isOpen,
  order,
  onClose,
  onSuccess,
}: CancelOrderModalProps) {
  if (!isOpen || !order) return null;

  return (
    <CancelOrderModalContent
      key={order.id}
      order={order}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

interface CancelOrderModalContentProps {
  order: CustomerOrderSummary;
  onClose: () => void;
  onSuccess: (updatedOrder: CustomerOrderSummary) => void;
}

function CancelOrderModalContent({
  order,
  onClose,
  onSuccess,
}: CancelOrderModalContentProps) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmed = reason.trim();
    if (!trimmed) {
      setError("Vui lòng chọn hoặc nhập lý do hủy đơn hàng.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = await cancelCustomerOrderApi(order.id, trimmed);
    setIsSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onSuccess(res.data);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-order-modal-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center p-4 bg-ink/45 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="absolute inset-0"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-line bg-surface shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
              <Icon icon={AlertTriangle} size={20} />
            </div>
            <div>
              <h2
                id="cancel-order-modal-title"
                className="text-base font-bold text-ink sm:text-lg"
              >
                Xác nhận hủy đơn hàng
              </h2>
              <p className="text-xs text-ink-2">
                Mã đơn:{" "}
                <span className="font-mono font-semibold text-ink">
                  {order.codeCart}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại hủy đơn"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-lg border border-warn/25 bg-warn-soft/50 px-3.5 py-2.5 text-xs leading-5 text-ink">
            Yêu cầu hủy đơn chỉ áp dụng khi đơn ở trạng thái{" "}
            <span className="font-semibold">Chờ xác nhận</span>. Sau khi gửi,
            đơn hàng sẽ chuyển sang trạng thái chờ cửa hàng xử lý hủy.
          </div>

          {error && (
            <Alert variant="danger" title="Không thể hủy đơn">
              {error}
            </Alert>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
              Chọn nhanh lý do
            </p>
            <div className="flex flex-wrap gap-2">
              {CANCEL_REASON_SUGGESTIONS.map((suggestion) => {
                const selected = reason.trim() === suggestion;
                return (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setReason(suggestion);
                      if (error) setError(null);
                    }}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer",
                      selected
                        ? "border-brand bg-brand text-ink-inverse"
                        : "border-line bg-canvas text-ink-2 hover:bg-surface-subtle hover:text-ink"
                    )}
                  >
                    {suggestion}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cancel-order-reason"
              className="block text-sm font-medium text-ink"
            >
              Lý do hủy đơn <span className="text-danger">*</span>
            </label>
            <textarea
              id="cancel-order-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              disabled={isSubmitting}
              placeholder="Nhập lý do bạn muốn hủy đơn hàng này..."
              maxLength={500}
              className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
            />
            <p className="text-right text-[11px] text-ink-3">
              {reason.length}/500 ký tự
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              Đóng
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="md"
              loading={isSubmitting}
              className="w-full sm:w-auto"
            >
              Gửi yêu cầu hủy đơn
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
