import { Product, FilterOptions } from "@/types/product";
import { HomeData, Recommendation, Post } from "@/types/home";
import { FILTER_OPTIONS } from "@/constants/filters";

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "p1",
    slug: "iphone-16-pro-max",
    name: "iPhone 16 Pro Max 256GB",
    brand: "iPhone",
    categoryType: "flagship",
    image: "/images/phones/iphone-16-pro-max.webp",
    price: 34990000,
    originalPrice: 36990000,
    discountPercent: 5,
    soldCount: 3300,
    keySpecs: ["Apple A18 Pro", "Pin 33h video", 'Màn hình 120Hz 6.9"'],
    specsFilter: {
      ramGb: 8,
      storageGb: 256,
      refreshHz: 120,
      resolution: "Retina (iPhone)",
      chargingTier: "Sạc nhanh (từ 20W)",
      productType: "iPhone (iOS)",
      highlights: ["Điện thoại AI cao cấp", "Kháng nước IP68"],
    },
    absaOverall: { score: 4.8, sentiment: "POSITIVE" },
    reviewCount: 1420,
    aspects: [
      {
        aspectKey: "battery",
        displayName: "Thời lượng pin",
        score: 4.9,
        sentiment: "POSITIVE",
        mentionCount: 890,
        confidence: 0.98,
      },
      {
        aspectKey: "performance",
        displayName: "Hiệu năng",
        score: 4.9,
        sentiment: "POSITIVE",
        mentionCount: 750,
        confidence: 0.96,
      },
      {
        aspectKey: "camera",
        displayName: "Camera",
        score: 4.8,
        sentiment: "POSITIVE",
        mentionCount: 920,
        confidence: 0.97,
      },
    ],
    collections: ["flagship"],
    variants: [
      {
        id: "v1-256",
        storageLabel: "256 GB",
        price: 34990000,
        originalPrice: 36990000,
        discountPercent: 5,
        inStock: true,
        colors: [
          {
            key: "titan-sa-mac",
            name: "Titan Sa Mạc",
            tokenOrClass: "bg-amber-200",
          },
          {
            key: "titan-den",
            name: "Titan Đen",
            tokenOrClass: "bg-slate-900",
          },
        ],
      },
      {
        id: "v1-512",
        storageLabel: "512 GB",
        price: 40990000,
        originalPrice: 42990000,
        discountPercent: 4,
        inStock: true,
        colors: [
          {
            key: "titan-sa-mac",
            name: "Titan Sa Mạc",
            tokenOrClass: "bg-amber-200",
          },
        ],
      },
    ],
    inStock: true,
  },
  {
    id: "p2",
    slug: "samsung-galaxy-s24-ultra",
    name: "Samsung Galaxy S24 Ultra 12GB 256GB",
    brand: "SAMSUNG",
    categoryType: "flagship",
    image: "/images/phones/samsung-galaxy-s24-ultra.webp",
    price: 29990000,
    originalPrice: 33990000,
    discountPercent: 12,
    soldCount: 2850,
    keySpecs: [
      "Snapdragon 8 Gen 3 for Galaxy",
      "5000 mAh 45W",
      "Màn hình 120Hz 2K+",
    ],
    specsFilter: {
      ramGb: 12,
      storageGb: 256,
      refreshHz: 120,
      resolution: "2K+",
      chargingTier: "Sạc siêu nhanh (từ 60W)",
      productType: "Điện thoại AI",
      highlights: ["Điện thoại AI cao cấp", "Camera 200MP", "Kháng nước IP68"],
    },
    absaOverall: { score: 4.7, sentiment: "POSITIVE" },
    reviewCount: 1180,
    aspects: [
      {
        aspectKey: "camera",
        displayName: "Camera",
        score: 4.9,
        sentiment: "POSITIVE",
        mentionCount: 840,
        confidence: 0.98,
      },
      {
        aspectKey: "performance",
        displayName: "Hiệu năng",
        score: 4.8,
        sentiment: "POSITIVE",
        mentionCount: 680,
        confidence: 0.96,
      },
      {
        aspectKey: "battery",
        displayName: "Thời lượng pin",
        score: 4.6,
        sentiment: "POSITIVE",
        mentionCount: 520,
        confidence: 0.92,
      },
    ],
    collections: ["flagship"],
    variants: [
      {
        id: "v2-256",
        storageLabel: "256 GB",
        price: 29990000,
        originalPrice: 33990000,
        discountPercent: 12,
        inStock: true,
        colors: [
          {
            key: "xam-titan",
            name: "Xám Titan",
            tokenOrClass: "bg-slate-300",
          },
          {
            key: "den-titan",
            name: "Đen Titan",
            tokenOrClass: "bg-slate-900",
          },
        ],
      },
    ],
    inStock: true,
  },
  {
    id: "p3",
    slug: "xiaomi-14-ultra",
    name: "Xiaomi 14 Ultra 16GB 512GB Leica",
    brand: "Xiaomi",
    categoryType: "flagship",
    image: "/images/phones/xiaomi-14-ultra.webp",
    price: 26990000,
    originalPrice: 31990000,
    discountPercent: 15,
    soldCount: 1200,
    keySpecs: [
      "Snapdragon 8 Gen 3",
      "5000 mAh Sạc 90W",
      "Quad Camera Leica 50MP",
    ],
    specsFilter: {
      ramGb: 16,
      storageGb: 512,
      refreshHz: 120,
      resolution: "2K+",
      chargingTier: "Sạc siêu nhanh (từ 60W)",
      productType: "Android",
      highlights: ["Camera 200MP", "Điện thoại AI cao cấp"],
    },
    absaOverall: { score: 4.6, sentiment: "POSITIVE" },
    reviewCount: 650,
    aspects: [
      {
        aspectKey: "camera",
        displayName: "Camera",
        score: 4.9,
        sentiment: "POSITIVE",
        mentionCount: 540,
        confidence: 0.98,
      },
      {
        aspectKey: "performance",
        displayName: "Hiệu năng",
        score: 4.7,
        sentiment: "POSITIVE",
        mentionCount: 420,
        confidence: 0.94,
      },
      {
        aspectKey: "battery",
        displayName: "Thời lượng pin",
        score: 4.3,
        sentiment: "POSITIVE",
        mentionCount: 310,
        confidence: 0.9,
      },
    ],
    collections: ["flagship"],
    variants: [
      {
        id: "v3-512",
        storageLabel: "512 GB",
        price: 26990000,
        originalPrice: 31990000,
        discountPercent: 15,
        inStock: true,
        colors: [
          { key: "den", name: "Đen Giả Da", tokenOrClass: "bg-slate-900" },
        ],
      },
    ],
    inStock: true,
  },
  {
    id: "p4",
    slug: "vivo-x100-pro",
    name: "vivo X100 Pro 16GB 512GB ZEISS",
    brand: "vivo",
    categoryType: "upperMid",
    image: "/images/phones/vivo-x100-pro.webp",
    price: 18990000,
    originalPrice: 21990000,
    discountPercent: 13,
    soldCount: 940,
    keySpecs: ["Dimensity 9300", "5400 mAh Sạc 100W", "Ống kính Zeiss APO"],
    specsFilter: {
      ramGb: 16,
      storageGb: 512,
      refreshHz: 120,
      resolution: "1.5K+",
      chargingTier: "Sạc siêu nhanh (từ 60W)",
      productType: "Android",
      highlights: ["Kháng nước IP68"],
    },
    absaOverall: { score: 4.6, sentiment: "POSITIVE" },
    reviewCount: 480,
    aspects: [
      {
        aspectKey: "camera",
        displayName: "Camera",
        score: 4.9,
        sentiment: "POSITIVE",
        mentionCount: 410,
        confidence: 0.98,
      },
      {
        aspectKey: "battery",
        displayName: "Thời lượng pin",
        score: 4.7,
        sentiment: "POSITIVE",
        mentionCount: 320,
        confidence: 0.93,
      },
    ],
    collections: ["upperMid"],
    variants: [
      {
        id: "v4-512",
        storageLabel: "512 GB",
        price: 18990000,
        originalPrice: 21990000,
        discountPercent: 13,
        inStock: true,
        colors: [
          {
            key: "xanh-sao",
            name: "Xanh Ánh Sao",
            tokenOrClass: "bg-blue-600",
          },
        ],
      },
    ],
    inStock: true,
  },
];

export const MOCK_POSTS: Post[] = [
  {
    id: "post-1",
    slug: "danh-gia-thuc-te-pin-iphone-16-pro-max",
    title:
      "Đánh giá thực tế thời lượng pin iPhone 16 Pro Max qua 890 phản hồi người dùng",
    excerpt:
      "Tổng hợp các khía cạnh tiêu hao pin khi quay phim 4K, chơi game nặng và sử dụng hỗn hợp theo phân tích ABSA.",
    cover: "/images/blog/battery-test.webp",
    publishedAt: "2026-11-20T08:00:00Z",
    category: "Đánh giá chi tiết",
  },
  {
    id: "post-2",
    slug: "so-sanh-camera-s24-ultra-va-vivo-x100-pro",
    title:
      "So sánh ảnh chân dung và zoom đêm: S24 Ultra hay vivo X100 Pro chân thực hơn?",
    excerpt:
      "Dữ liệu phân tích 1.250 nhận xét thực tế về độ chi tiết và màu da giữa ống kính Leica, Zeiss và Galaxy.",
    cover: "/images/blog/camera-comparison.webp",
    publishedAt: "2026-11-18T10:30:00Z",
    category: "So sánh công nghệ",
  },
  {
    id: "post-3",
    slug: "top-smartphone-gaming-khong-nong-may-2026",
    title:
      "Top 4 smartphone hiệu năng cao giữ nhiệt độ dưới 40°C khi chơi game liên tục",
    excerpt:
      "Bảng xếp hạng điểm tản nhiệt ABSA được cộng đồng game thủ xác nhận qua các tựa game đồ họa nặng.",
    cover: "/images/blog/gaming-thermal.webp",
    publishedAt: "2026-11-15T14:15:00Z",
    category: "Cẩm nang chọn mua",
  },
];

export const MOCK_FILTER_OPTIONS: FilterOptions = FILTER_OPTIONS;

export const MOCK_HOME_DATA: HomeData = {
  collections: {
    flagship: MOCK_PRODUCTS.filter((p) => p.categoryType === "flagship"),
    upperMid: MOCK_PRODUCTS.filter((p) => p.categoryType === "upperMid"),
    mid: MOCK_PRODUCTS.filter((p) => p.categoryType === "mid"),
    gaming: MOCK_PRODUCTS.filter((p) => p.categoryType === "gaming"),
  },
  allProducts: MOCK_PRODUCTS,
  aspectLeaders: [
    {
      aspectKey: "battery",
      displayName: "Thời lượng pin",
      products: [MOCK_PRODUCTS[0], MOCK_PRODUCTS[1], MOCK_PRODUCTS[3]],
    },
    {
      aspectKey: "camera",
      displayName: "Camera & Chụp ảnh",
      products: [MOCK_PRODUCTS[1], MOCK_PRODUCTS[2], MOCK_PRODUCTS[3]],
    },
    {
      aspectKey: "performance",
      displayName: "Hiệu năng & Tản nhiệt",
      products: [MOCK_PRODUCTS[0], MOCK_PRODUCTS[1], MOCK_PRODUCTS[2]],
    },
  ],
  posts: MOCK_POSTS,
  filterOptions: MOCK_FILTER_OPTIONS,
  slides: [],
};

export const MOCK_RECOMMENDATIONS: Recommendation[] = [
  {
    product: MOCK_PRODUCTS[0],
    matchPercent: 96,
    reasons: [
      {
        aspectKey: "battery",
        text: "Pin 4.9/5 · xuất sắc cho nhu cầu dùng cả ngày không sạc",
      },
    ],
  },
  {
    product: MOCK_PRODUCTS[1],
    matchPercent: 94,
    reasons: [
      {
        aspectKey: "camera",
        text: "Camera 4.9/5 · chụp sắc nét và xử lý AI đa tác vụ",
      },
    ],
  },
];
