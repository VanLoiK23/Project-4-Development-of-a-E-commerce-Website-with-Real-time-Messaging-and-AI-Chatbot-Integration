import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/Skeleton";
import { PaymentResultView } from "@/components/checkout/PaymentResultView";

export const metadata: Metadata = {
  title: "Kết quả thanh toán – HVL Shop",
  description:
    "Xác nhận trạng thái giao dịch và chi tiết đơn hàng của bạn tại HVL Shop.",
  robots: { index: false, follow: false },
};

function PaymentResultFallback() {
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

export default function PaymentResultPage() {
  return (
    <AppShell>
      <Container size="xl" className="py-6 sm:py-8">
        <Suspense fallback={<PaymentResultFallback />}>
          <PaymentResultView />
        </Suspense>
      </Container>
    </AppShell>
  );
}
