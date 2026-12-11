import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlertCircle, ArrowLeft, Home, ShoppingBag } from "lucide-react-native";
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
  PendingOrderSnapshot,
} from "@/types/checkout";
import { PaymentResultModal } from "@/components/checkout/PaymentResultModal";
import { OrderConfirmationContent } from "@/components/checkout/OrderConfirmationContent";

const MAX_PENDING_POLLS = 4;
const POLL_INTERVAL_MS = 2000;

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return typeof value === "string" ? value : "";
}

export function PaymentResultView() {
  const router = useRouter();
  const params = useLocalSearchParams<Record<string, string | string[]>>();
  const { auth, isAppLoading } = useAuth();
  const { refreshCart } = useCart();

  const [snapshot, setSnapshot] = useState<PendingOrderSnapshot | null>(null);
  const [snapshotLoaded, setSnapshotLoaded] = useState(false);

  const paramCodeCart = firstParam(params.codeCart);
  const paramVnpTxnRef = firstParam(params.vnp_TxnRef);
  const paramOrderId = firstParam(params.orderId);
  const paramMethod = firstParam(params.method);
  const paramVnpResponseCode = firstParam(params.vnp_ResponseCode);
  const paramVnpTxnStatus = firstParam(params.vnp_TransactionStatus);
  const paramMomoResultCode = firstParam(params.resultCode);

  const stableQueryParams = useMemo<Record<string, string>>(() => {
    const next: Record<string, string> = {};
    if (paramVnpResponseCode) next.vnp_ResponseCode = paramVnpResponseCode;
    if (paramVnpTxnStatus) next.vnp_TransactionStatus = paramVnpTxnStatus;
    if (paramMomoResultCode) next.resultCode = paramMomoResultCode;
    return next;
  }, [paramVnpResponseCode, paramVnpTxnStatus, paramMomoResultCode]);

  const codeFromQuery = paramCodeCart || paramVnpTxnRef || paramOrderId || "";

  const resolvedCodeCart = codeFromQuery || snapshot?.codeCart || "";

  const [orderStatus, setOrderStatus] = useState<OrderStatusResponse | null>(
    null
  );
  const [status, setStatus] = useState<PaymentGatewayStatus>("PENDING");
  const [title, setTitle] = useState<string>("Đang kiểm tra giao dịch");
  const [description, setDescription] = useState<string>(
    "Hệ thống đang xác nhận kết quả thanh toán của bạn."
  );
  const [failureReason, setFailureReason] = useState<string | undefined>(
    undefined
  );
  const [apiError, setApiError] = useState<string | null>(null);

  const [isChecking, setIsChecking] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(true);
  const [checkTrigger, setCheckTrigger] = useState<number>(0);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const stored = await readPendingOrderSnapshot();
      if (!active) return;
      setSnapshot(stored);
      setSnapshotLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isAppLoading || !snapshotLoaded) return;

    let cancelled = false;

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
      applyLocalOutcome(
        "FAILED",
        "Không tìm thấy mã giao dịch",
        "Không xác định được mã đơn hàng cần tra cứu. Vui lòng kiểm tra lại trong lịch sử đơn hàng hoặc thực hiện thanh toán lại.",
        "Thiếu mã giao dịch (codeCart) trên đường dẫn và bộ nhớ tạm."
      );
      return;
    }

    if (!auth.isAuthenticated) {
      const fallback = interpretPaymentOutcome(null, stableQueryParams);
      applyLocalOutcome(
        fallback.status,
        fallback.title,
        fallback.description,
        fallback.failureReason
      );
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
        const fallbackOutcome = interpretPaymentOutcome(
          null,
          stableQueryParams
        );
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

      const outcome = interpretPaymentOutcome(data, stableQueryParams);
      setStatus(outcome.status);
      setTitle(outcome.title);
      setDescription(outcome.description);
      setFailureReason(outcome.failureReason);

      if (outcome.status === "COMPLETED") {
        await clearPendingOrderSnapshot();
        if (!snapshot?.isDirect) {
          await refreshCart();
        }
        if (!cancelled) setIsChecking(false);
        return;
      }

      if (outcome.status === "FAILED") {
        await clearPendingOrderSnapshot();
        if (!cancelled) setIsChecking(false);
        return;
      }

      if (data.statusPayment === "PENDING" && attempt < MAX_PENDING_POLLS) {
        attempt += 1;
        pollTimerRef.current = setTimeout(() => {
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
    snapshotLoaded,
    auth.isAuthenticated,
    resolvedCodeCart,
    stableQueryParams,
    snapshot?.isDirect,
    refreshCart,
    clearPollTimer,
    checkTrigger,
  ]);

  const handleManualRetry = () => {
    if (!resolvedCodeCart) return;
    setIsModalOpen(true);
    setCheckTrigger((n) => n + 1);
  };

  const handleReopenGateway = () => {
    const url = snapshot?.paymentUrl;
    if (!url) return;
    setIsModalOpen(false);
    router.replace({
      pathname: "/payment/gateway" as never,
      params: {
        paymentUrl: url,
        codeCart: resolvedCodeCart,
        method: snapshot?.paymentMethod || "",
      },
    });
  };

  if (snapshotLoaded && !resolvedCodeCart && !isChecking) {
    return (
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
        <View className="flex-1 items-center justify-center px-4">
          <View className="w-full max-w-[440px] rounded-2xl border border-line bg-surface p-6 items-center gap-4">
            <View className="w-14 h-14 rounded-full bg-checkout-error-soft items-center justify-center">
              <AlertCircle size={28} color="#DC2626" />
            </View>
            <Text className="text-xl font-bold text-ink text-center">
              {title}
            </Text>
            <Text className="text-sm text-ink-2 text-center leading-5">
              {description}
            </Text>
            <View className="w-full gap-2.5 pt-2">
              <Pressable
                onPress={() => router.replace("/checkout" as never)}
                accessibilityRole="button"
                className="min-h-[44px] rounded-xl bg-tech px-5 py-2.5 flex-row items-center justify-center gap-2 active:bg-tech-hover"
              >
                <ShoppingBag size={16} color="#FFFFFF" />
                <Text className="text-sm font-bold text-ink-inverse">
                  Quay lại thanh toán
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace("/(tabs)")}
                accessibilityRole="button"
                className="min-h-[44px] rounded-xl border border-line bg-surface px-5 py-2.5 flex-row items-center justify-center gap-2 active:bg-surface-subtle"
              >
                <Home size={16} color="#1E1E24" />
                <Text className="text-sm font-semibold text-ink">
                  Về trang chủ
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
      <View className="bg-brand px-4 py-3 flex-row items-center justify-between">
        <Pressable
          onPress={() => router.replace("/(tabs)")}
          hitSlop={8}
          accessibilityRole="button"
          className="flex-row items-center gap-2 py-1 pr-3 active:opacity-75"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
          <Text className="text-base font-bold text-ink-inverse">
            Kết quả thanh toán
          </Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-4">
          {apiError ? (
            <View className="flex-row items-center gap-2 rounded-xl border border-checkout-error/30 bg-checkout-error-soft px-4 py-3">
              <AlertCircle size={16} color="#DC2626" />
              <Text className="flex-1 text-sm text-checkout-error">
                {apiError}
              </Text>
            </View>
          ) : null}

          <OrderConfirmationContent
            status={status}
            title={title}
            description={description}
            failureReason={failureReason}
            orderStatus={orderStatus}
            snapshot={snapshot}
            fallbackCodeCart={resolvedCodeCart}
            fallbackMethod={
              paramVnpTxnRef
                ? "VNPAY"
                : paramOrderId
                  ? "MOMO"
                  : paramMethod || undefined
            }
            onOpenPopup={() => setIsModalOpen(true)}
            onRetryCheck={handleManualRetry}
            onReopenGateway={
              snapshot?.paymentUrl ? handleReopenGateway : undefined
            }
            isChecking={isChecking}
          />
        </View>
      </ScrollView>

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
        hasPaymentUrl={Boolean(snapshot?.paymentUrl)}
        onCloseToDetails={() => setIsModalOpen(false)}
        onRetryStatus={handleManualRetry}
        onReopenGateway={handleReopenGateway}
      />
    </SafeAreaView>
  );
}
