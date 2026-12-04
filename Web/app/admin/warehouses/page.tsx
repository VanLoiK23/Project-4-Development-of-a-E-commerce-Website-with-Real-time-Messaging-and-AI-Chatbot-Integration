import type { Metadata } from "next";
import { AdminResourceView } from "@/components/admin/AdminResourceView";
import { ADMIN_RESOURCE_CONFIGS } from "@/components/admin/admin-resource-config";

export const metadata: Metadata = { title: "Khu vực kho" };

export default function AdminWarehousesPage() {
  return <AdminResourceView config={ADMIN_RESOURCE_CONFIGS.warehouses} />;
}
