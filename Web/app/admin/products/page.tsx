import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Sản phẩm" };

export default function AdminProductsPage() {
  return (
    <AdminPlaceholderView
      title="Sản phẩm"
      groupName="Quản lý cửa hàng"
      description="Danh sách sản phẩm điện thoại, thông số kỹ thuật, phiên bản và trạng thái hiển thị trên cửa hàng."
      endpointHint="/api/admin/products"
    />
  );
}
