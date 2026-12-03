import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Đơn hàng" };

export default function AdminOrdersPage() {
  return (
    <AdminPlaceholderView
      title="Đơn hàng"
      groupName="Quản lý bán hàng"
      description="Theo dõi đơn đặt hàng, xác nhận xử lý, cập nhật trạng thái giao hàng và hoàn/hủy đơn."
      endpointHint="/api/admin/orders"
    />
  );
}
