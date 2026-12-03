import type { Metadata } from "next";
import { AdminPlaceholderView } from "@/components/admin/AdminPlaceholderView";

export const metadata: Metadata = { title: "Bài viết" };

export default function AdminPostsPage() {
  return (
    <AdminPlaceholderView
      title="Bài viết"
      groupName="Quản lý cửa hàng"
      description="Soạn thảo, chỉnh sửa và xuất bản bài viết tin tức công nghệ."
      endpointHint="/api/admin/articles"
    />
  );
}
