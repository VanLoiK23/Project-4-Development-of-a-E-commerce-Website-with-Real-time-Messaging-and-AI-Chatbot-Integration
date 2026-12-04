"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  Ban,
  CheckCircle2,
  ShieldAlert,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import {
  AdminOrderStatusBadge,
  AdminPaymentBadge,
} from "@/components/admin/orders/AdminOrderStatusBadge";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  ADMIN_CANCEL_REASON_SUGGESTIONS,
  ADMIN_REJECT_CANCEL_SUGGESTIONS,
  type PhieuXuatResponse,
} from "@/types/admin-order";

export type AdminOrderReasonModalMode = "cancel" | "reject-cancel";

export interface AdminOrderReasonModalProps {
  isOpen: boolean;
  mode: AdminOrderReasonModalMode;
  order: PhieuXuatResponse | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export function AdminOrderReasonModal({
  isOpen,
  mode,
  order,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: AdminOrderReasonModalProps) {
  if (!isOpen || !order) return null;

  return (
    <AdminOrderReasonModalContent
      key={`${mode}-${order.id}`}
      mode={mode}
      order={order}
      isSubmitting={isSubmitting}
      errorMessage={errorMessage}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

function AdminOrderReasonModalContent({
  mode,
  order,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: Omit<AdminOrderReasonModalProps, "isOpen"> & { order: PhieuXuatResponse }) {
  const [reason, setReason] = useState("");

  useEffect(() => {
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
  }, [isSubmitting, onClose]);

  const isCancelMode = mode === "cancel";
  const suggestions = isCancelMode
    ? ADMIN_CANCEL_REASON_SUGGESTIONS
    : ADMIN_REJECT_CANCEL_SUGGESTIONS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    onConfirm(reason.trim());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-order-reason-modal-title"
      className="fixed inset-0 z-[1350] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="absolute inset-0"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                isCancelMode
                  ? "bg-danger-soft text-danger"
                  : "bg-warn-soft text-warn"
              )}
            >
              <Icon
                icon={isCancelMode ? Ban : ShieldAlert}
                size={20}
              />
            </div>
            <div>
              <h2
                id="admin-order-reason-modal-title"
                className="text-base font-bold text-ink sm:text-lg"
              >
                {isCancelMode
                  ? "Hủy đơn hàng phía cửa hàng"
                  : "Từ chối yêu cầu hủy đơn"}
              </h2>
              <p className="text-xs text-ink-2">
                Mã đơn:{" "}
                <span className="font-mono font-semibold text-ink">
                  {order.codeCart}
                </span>{" "}
                • #{order.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Context Notice */}
          <div
            className={cn(
              "rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed text-ink",
              isCancelMode
                ? "border-danger/25 bg-danger-soft/55"
                : "border-warn/30 bg-warn-soft/55"
            )}
          >
            {isCancelMode ? (
              <>
                <p className="font-semibold text-danger">
                  Đơn sẽ chuyển sang trạng thái &ldquo;Đã hủy bởi cửa hàng&rdquo;
                </p>
                <p className="mt-0.5 text-ink-2">
                  Hệ thống sẽ tự động hoàn trả lại tồn kho cho các phiên bản sản phẩm trong đơn. Lý do có thể để trống (mặc định: &ldquo;Cửa hàng hủy đơn&rdquo;).
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold text-warn">
                  Đơn sẽ quay lại trạng thái &ldquo;Chờ xác nhận&rdquo;
                </p>
                <p className="mt-0.5 text-ink-2">
                  Lý do từ chối sẽ được ghi nhận vào phản hồi đơn hàng để khách theo dõi.
                </p>
              </>
            )}
          </div>

          {/* Customer's cancel reason if present */}
          {!isCancelMode && order.feeback && order.feeback.trim() && (
            <div className="rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-xs">
              <p className="font-semibold text-ink-2">
                Lý do khách hàng yêu cầu hủy:
              </p>
              <p className="mt-0.5 text-ink">{order.feeback}</p>
            </div>
          )}

          {errorMessage && (
            <Alert
              variant="danger"
              title={
                isCancelMode
                  ? "Không thể hủy đơn hàng"
                  : "Không thể từ chối yêu cầu hủy"
              }
            >
              {errorMessage}
            </Alert>
          )}

          {/* Quick Suggestions */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
              Chọn nhanh lý do
            </p>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((suggestion) => {
                const selected = reason.trim() === suggestion;
                return (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setReason(suggestion)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer",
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

          {/* Reason Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="admin-order-reason-input"
              className="block text-sm font-medium text-ink"
            >
              {isCancelMode
                ? "Lý do hủy đơn (tùy chọn)"
                : "Lý do từ chối yêu cầu hủy (tùy chọn)"}
            </label>
            <textarea
              id="admin-order-reason-input"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isSubmitting}
              maxLength={255}
              placeholder={
                isCancelMode
                  ? "Nhập lý do hủy đơn (tối đa 255 ký tự)..."
                  : "Nhập lý do từ chối để thông báo tới khách hàng..."
              }
              className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
            />
            <p className="text-right text-[11px] text-ink-3">
              {reason.length}/255 ký tự
            </p>
          </div>

          {/* Actions */}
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
              variant={isCancelMode ? "danger" : "primary"}
              size="md"
              loading={isSubmitting}
              className="w-full sm:w-auto"
            >
              {isCancelMode ? "Xác nhận hủy đơn" : "Xác nhận từ chối hủy"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export type AdminOrderConfirmMode = "approve-cancel" | "archive" | "restore";

export interface AdminOrderConfirmModalProps {
  isOpen: boolean;
  mode: AdminOrderConfirmMode;
  order: PhieuXuatResponse | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function AdminOrderConfirmModal({
  isOpen,
  mode,
  order,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: AdminOrderConfirmModalProps) {
  useEffect(() => {
    if (!isOpen || !order) return;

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
  }, [isOpen, order, isSubmitting, onClose]);

  if (!isOpen || !order) return null;

  const config = {
    "approve-cancel": {
      title: "Xác nhận duyệt yêu cầu hủy đơn",
      description:
        "Đơn hàng sẽ chuyển sang trạng thái \"Đã hủy đơn\" và hệ thống sẽ hoàn trả lại số lượng tồn kho cho các sản phẩm trong đơn.",
      icon: AlertTriangle,
      iconBg: "bg-danger-soft text-danger",
      confirmLabel: "Duyệt hủy đơn",
      confirmVariant: "danger" as const,
      noticeClass: "border-danger/25 bg-danger-soft/55",
      noticeTitleClass: "text-danger",
      noticeTitle: "Thao tác duyệt hủy không thể hoàn tác trạng thái xử lý trước đó.",
    },
    archive: {
      title: "Xác nhận lưu trữ đơn hàng",
      description:
        "Đơn hàng sẽ được chuyển vào danh sách Đơn hàng đã lưu trữ để giữ danh sách chính gọn gàng. Bạn có thể khôi phục bất kỳ lúc nào.",
      icon: Archive,
      iconBg: "bg-warn-soft text-warn",
      confirmLabel: "Lưu trữ đơn",
      confirmVariant: "primary" as const,
      noticeClass: "border-line bg-canvas",
      noticeTitleClass: "text-ink",
      noticeTitle: "Chỉ lưu trữ được đơn đã giao thành công hoặc đã hủy.",
    },
    restore: {
      title: "Khôi phục đơn hàng",
      description:
        "Đơn hàng sẽ được khôi phục và hiển thị trở lại trong danh sách đơn hàng hoạt động chính.",
      icon: ArchiveRestore,
      iconBg: "bg-success-soft text-success",
      confirmLabel: "Khôi phục đơn",
      confirmVariant: "primary" as const,
      noticeClass: "border-success/25 bg-success-soft/55",
      noticeTitleClass: "text-success",
      noticeTitle: "Đơn hàng sẽ giữ nguyên trạng thái lịch sử khi khôi phục.",
    },
  }[mode];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-order-confirm-modal-title"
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
                id="admin-order-confirm-modal-title"
                className="text-base font-bold text-ink"
              >
                {config.title}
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

          {/* Order summary */}
          <div className="space-y-2.5 rounded-xl border border-line bg-canvas p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Mã đơn hàng</span>
              <span className="font-mono font-semibold text-ink">
                {order.codeCart} (#{order.id})
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Tổng giá trị</span>
              <span className="font-semibold text-ink">
                {formatVND(Number(order.tongTien ?? 0))}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-2">Trạng thái hiện tại</span>
              <AdminOrderStatusBadge status={order.status} size="sm" />
            </div>
            <div className="flex items-start justify-between gap-2 pt-0.5">
              <span className="text-ink-2">Thanh toán</span>
              <div className="text-right">
                <AdminPaymentBadge
                  payment={order.payment}
                  statusPayment={order.statusPayment}
                  compact
                />
              </div>
            </div>
            {mode === "approve-cancel" && order.feeback && (
              <div className="border-t border-line pt-2">
                <span className="font-semibold text-ink-2">
                  Lý do khách yêu cầu hủy:
                </span>
                <p className="mt-0.5 text-ink">{order.feeback}</p>
              </div>
            )}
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
              variant={config.confirmVariant}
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
