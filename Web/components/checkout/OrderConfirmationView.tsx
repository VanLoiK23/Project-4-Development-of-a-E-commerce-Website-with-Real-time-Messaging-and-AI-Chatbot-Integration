"use client";

import React, { useMemo, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { readLatestCodOrderSnapshot } from "@/lib/checkout-storage";
import { OrderConfirmationContent } from "@/components/checkout/OrderConfirmationContent";

const emptySubscribe = () => () => {};

/**
 * Direct Order Confirmation container for COD / immediate completion orders.
 */
export function OrderConfirmationView() {
  const searchParams = useSearchParams();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const orderIdParam = searchParams.get("orderId");
  const codeCartParam = searchParams.get("codeCart");
  const methodParam = searchParams.get("method") || "COD";

  const snapshot = useMemo(() => {
    if (!isClient) return null;
    const stored = readLatestCodOrderSnapshot();
    if (!stored) return null;
    if (orderIdParam && String(stored.orderId) !== orderIdParam) {
      return null;
    }
    return stored;
  }, [isClient, orderIdParam]);

  return (
    <OrderConfirmationContent
      status="COMPLETED"
      title="Đặt hàng thành công!"
      description="Cảm ơn bạn đã tin tưởng mua sắm tại Phone Store. Đơn hàng của bạn đã được tiếp nhận và sẽ sớm được xác nhận giao đến địa chỉ đã đăng ký."
      orderStatus={null}
      snapshot={snapshot}
      fallbackOrderId={orderIdParam}
      fallbackCodeCart={codeCartParam}
      fallbackMethod={methodParam}
    />
  );
}
