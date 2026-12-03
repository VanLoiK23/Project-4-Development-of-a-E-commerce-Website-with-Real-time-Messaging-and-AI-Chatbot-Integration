import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Khu vực kho" };

export default function AdminWarehousesPage() {
  return (
    <AdminPlaceholderView
      title="Khu vực kho"
      groupName="Quản lý cửa hàng"
      description="Quản lý khu vực lưu trữ, theo dõi tồn kho chỉ đọc từ chứng từ nhập/xuất."
      endpointHint="/api/admin/warehouses"
    />
  );
}
