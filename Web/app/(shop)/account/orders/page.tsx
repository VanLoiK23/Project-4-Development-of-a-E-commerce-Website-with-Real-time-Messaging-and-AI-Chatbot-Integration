import type { Metadata } from "next";
import { AccountSettingsLayout } from "@/components/account/AccountSettingsLayout";
import { CustomerOrdersPanel } from "@/components/account/orders/CustomerOrdersPanel";

export const metadata: Metadata = {
  title: "Quản lý đơn hàng | Phone Store",
  description:
    "Theo dõi trạng thái, xem chi tiết, hủy đơn hoặc đánh giá sản phẩm đã mua tại Phone Store.",
  robots: { index: false },
};

export default function AccountOrdersPage() {
  return (
    <AccountSettingsLayout
      activeSection="orders"
      title="Quản lý đơn hàng"
      description="Theo dõi trạng thái, xem chi tiết, hủy đơn hoặc đánh giá sản phẩm đã mua."
    >
      <CustomerOrdersPanel />
    </AccountSettingsLayout>
  );
}
