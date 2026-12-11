/**
 * Mock data for Storefront Homepage (S1).
 * Notice: This is mock fixture data strictly for frontend demonstration and development.
 */

import { Product, FilterOptions } from "@/types/product";
import { HomeData, Recommendation, Post } from "@/types/home";
import { FILTER_OPTIONS } from "@/constants/filters";


export const MOCK_POSTS: Post[] = [
  {
    id: "post-1",
    slug: "danh-gia-thuc-te-pin-iphone-16-pro-max",
    title: "Đánh giá thực tế thời lượng pin iPhone 16 Pro Max qua 890 phản hồi người dùng",
    excerpt: "Tổng hợp các khía cạnh tiêu hao pin khi quay phim 4K, chơi game nặng và sử dụng hỗn hợp theo phân tích ABSA.",
    cover: "/images/blog/battery-test.webp",
    publishedAt: "2026-11-20T08:00:00Z",
    category: "Đánh giá chi tiết",
  },
  {
    id: "post-2",
    slug: "so-sanh-camera-s24-ultra-va-vivo-x100-pro",
    title: "So sánh ảnh chân dung và zoom đêm: S24 Ultra hay vivo X100 Pro chân thực hơn?",
    excerpt: "Dữ liệu phân tích 1.250 nhận xét thực tế về độ chi tiết và màu da giữa ống kính Leica, Zeiss và Galaxy.",
    cover: "/images/blog/camera-comparison.webp",
    publishedAt: "2026-11-18T10:30:00Z",
    category: "So sánh công nghệ",
  },
  {
    id: "post-3",
    slug: "top-smartphone-gaming-khong-nong-may-2026",
    title: "Top 4 smartphone hiệu năng cao giữ nhiệt độ dưới 40°C khi chơi game liên tục",
    excerpt: "Bảng xếp hạng điểm tản nhiệt ABSA được cộng đồng game thủ xác nhận qua các tựa game đồ họa nặng.",
    cover: "/images/blog/gaming-thermal.webp",
    publishedAt: "2026-11-15T14:15:00Z",
    category: "Cẩm nang chọn mua",
  },
];

export const MOCK_FILTER_OPTIONS: FilterOptions = FILTER_OPTIONS;

export const MOCK_HOME_DATA: HomeData = {
  collections: {
    flagship: [],
    upperMid: [],
    mid: [],
    gaming: [],
  },
  allProducts: [],
  aspectLeaders: [
    {
      aspectKey: "battery",
      displayName: "Thời lượng pin",
      products: [], 
    },
    {
      aspectKey: "camera",
      displayName: "Camera & Chụp ảnh",
      products:[]
    },
    {
      aspectKey: "performance",
      displayName: "Hiệu năng & Tản nhiệt",
      products: []
    },
  ],
  posts: MOCK_POSTS,
  filterOptions: MOCK_FILTER_OPTIONS,
  slides: [],
};

export const MOCK_RECOMMENDATIONS: Recommendation[] = [];
