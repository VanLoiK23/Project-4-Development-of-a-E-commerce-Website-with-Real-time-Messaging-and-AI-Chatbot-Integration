import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Layers,
  MessageSquare,
  ShoppingCart,
  Smartphone,
  Users,
} from "lucide-react";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "Tổng quan",
};

const QUICK_MODULES = [
  {
    title: "Quản lý khách hàng",
    description:
      "Xem danh sách, lọc, thêm mới, chỉnh sửa, khóa/mở khóa và xóa vĩnh viễn tài khoản khách hàng.",
    href: "/admin/customers",
    icon: Users,
    status: "Sẵn sàng",
  },
  {
    title: "Quản lý sản phẩm",
    description:
      "Danh sách điện thoại, phiên bản RAM/ROM/Màu sắc và trạng thái kinh doanh.",
    href: "/admin/products",
    icon: Smartphone,
    status: "Khung chuẩn",
  },
  {
    title: "Thuộc tính sản phẩm",
    description:
      "Quản lý thương hiệu, xuất xứ, màu sắc, RAM và dung lượng ROM.",
    href: "/admin/attributes/brands",
    icon: Layers,
    status: "Khung chuẩn",
  },
  {
    title: "Đơn hàng",
    description:
      "Theo dõi đơn hàng, xử lý trạng thái giao nhận và đối soát thanh toán.",
    href: "/admin/orders",
    icon: ShoppingCart,
    status: "Khung chuẩn",
  },
  {
    title: "Bình luận sản phẩm",
    description:
      "Kiểm duyệt đánh giá của khách hàng và theo dõi điểm cảm xúc ABSA.",
    href: "/admin/comments",
    icon: MessageSquare,
    status: "Khung chuẩn",
  },
] as const;

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
          Bảng điều khiển quản trị
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-2">
          Chào mừng bạn đến với khu vực quản lý cửa hàng Phone Store. Chọn phân hệ
          bên dưới hoặc sử dụng thanh điều hướng bên trái để bắt đầu làm việc.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {QUICK_MODULES.map((mod) => (
          <Link
            key={mod.href}
            href={mod.href}
            className="group flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-sm transition-all duration-150 hover:border-brand hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-subtle text-ink transition-colors group-hover:bg-brand group-hover:text-ink-inverse">
                  <Icon icon={mod.icon} size={20} />
                </div>
                <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">
                  {mod.status}
                </span>
              </div>

              <h2 className="mt-4 text-base font-bold text-ink">{mod.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                {mod.description}
              </p>
            </div>

            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-ink group-hover:underline">
              <span>Truy cập phân hệ</span>
              <Icon icon={ArrowRight} size={14} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
