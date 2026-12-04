import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminResourceView } from "@/components/admin/AdminResourceView";
import { ADMIN_RESOURCE_CONFIGS } from "@/components/admin/admin-resource-config";

const ATTRIBUTE_TYPES: Record<
  string,
  { title: string; description: string; endpointHint: string }
> = {
  brands: {
    title: "Quản lý thương hiệu",
    description: "Danh sách thương hiệu điện thoại (Apple, Samsung, Xiaomi...) hiển thị trong cửa hàng và bộ lọc.",
    endpointHint: "/api/admin/attributes?type=thuonghieu",
  },
  origins: {
    title: "Xuất xứ",
    description: "Quản lý quốc gia / nguồn gốc xuất xứ của thiết bị.",
    endpointHint: "/api/admin/attributes?type=xuatxu",
  },
  colors: {
    title: "Màu sắc",
    description: "Quản lý bảng màu sắc gắn với từng phiên bản điện thoại.",
    endpointHint: "/api/admin/attributes?type=mausac",
  },
  ram: {
    title: "RAM",
    description: "Quản lý các tùy chọn dung lượng RAM (6GB, 8GB, 12GB, 16GB...).",
    endpointHint: "/api/admin/attributes?type=dungluongram",
  },
  rom: {
    title: "ROM",
    description: "Quản lý các tùy chọn bộ nhớ trong ROM (128GB, 256GB, 512GB, 1TB...).",
    endpointHint: "/api/admin/attributes?type=dungluongrom",
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  const meta = ATTRIBUTE_TYPES[type];
  return {
    title: meta ? meta.title : "Thuộc tính sản phẩm",
  };
}

export default async function AdminAttributeTypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const meta = ATTRIBUTE_TYPES[type];

  if (!meta) {
    notFound();
  }

  return (
    <AdminResourceView
      config={{
        ...ADMIN_RESOURCE_CONFIGS[type],
        title: meta.title,
      }}
    />
  );
}
