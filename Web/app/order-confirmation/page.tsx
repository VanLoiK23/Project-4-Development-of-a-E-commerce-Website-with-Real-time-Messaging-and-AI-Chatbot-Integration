import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderConfirmationView } from "@/components/checkout/OrderConfirmationView";

export const metadata: Metadata = {
  title: "Xác nhận đơn hàng – HVL Shop",
  description:
    "Thông báo đặt hàng thành công và chi tiết đơn hàng tại HVL Shop.",
  robots: { index: false, follow: false },
};

function OrderConfirmationFallback() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Skeleton className="h-36 w-full rounded-2xl" />
      <div className="grid gap-5 md:grid-cols-2">
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <AppShell>
      <Container size="xl" className="py-6 sm:py-8">
        <Suspense fallback={<OrderConfirmationFallback />}>
          <OrderConfirmationView />
        </Suspense>
      </Container>
    </AppShell>
  );
}
