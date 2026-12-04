import type { Metadata } from "next";
import { AdminImportReceiptsView } from "@/components/admin/imports/AdminImportReceiptsView";

export const metadata: Metadata = {
  title: "Quản lý phiếu nhập",
};

export default function AdminImportsPage() {
  return (
    <AdminImportReceiptsView
      title="Quản lý phiếu nhập"
      subtitle="Tra cứu chứng từ nhập kho, xem chi tiết sản phẩm và mã IMEI, xuất phiếu Word và quản lý kho lưu trữ phiếu nhập."
    />
  );
}
