import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminProductsView } from "@/components/admin/products/AdminProductsView";

export const metadata: Metadata = {
  title: "Quản lý sản phẩm",
};

export default function AdminProductsPage() {
  return (
    <Suspense fallback={null}>
      <AdminProductsView
        title="Quản lý sản phẩm"
        subtitle="Quản lý danh mục điện thoại, phiên bản cấu hình, trạng thái kinh doanh, lập phiếu nhập kho và thùng rác sản phẩm."
      />
    </Suspense>
  );
}
