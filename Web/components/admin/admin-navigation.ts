import type { LucideIcon } from "lucide-react";
import {
  Cpu,
  FileInput,
  Globe,
  HardDrive,
  Headset,
  Home,
  Image as ImageIcon,
  Layers,
  MessageCircleMore,
  MessageSquare,
  MessagesSquare,
  Newspaper,
  Palette,
  Percent,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Tag,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";

export interface AdminNavChildItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

export interface AdminNavItem {
  id: string;
  label: string;
  href?: string;
  icon: LucideIcon;
  description?: string;
  children?: AdminNavChildItem[];
}

export interface AdminNavGroup {
  id: string;
  title: string;
  items: AdminNavItem[];
}

export const ADMIN_TOP_NAV_ITEM: AdminNavItem = {
  id: "dashboard",
  label: "Tổng quan",
  href: "/admin",
  icon: Home,
  description: "Bảng điều khiển tổng quan hoạt động cửa hàng và bán hàng.",
};

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "store-management",
    title: "Quản lý cửa hàng",
    items: [
      {
        id: "products",
        label: "Sản phẩm",
        href: "/admin/products",
        icon: Smartphone,
        description: "Danh sách điện thoại, phiên bản cấu hình và trạng thái kinh doanh.",
      },
      {
        id: "attributes",
        label: "Thuộc tính sản phẩm",
        icon: Layers,
        description: "Quản lý các danh mục thuộc tính và thông số kỹ thuật sản phẩm.",
        children: [
          {
            id: "brands",
            label: "Quản lý thương hiệu",
            href: "/admin/attributes/brands",
            icon: Tag,
            description: "Quản lý danh sách hãng sản xuất điện thoại.",
          },
          {
            id: "origins",
            label: "Xuất xứ",
            href: "/admin/attributes/origins",
            icon: Globe,
            description: "Quản lý quốc gia / nguồn gốc xuất xứ sản phẩm.",
          },
          {
            id: "colors",
            label: "Màu sắc",
            href: "/admin/attributes/colors",
            icon: Palette,
            description: "Quản lý bảng màu sắc cho các phiên bản điện thoại.",
          },
          {
            id: "ram",
            label: "RAM",
            href: "/admin/attributes/ram",
            icon: Cpu,
            description: "Quản lý dung lượng bộ nhớ RAM của phiên bản sản phẩm.",
          },
          {
            id: "rom",
            label: "ROM",
            href: "/admin/attributes/rom",
            icon: HardDrive,
            description: "Quản lý dung lượng bộ nhớ trong ROM của phiên bản sản phẩm.",
          },
        ],
      },
      {
        id: "slides",
        label: "Slide",
        href: "/admin/slides",
        icon: ImageIcon,
        description: "Quản lý banner quảng cáo và trình chiếu trang chủ.",
      },
      {
        id: "posts",
        label: "Bài viết",
        href: "/admin/posts",
        icon: Newspaper,
        description: "Soạn thảo, xuất bản và quản lý tin tức công nghệ.",
      },
      {
        id: "article-comments",
        label: "Bình luận bài viết",
        href: "/admin/article-comments",
        icon: MessagesSquare,
        description: "Kiểm duyệt và phản hồi bình luận trên các bài viết.",
      },
      {
        id: "warehouses",
        label: "Khu vực kho",
        href: "/admin/warehouses",
        icon: Warehouse,
        description: "Theo dõi khu vực lưu trữ, tồn kho và phân bổ hàng hóa.",
      },
      {
        id: "suppliers",
        label: "Nhà cung cấp",
        href: "/admin/suppliers",
        icon: Truck,
        description: "Quản lý thông tin đối tác và nhà cung cấp thiết bị.",
      },
      {
        id: "imports",
        label: "Phiếu nhập",
        href: "/admin/imports",
        icon: FileInput,
        description: "Quản lý chứng từ nhập kho và lịch sử nhập hàng.",
      },
    ],
  },
  {
    id: "sales-management",
    title: "Quản lý bán hàng",
    items: [
      {
        id: "discounts",
        label: "Mã giảm giá",
        href: "/admin/discounts",
        icon: Percent,
        description: "Thiết lập chương trình khuyến mãi và mã ưu đãi.",
      },
      {
        id: "orders",
        label: "Đơn hàng",
        href: "/admin/orders",
        icon: ShoppingCart,
        description: "Xử lý đơn đặt hàng, vận chuyển và trạng thái thanh toán.",
      },
      {
        id: "customers",
        label: "Khách hàng",
        href: "/admin/customers",
        icon: Users,
        description: "Quản lý tài khoản khách hàng, khóa/mở khóa và cập nhật thông tin.",
      },
      {
        id: "comments",
        label: "Bình luận sản phẩm",
        href: "/admin/comments",
        icon: MessageCircleMore,
        description: "Kiểm duyệt đánh giá sản phẩm và theo dõi phân tích cảm xúc ABSA.",
      },
       {
        id: "chat",
        label: "Chat với khách hàng",
        href: "/admin/chat",
        icon: Headset,
        description: "Tư vấn khách hàng trực tiếp.",
      },
    ],
  }
];

export interface AdminBreadcrumbInfo {
  groupTitle?: string;
  parentLabel?: string;
  parentHref?: string;
  pageTitle: string;
  description: string;
}

export function resolveAdminRouteMeta(pathname: string): AdminBreadcrumbInfo {
  if (pathname === "/admin") {
    return {
      pageTitle: ADMIN_TOP_NAV_ITEM.label,
      description: ADMIN_TOP_NAV_ITEM.description ?? "",
    };
  }

  for (const group of ADMIN_NAV_GROUPS) {
    for (const item of group.items) {
      if (item.href && (pathname === item.href || pathname.startsWith(`${item.href}/`))) {
        return {
          groupTitle: group.title,
          pageTitle: item.label,
          description: item.description ?? "",
        };
      }

      if (item.children) {
        for (const child of item.children) {
          if (pathname === child.href || pathname.startsWith(`${child.href}/`)) {
            return {
              groupTitle: group.title,
              parentLabel: item.label,
              parentHref: "/admin/attributes",
              pageTitle: child.label,
              description: child.description,
            };
          }
        }
      }
    }
  }

  if (pathname.startsWith("/admin/attributes")) {
    return {
      groupTitle: "Quản lý cửa hàng",
      pageTitle: "Thuộc tính sản phẩm",
      description: "Quản lý các nhóm thuộc tính của điện thoại.",
    };
  }

  return {
    pageTitle: "Quản trị hệ thống",
    description: "Không gian quản lý vận hành cửa hàng điện thoại.",
  };
}
