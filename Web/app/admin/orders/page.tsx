import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminOrdersView } from "@/components/admin/orders/AdminOrdersView";

export const metadata: Metadata = {
  title: "Quản lý đơn hàng",
};

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={null}>
      <AdminOrdersView
        title="Quản lý đơn hàng"
        subtitle="Theo dõi đơn đặt hàng, duyệt xử lý, cập nhật trạng thái giao vận, xử lý yêu cầu hủy, lưu trữ và xuất phiếu Word."
      />
    </Suspense>
  );
}
