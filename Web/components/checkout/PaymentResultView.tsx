"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Home, ShoppingBag } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { fetchOrderStatusByCodeApi } from "@/api/payment";
import {
  clearPendingOrderSnapshot,
  interpretPaymentOutcome,
  readPendingOrderSnapshot,
} from "@/lib/checkout-storage";
import type {
  OrderStatusResponse,
  PaymentGatewayStatus,
} from "@/types/checkout";
import { Icon } from "@/components/ui/Icon";
import { PaymentResultModal } from "@/components/checkout/PaymentResultModal";
import { OrderConfirmationContent } from "@/components/checkout/OrderConfirmationContent";

const MAX_PENDING_POLLS = 4;
const POLL_INTERVAL_MS = 2000;
const emptySubscribe = () => () => {};

/**
 * Dedicated client container for /payment/result:
 * - Resolves codeCart from query params (codeCart, vnp_TxnRef, orderId) or storage
 * - Fetches GET /api/payments/orders/code/{codeCart}/status and briefly polls while PENDING
 * - Opens a prominent modal popup on page load; closing reveals full Order Confirmation
 */
export function PaymentResultView() {
  const searchParams = useSearchParams();
  const { auth, isAppLoading } = useAuth();
  const { refreshCart } = useCart();

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const snapshot = useMemo(() => {
    if (!isClient) return null;
    return readPendingOrderSnapshot();
  }, [isClient]);

  const codeFromQuery =
    searchParams.get("codeCart") ||
    searchParams.get("vnp_TxnRef") ||
    searchParams.get("orderId") ||
    "";

  const resolvedCodeCart = codeFromQuery || snapshot?.codeCart || "";

  const [orderStatus, setOrderStatus] = useState<OrderStatusResponse | null>(null);
  const [status, setStatus] = useState<PaymentGatewayStatus>("PENDING");
  const [title, setTitle] = useState<string>("Đang kiểm tra giao dịch");
  const [description, setDescription] = useState<string>(
    "Hệ thống đang xác nhận kết quả thanh toán của bạn."
  );
  const [failureReason, setFailureReason] = useState<string | undefined>(undefined);
  const [apiError, setApiError] = useState<string | null>(null);

  const [isChecking, setIsChecking] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(true);
  const [checkTrigger, setCheckTrigger] = useState<number>(0);

  const pollTimerRef = useRef<number | null>(null);

  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isAppLoading || !isClient) return;

    let cancelled = false;
    const query = new URLSearchParams(searchParams.toString());

    const applyLocalOutcome = (
      nextStatus: PaymentGatewayStatus,
      nextTitle: string,
      nextDesc: string,
      nextReason?: string,
      nextErr: string | null = null
    ) => {
      if (cancelled) return;
      setStatus(nextStatus);
      setTitle(nextTitle);
      setDescription(nextDesc);
      setFailureReason(nextReason);
      setApiError(nextErr);
      setIsChecking(false);
    };

    if (!resolvedCodeCart) {
      Promise.resolve().then(() => {
        applyLocalOutcome(
          "FAILED",
          "Không tìm thấy mã giao dịch",
          "Không xác định được mã đơn hàng cần tra cứu. Vui lòng kiểm tra lại trong lịch sử đơn hàng hoặc thực hiện thanh toán lại.",
          "Thiếu mã giao dịch (codeCart) trên đường dẫn và bộ nhớ tạm."
        );
      });
      return;
    }

    if (!auth.isAuthenticated) {
      const fallback = interpretPaymentOutcome(null, query);
      Promise.resolve().then(() => {
        applyLocalOutcome(
          fallback.status,
          fallback.title,
          fallback.description,
          fallback.failureReason
        );
      });
      return;
    }

    let attempt = 0;

    const runCheck = async () => {
      clearPollTimer();
      if (cancelled) return;
      setIsChecking(true);
      setApiError(null);

      const res = await fetchOrderStatusByCodeApi(resolvedCodeCart);
      if (cancelled) return;

      if (!res.ok) {
        const fallbackOutcome = interpretPaymentOutcome(null, query);
        applyLocalOutcome(
          fallbackOutcome.status,
          fallbackOutcome.title,
          fallbackOutcome.description,
          fallbackOutcome.failureReason || res.error,
          res.error
        );
        return;
      }

      const data = res.data;
      setOrderStatus(data);

      const outcome = interpretPaymentOutcome(data, query);
      setStatus(outcome.status);
      setTitle(outcome.title);
      setDescription(outcome.description);
      setFailureReason(outcome.failureReason);

      if (outcome.status === "COMPLETED") {
        clearPendingOrderSnapshot();
        await refreshCart();
        if (!cancelled) setIsChecking(false);
        return;
      }

      if (outcome.status === "FAILED") {
        clearPendingOrderSnapshot();
        setIsChecking(false);
        return;
      }

      if (data.statusPayment === "PENDING" && attempt < MAX_PENDING_POLLS) {
        attempt += 1;
        pollTimerRef.current = window.setTimeout(() => {
          void runCheck();
        }, POLL_INTERVAL_MS);
        return;
      }

      setIsChecking(false);
    };

    void runCheck();

    return () => {
      cancelled = true;
      clearPollTimer();
    };
  }, [
    isAppLoading,
    isClient,
    auth.isAuthenticated,
    resolvedCodeCart,
    searchParams,
    refreshCart,
    clearPollTimer,
    checkTrigger,
  ]);

  const handleManualRetry = () => {
    if (!resolvedCodeCart) return;
    setIsModalOpen(true);
    setCheckTrigger((n) => n + 1);
  };

  if (isClient && !resolvedCodeCart && !isChecking) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8 text-center shadow-sm space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-checkout-error-soft text-checkout-error">
          <Icon icon={AlertCircle} size={28} />
        </div>
        <h1 className="text-xl font-bold text-ink">{title}</h1>
        <p className="text-sm text-ink-2 leading-relaxed">{description}</p>
        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Link
            href="/checkout"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-tech px-5 py-2.5 text-sm font-bold text-ink-inverse hover:bg-tech-hover transition-colors"
          >
            <Icon icon={ShoppingBag} size={16} />
            <span>Quay lại thanh toán</span>
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle transition-colors"
          >
            <Icon icon={Home} size={16} />
            <span>Về trang chủ</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {apiError && (
          <div
            role="alert"
            className="mx-auto max-w-4xl flex items-center gap-2 rounded-xl border border-checkout-error/30 bg-checkout-error-soft px-4 py-3 text-sm text-checkout-error"
          >
            <Icon icon={AlertCircle} size={16} className="shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        <OrderConfirmationContent
          status={status}
          title={title}
          description={description}
          failureReason={failureReason}
          orderStatus={orderStatus}
          snapshot={snapshot}
          fallbackCodeCart={resolvedCodeCart}
          fallbackMethod={
            searchParams.get("vnp_TxnRef")
              ? "VNPAY"
              : searchParams.get("orderId")
                ? "MOMO"
                : undefined
          }
          onOpenPopup={() => setIsModalOpen(true)}
          onRetryCheck={handleManualRetry}
          isChecking={isChecking}
        />
      </div>

      <PaymentResultModal
        isOpen={isModalOpen}
        isChecking={isChecking}
        status={status}
        title={title}
        description={description}
        failureReason={failureReason}
        orderCode={orderStatus?.codeCart || resolvedCodeCart}
        paymentMethod={orderStatus?.payment || snapshot?.paymentMethod}
        totalAmount={
          orderStatus?.tongTien != null
            ? Number(orderStatus.tongTien)
            : snapshot?.totalAmount ?? null
        }
        onCloseToDetails={() => setIsModalOpen(false)}
        onRetryStatus={handleManualRetry}
      />
    </>
  );
}
