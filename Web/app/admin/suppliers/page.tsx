import type { Metadata } from "next";
import { AdminResourceView } from "@/components/admin/AdminResourceView";
import { ADMIN_RESOURCE_CONFIGS } from "@/components/admin/admin-resource-config";

export const metadata: Metadata = { title: "Nhà cung cấp" };

export default function AdminSuppliersPage() {
  return <AdminResourceView config={ADMIN_RESOURCE_CONFIGS.suppliers} />;
}
