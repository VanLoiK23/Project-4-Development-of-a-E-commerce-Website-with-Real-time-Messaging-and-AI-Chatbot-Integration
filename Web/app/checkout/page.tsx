import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { CheckoutView } from "@/components/checkout/CheckoutView";

export const metadata: Metadata = {
  title: "Thanh toán – HVL Shop",
  description:
    "Hoàn tất thông tin giao hàng, áp dụng mã giảm giá và thanh toán đơn hàng thiết bị công nghệ tại HVL Shop.",
  robots: { index: false, follow: false },
};

function CheckoutFallback() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-line bg-surface p-6 space-y-3">
        <Skeleton className="h-6 w-48 mx-auto rounded-full" />
        <Skeleton className="h-9 w-40 mx-auto" />
        <Skeleton className="h-4 w-56 mx-auto" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Skeleton className="h-96 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <AppShell>
      <Container size="xl" className="py-6 sm:py-8">
        <Suspense fallback={<CheckoutFallback />}>
          <CheckoutView />
        </Suspense>
      </Container>
    </AppShell>
  );
}
