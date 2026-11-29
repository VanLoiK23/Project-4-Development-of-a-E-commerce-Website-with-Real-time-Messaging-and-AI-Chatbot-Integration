import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { Container } from "@/components/layout/Container";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Giỏ hàng – Phone Store",
  description:
    "Xem sản phẩm, cập nhật số lượng và kiểm tra tổng thanh toán trong giỏ hàng.",
};

export default function CartPage() {
  return (
    <AppShell>
      <Container size="xl" className="py-6 sm:py-8">
        <CartView />
      </Container>
    </AppShell>
  );
}
