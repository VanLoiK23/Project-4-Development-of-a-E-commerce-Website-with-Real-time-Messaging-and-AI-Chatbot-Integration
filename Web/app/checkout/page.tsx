import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { Container } from "@/components/layout/Container";
import { CheckoutView } from "@/components/checkout/CheckoutView";

export const metadata: Metadata = {
  title: "Thanh toán – HVL Shop",
  description:
    "Hoàn tất thông tin giao hàng, áp dụng mã giảm giá và thanh toán đơn hàng thiết bị công nghệ tại HVL Shop.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <AppShell>
      <Container size="xl" className="py-6 sm:py-8">
        <CheckoutView />
      </Container>
    </AppShell>
  );
}
