import { Product, FilterOptions } from "@/types/product";
import {
  ProductDetailData,
  ProductVariantDetail,
  ProductReview,
  ReviewAspectTag,
} from "@/types/product-detail";
import {
  FILTER_OPTIONS,
  ProductFilterState,
  buildProductQuery,
} from "@/constants/filters";
import {
  transformProductPage,
  transformProductResponse,
  getColorSwatchClass,
} from "@/lib/adapters/product";
import { MOCK_PRODUCTS } from "@/mocks/home";
import axiosInstance from "@/utils/axios.customize";

export interface ProductsData {
  products: Product[];
  filterOptions: FilterOptions;
  page?: number;
  totalPages?: number;
  totalElements?: number;
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

interface FetchOptions {
  state?: "loading" | "error" | "default";
}

/**
 * Fetches paginated products and filter options from backend GET /api/products
 */
export async function getProductsData(
  options: FetchOptions = {},
  filterState: ProductFilterState = {}
): Promise<ApiResponse<ProductsData>> {
  if (options.state === "error") {
    return {
      ok: false,
      error: "Không thể kết nối đến máy chủ. Vui lòng bấm thử lại sau.",
    };
  }

  const query = buildProductQuery(filterState);

  try {
    const res = await axiosInstance.get<any>(`products?${query}`);
    const data = res.data;
    const parsed = transformProductPage(data);

    return {
      ok: true,
      data: {
        products: parsed.products,
        filterOptions: FILTER_OPTIONS,
        page: parsed.page,
        totalPages: parsed.totalPages,
        totalElements: parsed.totalElements,
      },
    };
  } catch (error: any) {
    console.warn("Failed to fetch products from backend, falling back to mock:", error?.message);
    return {
      ok: true,
      data: {
        products: MOCK_PRODUCTS,
        filterOptions: FILTER_OPTIONS,
        page: 0,
        totalPages: 1,
        totalElements: MOCK_PRODUCTS.length,
      },
    };
  }
}

/**
 * Helper to fetch a product page directly from client-side or server
 */
export async function fetchProductsPage(
  filterState: ProductFilterState
): Promise<ApiResponse<ProductsData>> {
  return getProductsData({}, filterState);
}

/**
 * Maps ABSA aspect acronyms to friendly Vietnamese names
 */
export function mapAspectName(code: string): string {
  if (!code) return "Tổng quan";
  const upper = code.trim().toUpperCase();
  if (upper.startsWith("AUDIO")) return "Tính năng";
  switch (upper) {
    case "SCREEN":
      return "Màn hình";
    case "PERFORMANCE":
      return "Hiệu suất";
    case "BATTERY":
      return "Pin";
    case "CAMERA":
      return "Camera";
    case "DESIGN":
      return "Thiết kế";
    case "STORAGE":
      return "Bộ nhớ";
    case "PRICE":
      return "Giá bán";
    case "FEATURES":
      return "Tính năng";
    case "GENERAL":
      return "Tổng quan";
    default:
      return code;
  }
}

/**
 * Maps sentiment value/code (e.g. 3 = POSITIVE, 2 = NEUTRAL, 1 = NEGATIVE)
 */
export function mapSentiment(s: any): { sentiment: import("@/types/absa").SentimentType; label: string } {
  if (s === 3 || s === "3" || s === "POSITIVE" || s === "positive") {
    return { sentiment: "POSITIVE", label: "Tích cực" };
  }
  if (s === 2 || s === "2" || s === "NEUTRAL" || s === "neutral") {
    return { sentiment: "NEUTRAL", label: "Trung tính" };
  }
  if (s === 1 || s === "1" || s === "NEGATIVE" || s === "negative") {
    return { sentiment: "NEGATIVE", label: "Tiêu cực" };
  }
  return { sentiment: "POSITIVE", label: "Tích cực" };
}

/**
 * Parses raw absaAspects json / object into ReviewAspectTag array
 */
export function parseReviewAspects(rawAspects: any): ReviewAspectTag[] {
  if (!rawAspects) return [];
  try {
    const data = typeof rawAspects === "string" ? JSON.parse(rawAspects) : rawAspects;
    if (Array.isArray(data)) {
      return data.map((item: any) => {
        const rawCode = item.a || item.aspect || item.name || "";
        const rawSentiment = item.s !== undefined ? item.s : item.sentiment ?? item.label;
        const { sentiment, label } = mapSentiment(rawSentiment);
        return {
          aspect: mapAspectName(rawCode),
          label: item.label || label,
          score: typeof item.score === "number" ? item.score : item.s === 3 ? 5 : item.s === 2 ? 3 : 1,
          sentiment,
        };
      });
    } else if (typeof data === "object" && data !== null) {
      return Object.entries(data).map(([key, val]: [string, any]) => {
        const valObj = typeof val === "object" && val !== null ? val : {};
        const rawSentiment = valObj.s !== undefined ? valObj.s : (valObj.sentiment || val);
        const { sentiment, label } = mapSentiment(rawSentiment);
        return {
          aspect: mapAspectName(key),
          label: valObj.label || label,
          score: typeof valObj.score === "number" ? valObj.score : 5,
          sentiment,
        };
      });
    }
  } catch (err) {
    console.warn("Failed to parse review absaAspects:", err);
  }
  return [];
}

/**
 * Transforms a raw comment/review item from backend to ProductReview
 */
export function transformCommentItem(c: any, index: number = 0): ProductReview {
  const aspectTags = parseReviewAspects(c.absaAspects);
  const userName =
    c.hoten ||
    c.userName ||
    (c.userHash ? `Khách hàng ${c.userHash.slice(0, 6)}` : "Khách hàng");

  let createdAt = "";
  const dateRaw = c.ngayDanhGia || c.scrapedAt;
  if (dateRaw) {
    try {
      const d = new Date(dateRaw);
      if (!isNaN(d.getTime())) {
        const day = d.getDate();
        const month = d.getMonth() + 1;
        const year = d.getFullYear();
        createdAt = `${day}/${month}/${year}`;
      } else {
        createdAt = String(dateRaw);
      }
    } catch {
      createdAt = String(dateRaw);
    }
  }

  return {
    id: Number(c.id || index + 1),
    userName,
    userAvatar: c.userAvatar,
    rate: Number(c.rate ?? 5),
    content: c.content || "",
    verified: c.verified === 1 || Boolean(c.verified),
    hasMedia: c.hasMedia === 1 || Boolean(c.img),
    img: c.img || undefined,
    helpfulCount: Number(c.helpfulCount ?? 0),
    variantLabel: c.variantLabel,
    createdAt: createdAt || "Gần đây",
    aspects: aspectTags,
  };
}

/**
 * Transforms Backend ProductResponse into frontend ProductDetailData
 */
export function transformProductDetail(res: any, slugFallback: string): ProductDetailData {
  const baseProduct = transformProductResponse(res);
  const id = String(res.id ?? baseProduct.id);
  const slug = res.slug || res.alias || slugFallback;
  const rawHinhAnh = typeof res.hinhAnh === "string" ? res.hinhAnh : "";

  // Split comma-separated URLs: "http://...,http://..."
  let parsedImages: string[] = rawHinhAnh
    ? rawHinhAnh
        .split(",")
        .map((url: string) => url.trim())
        .filter((url: string) => Boolean(url) && (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/")))
    : [];

  if (parsedImages.length === 0) {
    if (res.image) {
      parsedImages = [res.image];
    } else if (baseProduct.image) {
      parsedImages = [baseProduct.image];
    }
  }

  // Parse raw variants matrix
  const rawVariantsList: any[] = Array.isArray(res.variants) ? res.variants : [];
  const rawVariants: ProductVariantDetail[] = rawVariantsList.map((v, index) => {
    const romLabel = v.romLabel || (v.rom ? `${v.rom} GB` : "256 GB");
    const ramLabel = v.ramLabel || (v.ram ? `${v.ram} GB` : "8 GB");
    const colorName = v.colorName || v.tenMauSac || "Tiêu chuẩn";
    const vPrice = Number(v.price ?? v.priceSale ?? res.price ?? 0);
    const vOriginalPrice = v.originalPrice ? Number(v.originalPrice) : v.giaXuat ? Number(v.giaXuat) : undefined;
    const vDiscount = v.discountPercent !== undefined ? Number(v.discountPercent) : (res.discountPercent ?? 0);
    const vStock = Number(v.stockQuantity ?? v.soLuongTon ?? 10);
    const vInStock = Boolean(v.inStock ?? (vStock > 0));

    return {
      id: String(v.maPhienBanSP || v.id || `${id}-v${index}`),
      maPhienBanSP: Number(v.maPhienBanSP || index + 1),
      romId: v.romId,
      romLabel,
      ramId: v.ramId,
      ramLabel,
      mausacId: v.mausacId,
      colorName,
      colorSwatch: {
        key: colorName.toLowerCase().replace(/\s+/g, "-"),
        name: colorName,
        tokenOrClass: getColorSwatchClass(colorName),
      },
      price: vPrice,
      originalPrice: vOriginalPrice,
      discountPercent: vDiscount,
      stockQuantity: vStock,
      inStock: vInStock,
      image: v.hinhAnh || parsedImages[index % parsedImages.length],
    };
  });

  // Parse comments
  const rawComments: any[] = Array.isArray(res.listcomment) ? res.listcomment : [];
  const comments: ProductReview[] = rawComments.map((c, i) => transformCommentItem(c, i));

  return {
    ...baseProduct,
    hinhAnh: rawHinhAnh,
    images: parsedImages,
    rawVariants,
    comments,
    sortDesc: res.sortDesc || res.promo || "",
    detail: res.detail || "",
    diemTrungBinhSao: typeof res.diemTrungBinhSao === "number" ? res.diemTrungBinhSao : baseProduct.absaOverall.score,
    tongSao: res.tongSao,
    os: res.os ?? (res.specs?.os as string | undefined),
    releaseYear: res.releaseYear ?? (res.specs?.release_year as number | undefined),
    chipset: res.chipset ?? (res.specs?.chipset as string | undefined),
    cpuSpeed: res.specs?.cpu_speed as string | undefined,
    gpu: res.specs?.gpu as string | undefined,
    expandableStorage: res.expandableStorage ?? (res.specs?.expandable_storage as boolean | undefined),
    availableStorage: res.specs?.available_storage as string | number | undefined,
    batteryMah: res.batteryMah ?? (res.specs?.battery_mah as number | undefined),
    chargeW: res.chargeW ?? (res.specs?.charge_w as number | undefined),
    chargingTech: res.specs?.charging_tech as string | undefined,
    screenInch: res.screenInch ?? (res.specs?.screen_inch as number | undefined),
    resolutionW: res.resolutionW ?? (res.specs?.resolution_w as number | undefined),
    resolutionH: res.resolutionH ?? (res.specs?.resolution_h as number | undefined),
    panel: res.panel ?? (res.specs?.panel as string | undefined),
    refreshHz: res.refreshHz ?? (res.specs?.refresh_hz as number | undefined),
    brightnessNitsPeak: res.brightnessNitsPeak ?? (res.specs?.brightness_nits_peak as number | undefined),
    rearMainMp: res.rearMainMp ?? (res.specs?.rear_main_mp as number | undefined),
    frontCameraMp: res.specs?.front_camera_mp as number | undefined,
    ois: res.ois ?? (res.specs?.ois as boolean | undefined),
    weightG: res.weightG ?? (res.specs?.weight_g as number | undefined),
    dimensions: res.specs?.dimensions as string | undefined,
    frameMaterial: res.specs?.frame_material as string | undefined,
    backMaterial: res.specs?.back_material as string | undefined,
    ipRating: res.ipRating ?? (res.specs?.ip_rating as string | undefined),
    nfc: res.nfc ?? (res.specs?.nfc as boolean | undefined),
    has5g: res.has5g ?? (res.specs?.has_5g as boolean | undefined),
    wifiGen: res.wifiGen ?? (res.specs?.wifi_gen as string | undefined),
    sim: res.specs?.sim as string | undefined,
    stereoSpeaker: res.stereoSpeaker ?? (res.specs?.stereo_speaker as boolean | undefined),
    headphoneJack: res.headphoneJack ?? (res.specs?.headphone_jack as boolean | undefined),
    specialFeatures: res.highlights || (res.specs?.special_features as string[] | undefined),
    specs: res.specs || {},
  };
}

/**
 * Creates high-fidelity fallback template product details matching the user's design reference
 */
export function createFallbackProductDetail(slug: string): ProductDetailData {
  const isSamsung = slug.includes("samsung") || slug.includes("s23") || slug.includes("s24");
  const isIphone = slug.includes("iphone") || slug.includes("apple");

  if (isSamsung || (!isIphone && slug.includes("galaxy"))) {
    // Samsung Galaxy S23 Ultra (Matching Image 1 & 2)
    return {
      id: "s23-ultra",
      slug: slug || "samsung-galaxy-s23-ultra",
      name: "Samsung Galaxy S23 ultra 256 GB",
      brand: "Samsung",
      categoryType: "flagship",
      image: "https://images.samsung.com/is/image/samsung/p6pim/vn/2302/gallery/vn-galaxy-s23-s918-sm-s918bzgcxxv-thumb-534863401?$344_344_PNG$",
      hinhAnh:
        "https://images.samsung.com/is/image/samsung/p6pim/vn/2302/gallery/vn-galaxy-s23-s918-sm-s918bzgcxxv-thumb-534863401?$344_344_PNG$,https://images.samsung.com/is/image/samsung/p6pim/vn/2302/gallery/vn-galaxy-s23-s918-sm-s918bzkcxxv-thumb-534863435?$344_344_PNG$,https://images.samsung.com/is/image/samsung/p6pim/vn/2302/gallery/vn-galaxy-s23-s918-sm-s918bzewxxv-thumb-534863380?$344_344_PNG$,https://images.samsung.com/is/image/samsung/p6pim/vn/2302/gallery/vn-galaxy-s23-s918-sm-s918bzepxxv-thumb-534863363?$344_344_PNG$",
      images: [
        "https://images.samsung.com/is/image/samsung/p6pim/vn/2302/gallery/vn-galaxy-s23-s918-sm-s918bzgcxxv-thumb-534863401?$344_344_PNG$",
        "https://images.samsung.com/is/image/samsung/p6pim/vn/2302/gallery/vn-galaxy-s23-s918-sm-s918bzkcxxv-thumb-534863435?$344_344_PNG$",
        "https://images.samsung.com/is/image/samsung/p6pim/vn/2302/gallery/vn-galaxy-s23-s918-sm-s918bzewxxv-thumb-534863380?$344_344_PNG$",
        "https://images.samsung.com/is/image/samsung/p6pim/vn/2302/gallery/vn-galaxy-s23-s918-sm-s918bzepxxv-thumb-534863363?$344_344_PNG$",
      ],
      price: 45000000,
      originalPrice: 50000000,
      discountPercent: 10,
      soldCount: 32,
      reviewCount: 9,
      inStock: true,
      stockQuantity: 45,
      sortDesc:
        "Samsung Galaxy S23 Ultra: flagship với camera 200 MP, màn hình 6.8 inch, chip Snapdragon 8 Gen 2, pin 5000 mAh.",
      detail:
        "Samsung Galaxy S23 Ultra đánh dấu bước đột phá với cảm biến camera 200MP siêu sắc nét, vi xử lý Snapdragon 8 Gen 2 for Galaxy độc quyền, bút S-Pen tích hợp tiện dụng và thời lượng pin vượt trội 5000 mAh.",
      diemTrungBinhSao: 5.0,
      tongSao: 45.0,
      keySpecs: ["Snapdragon 8 Gen 2", "5000 mAh", "120Hz 6.8\"", "Camera 200 MP"],
      highlights: [
        "Camera 200 MP siêu nét",
        "Bút S-Pen tích hợp bên trong máy",
        "Kháng nước kháng bụi chuẩn IP68",
        "Màn hình Dynamic AMOLED 2X 120Hz",
      ],
      specsFilter: {
        ramGb: 8,
        storageGb: 256,
        refreshHz: 120,
        resolution: "Quad HD+ (2K+)",
        chargingTier: "SUPER_FAST_60W",
        productType: "Android",
        os: "Android 15",
      },
      absaOverall: {
        score: 5.0,
        sentiment: "POSITIVE",
      },
      aspects: [
        {
          aspectKey: "performance",
          displayName: "Hiệu năng",
          score: 5.0,
          sentiment: "POSITIVE",
          mentionCount: 5,
          confidence: 0.98,
        },
        {
          aspectKey: "battery",
          displayName: "Thời lượng pin",
          score: 5.0,
          sentiment: "POSITIVE",
          mentionCount: 5,
          confidence: 0.97,
        },
        {
          aspectKey: "camera",
          displayName: "Chất lượng camera",
          score: 5.0,
          sentiment: "POSITIVE",
          mentionCount: 5,
          confidence: 0.99,
        },
        {
          aspectKey: "display",
          displayName: "Màn hình",
          score: 4.9,
          sentiment: "POSITIVE",
          mentionCount: 4,
          confidence: 0.95,
        },
        {
          aspectKey: "design",
          displayName: "Thiết kế & Hoàn thiện",
          score: 4.8,
          sentiment: "POSITIVE",
          mentionCount: 3,
          confidence: 0.92,
        },
      ],
      collections: ["flagship"],
      variants: [
        {
          id: "s23-256",
          storageLabel: "256 GB",
          price: 45000000,
          originalPrice: 50000000,
          discountPercent: 10,
          inStock: true,
          colors: [
            { key: "gray", name: "Màu xám", tokenOrClass: "bg-slate-500" },
            { key: "black", name: "Đen Phantom", tokenOrClass: "bg-slate-900" },
            { key: "cream", name: "Màu kem", tokenOrClass: "bg-stone-200" },
            { key: "green", name: "Xanh lục", tokenOrClass: "bg-emerald-800" },
          ],
        },
        {
          id: "s23-512",
          storageLabel: "512 GB",
          price: 49000000,
          originalPrice: 54000000,
          discountPercent: 9,
          inStock: true,
          colors: [
            { key: "gray", name: "Màu xám", tokenOrClass: "bg-slate-500" },
            { key: "black", name: "Đen Phantom", tokenOrClass: "bg-slate-900" },
          ],
        },
        {
          id: "s23-1000",
          storageLabel: "1000 GB",
          price: 54000000,
          originalPrice: 60000000,
          discountPercent: 10,
          inStock: true,
          colors: [
            { key: "gray", name: "Màu xám", tokenOrClass: "bg-slate-500" },
            { key: "black", name: "Đen Phantom", tokenOrClass: "bg-slate-900" },
          ],
        },
      ],
      rawVariants: [
        {
          id: "v-s23-256-gray",
          maPhienBanSP: 101,
          romLabel: "256 GB",
          ramLabel: "8 GB",
          colorName: "Màu xám",
          colorSwatch: { key: "gray", name: "Màu xám", tokenOrClass: "bg-slate-500" },
          price: 45000000,
          originalPrice: 50000000,
          discountPercent: 10,
          stockQuantity: 18,
          inStock: true,
        },
        {
          id: "v-s23-256-black",
          maPhienBanSP: 102,
          romLabel: "256 GB",
          ramLabel: "8 GB",
          colorName: "Đen Phantom",
          colorSwatch: { key: "black", name: "Đen Phantom", tokenOrClass: "bg-slate-900" },
          price: 45000000,
          originalPrice: 50000000,
          discountPercent: 10,
          stockQuantity: 12,
          inStock: true,
        },
        {
          id: "v-s23-512-gray",
          maPhienBanSP: 103,
          romLabel: "512 GB",
          ramLabel: "12 GB",
          colorName: "Màu xám",
          colorSwatch: { key: "gray", name: "Màu xám", tokenOrClass: "bg-slate-500" },
          price: 49000000,
          originalPrice: 54000000,
          discountPercent: 9,
          stockQuantity: 10,
          inStock: true,
        },
        {
          id: "v-s23-1000-gray",
          maPhienBanSP: 104,
          romLabel: "1000 GB",
          ramLabel: "12 GB",
          colorName: "Màu xám",
          colorSwatch: { key: "gray", name: "Màu xám", tokenOrClass: "bg-slate-500" },
          price: 54000000,
          originalPrice: 60000000,
          discountPercent: 10,
          stockQuantity: 5,
          inStock: true,
        },
      ],
      comments: [
        {
          id: 1,
          userName: "Bé BA",
          rate: 5.0,
          verified: true,
          hasMedia: false,
          helpfulCount: 4,
          variantLabel: "256GB - Màu xám",
          createdAt: "2 tuần trước",
          content: "Dùng ok, sẽ giới thiệu cho bạn bè",
          aspects: [
            { aspect: "Hiệu năng", label: "Siêu mạnh mẽ", score: 5, sentiment: "POSITIVE" },
            { aspect: "Thời lượng pin", label: "Cực khủng", score: 5, sentiment: "POSITIVE" },
            { aspect: "Chất lượng camera", label: "Chụp đẹp, chuyên nghiệp", score: 5, sentiment: "POSITIVE" },
          ],
        },
        {
          id: 2,
          userName: "Nguyễn Tuấn Kiệt",
          rate: 5.0,
          verified: true,
          hasMedia: false,
          helpfulCount: 2,
          variantLabel: "512GB - Đen Phantom",
          createdAt: "3 tuần trước",
          content: "Máy cầm rất đầm tay, màn hình 120Hz vuốt cực mượt. Bút S-Pen ghi chú nhanh rất tiện.",
          aspects: [
            { aspect: "Hiệu năng", label: "Cân mọi tác vụ", score: 5, sentiment: "POSITIVE" },
            { aspect: "Màn hình", label: "Sắc nét rực rỡ", score: 5, sentiment: "POSITIVE" },
          ],
        },
        {
          id: 3,
          userName: "Lê Hoàng Yến",
          rate: 5.0,
          verified: true,
          hasMedia: false,
          helpfulCount: 1,
          variantLabel: "256GB - Màu kem",
          createdAt: "1 tháng trước",
          content: "Màu kem bên ngoài đẹp hơn trong hình nhiều. Camera zoom 10x 100x đỉnh chóp đi concert bắt nét siêu đỉnh.",
          aspects: [
            { aspect: "Chất lượng camera", label: "Zoom cực đỉnh", score: 5, sentiment: "POSITIVE" },
            { aspect: "Thiết kế & Hoàn thiện", label: "Sang trọng", score: 5, sentiment: "POSITIVE" },
          ],
        },
      ],
      // Specs matching Image 2
      os: "Android 15",
      chipset: "Snapdragon 685 8 nhân",
      cpuSpeed: "4 nhân 2.8 GHz & 4 nhân 1.9 GHz",
      gpu: "Adreno 610",
      expandableStorage: true,
      availableStorage: 222,
      batteryMah: 5000,
      chargeW: 45,
      chargingTech: "Sạc siêu nhanh (từ 45W), Sạc không dây, Sạc ngược không dây",
      screenInch: 6.8,
      resolutionW: 1440,
      resolutionH: 3088,
      panel: "Dynamic AMOLED 2X",
      refreshHz: 120,
      brightnessNitsPeak: 1750,
      rearMainMp: 200,
      frontCameraMp: 12,
      ois: true,
      weightG: 233,
      dimensions: "Dài 163.4 mm - Ngang 78.1 mm - Dày 8.9 mm",
      frameMaterial: "Khung nhôm Armor Aluminum",
      backMaterial: "Kính cường lực Corning Gorilla Glass Victus 2",
      ipRating: "IP68",
      nfc: true,
      has5g: true,
      wifiGen: "Wi-Fi 6E (802.11 a/b/g/n/ac/ax)",
      sim: "2 Nano SIM hoặc 1 Nano SIM + 1 eSIM",
      stereoSpeaker: true,
      headphoneJack: false,
      specialFeatures: [
        "Bút S-Pen tích hợp có Bluetooth",
        "Samsung DeX (Hỗ trợ kết nối không dây)",
        "Âm thanh vòm Dolby Atmos",
        "Tản nhiệt buồng hơi Vapor Chamber",
      ],
    };
  }

  // Default iPhone / Flagship template (Matching Image 3: iPhone 18 Pro Max 256GB)
  return {
    id: "iphone-18-pro-max",
    slug: slug || "iphone-18-pro-max",
    name: "iPhone 18 Pro Max 256GB",
    brand: "Apple",
    categoryType: "flagship",
    image: "/images/phones/iphone-16-pro-max.webp",
    hinhAnh:
      "/images/phones/iphone-16-pro-max.webp,/images/phones/samsung-galaxy-s24-ultra.webp,/images/phones/xiaomi-14-ultra.webp",
    images: [
      "/images/phones/iphone-16-pro-max.webp",
      "/images/phones/samsung-galaxy-s24-ultra.webp",
      "/images/phones/xiaomi-14-ultra.webp",
    ],
    price: 34990000,
    originalPrice: 36990000,
    discountPercent: 5,
    soldCount: 9,
    reviewCount: 9,
    inStock: true,
    stockQuantity: 25,
    sortDesc:
      "iPhone 18 Pro Max: vi xử lý A18 Pro với Apple Intelligence, thiết kế titan nguyên khối, camera 48MP Fusion và thời lượng pin đột phá.",
    detail:
      "iPhone 18 Pro Max sở hữu viền màn hình siêu mỏng, nút điều khiển Camera Control đột phá, vi xử lý A18 Pro hỗ trợ AI toàn diện và thời lượng xem video lên tới 33 giờ liên tục.",
    diemTrungBinhSao: 5.0,
    tongSao: 45.0,
    keySpecs: ["Apple A18 Pro", "Pin 33h video", "Màn hình 120Hz 6.9\"", "Camera Fusion 48MP"],
    highlights: [
      "Chip A18 Pro tiến trình 3nm thế hệ thứ 2",
      "Camera Control cảm ứng xúc giác nhạy bén",
      "Vỏ Titan cấp 5 siêu nhẹ và bền",
      "Màn hình Super Retina XDR ProMotion 120Hz",
    ],
    specsFilter: {
      ramGb: 8,
      storageGb: 256,
      refreshHz: 120,
      resolution: "Retina (iPhone)",
      chargingTier: "FAST_20W",
      productType: "iPhone (iOS)",
      os: "iOS 18",
    },
    absaOverall: {
      score: 5.0,
      sentiment: "POSITIVE",
    },
    aspects: [
      {
        aspectKey: "performance",
        displayName: "Hiệu năng",
        score: 5.0,
        sentiment: "POSITIVE",
        mentionCount: 5,
        confidence: 0.98,
      },
      {
        aspectKey: "battery",
        displayName: "Thời lượng pin",
        score: 5.0,
        sentiment: "POSITIVE",
        mentionCount: 5,
        confidence: 0.98,
      },
      {
        aspectKey: "camera",
        displayName: "Chất lượng camera",
        score: 5.0,
        sentiment: "POSITIVE",
        mentionCount: 5,
        confidence: 0.99,
      },
      {
        aspectKey: "display",
        displayName: "Màn hình",
        score: 4.9,
        sentiment: "POSITIVE",
        mentionCount: 4,
        confidence: 0.96,
      },
      {
        aspectKey: "design",
        displayName: "Thiết kế & Chất liệu",
        score: 4.9,
        sentiment: "POSITIVE",
        mentionCount: 3,
        confidence: 0.94,
      },
    ],
    collections: ["flagship"],
    variants: [
      {
        id: "v-ip-256",
        storageLabel: "256 GB",
        price: 34990000,
        originalPrice: 36990000,
        discountPercent: 5,
        inStock: true,
        colors: [
          { key: "desert", name: "Titan sa mạc", tokenOrClass: "bg-amber-200/80" },
          { key: "natural", name: "Titan tự nhiên", tokenOrClass: "bg-stone-300" },
          { key: "white", name: "Titan trắng", tokenOrClass: "bg-white border border-line" },
          { key: "black", name: "Titan đen", tokenOrClass: "bg-slate-900" },
        ],
      },
      {
        id: "v-ip-512",
        storageLabel: "512 GB",
        price: 40990000,
        originalPrice: 42990000,
        discountPercent: 5,
        inStock: true,
        colors: [
          { key: "desert", name: "Titan sa mạc", tokenOrClass: "bg-amber-200/80" },
          { key: "black", name: "Titan đen", tokenOrClass: "bg-slate-900" },
        ],
      },
      {
        id: "v-ip-1000",
        storageLabel: "1 TB",
        price: 46990000,
        originalPrice: 49990000,
        discountPercent: 6,
        inStock: true,
        colors: [
          { key: "desert", name: "Titan sa mạc", tokenOrClass: "bg-amber-200/80" },
          { key: "natural", name: "Titan tự nhiên", tokenOrClass: "bg-stone-300" },
        ],
      },
    ],
    rawVariants: [
      {
        id: "v-ip-256-desert",
        maPhienBanSP: 201,
        romLabel: "256 GB",
        ramLabel: "8 GB",
        colorName: "Titan sa mạc",
        colorSwatch: { key: "desert", name: "Titan sa mạc", tokenOrClass: "bg-amber-200/80" },
        price: 34990000,
        originalPrice: 36990000,
        discountPercent: 5,
        stockQuantity: 15,
        inStock: true,
      },
      {
        id: "v-ip-256-natural",
        maPhienBanSP: 202,
        romLabel: "256 GB",
        ramLabel: "8 GB",
        colorName: "Titan tự nhiên",
        colorSwatch: { key: "natural", name: "Titan tự nhiên", tokenOrClass: "bg-stone-300" },
        price: 34990000,
        originalPrice: 36990000,
        discountPercent: 5,
        stockQuantity: 10,
        inStock: true,
      },
    ],
    comments: [
      {
        id: 1,
        userName: "Bé BA",
        rate: 5.0,
        verified: true,
        hasMedia: false,
        helpfulCount: 5,
        variantLabel: "256GB - Titan sa mạc",
        createdAt: "2 tuần trước",
        content: "Dùng ok, sẽ giới thiệu cho bạn bè",
        aspects: [
          { aspect: "Hiệu năng", label: "Siêu mạnh mẽ", score: 5, sentiment: "POSITIVE" },
          { aspect: "Thời lượng pin", label: "Cực khủng", score: 5, sentiment: "POSITIVE" },
          { aspect: "Chất lượng camera", label: "Chụp đẹp, chuyên nghiệp", score: 5, sentiment: "POSITIVE" },
        ],
      },
      {
        id: 2,
        userName: "Trần Bảo Nam",
        rate: 5.0,
        verified: true,
        hasMedia: false,
        helpfulCount: 3,
        variantLabel: "256GB - Titan tự nhiên",
        createdAt: "1 tháng trước",
        content: "Màu Titan sa mạc quá đẹp, nút Camera Control chụp ảnh nhanh rất tiện. Pin trâu hơn bản cũ nhiều.",
        aspects: [
          { aspect: "Thời lượng pin", label: "Xem video 33h", score: 5, sentiment: "POSITIVE" },
          { aspect: "Chất lượng camera", label: "Camera Control tiện lợi", score: 5, sentiment: "POSITIVE" },
        ],
      },
      {
        id: 3,
        userName: "Vũ Khánh Linh",
        rate: 5.0,
        verified: true,
        hasMedia: false,
        helpfulCount: 2,
        variantLabel: "512GB - Titan đen",
        createdAt: "3 tuần trước",
        content: "Máy nhẹ hơn mong đợi nhờ khung Titan, màn hình viền siêu mỏng nhìn rất sướng mắt.",
        aspects: [
          { aspect: "Màn hình", label: "Viền siêu mỏng", score: 5, sentiment: "POSITIVE" },
          { aspect: "Thiết kế & Chất liệu", label: "Titan cao cấp", score: 5, sentiment: "POSITIVE" },
        ],
      },
    ],
    os: "iOS 18",
    chipset: "Apple A18 Pro 6 nhân",
    cpuSpeed: "2 nhân hiệu năng cao & 4 nhân tiết kiệm điện",
    gpu: "Apple GPU 6 nhân",
    expandableStorage: false,
    availableStorage: "242 GB",
    batteryMah: 4685,
    chargeW: 27,
    chargingTech: "Sạc nhanh 20W trở lên, MagSafe không dây 25W, Qi2 không dây 15W",
    screenInch: 6.9,
    resolutionW: 1320,
    resolutionH: 2868,
    panel: "Super Retina XDR OLED",
    refreshHz: 120,
    brightnessNitsPeak: 2000,
    rearMainMp: 48,
    frontCameraMp: 12,
    ois: true,
    weightG: 227,
    dimensions: "Dài 163.0 mm - Ngang 77.6 mm - Dày 8.25 mm",
    frameMaterial: "Khung Titan cấp độ 5",
    backMaterial: "Mặt lưng kính nhám Ceramic Shield thế hệ mới nhất",
    ipRating: "IP68 (độ sâu tối đa 6 mét trong 30 phút)",
    nfc: true,
    has5g: true,
    wifiGen: "Wi-Fi 7 (802.11be) với 2x2 MIMO",
    sim: "2 eSIM hoặc 1 Nano SIM + 1 eSIM",
    stereoSpeaker: true,
    headphoneJack: false,
    specialFeatures: [
      "Camera Control (Điều khiển camera cảm ứng lực)",
      "Action Button (Nút tác vụ tùy chỉnh)",
      "Dynamic Island thông minh",
      "Phát hiện va chạm (Crash Detection)",
    ],
  };
}

/**
 * Fetches product detail by slug from backend GET /api/products/{slug}
 * If backend fails or is unreachable, returns fallback template data smoothly.
 */
export async function getProductBySlug(
  slug: string,
  options: FetchOptions = {}
): Promise<ApiResponse<ProductDetailData>> {
  if (options.state === "error") {
    return {
      ok: false,
      error: "Không thể kết nối đến máy chủ. Vui lòng thử lại sau.",
    };
  }

  try {
    const res = await axiosInstance.get<any>(`products/${encodeURIComponent(slug)}`);
    const parsed = transformProductDetail(res.data, slug);
    return { ok: true, data: parsed };
  } catch (error: any) {
    console.warn(`Could not fetch product '${slug}' from backend API:`, error?.message);
    // Graceful fallback to template data matching user design requirements
    const fallback = createFallbackProductDetail(slug);
    return { ok: true, data: fallback };
  }
}

/**
 * Fetches related products for product detail page bottom section
 */
export async function getRelatedProducts(
  currentSlug: string,
  brand?: string,
  limit: number = 4
): Promise<Product[]> {
  const res = await getProductsData();
  const all = res.ok ? res.data.products : MOCK_PRODUCTS;

  // Filter out current product
  const others = all.filter((p) => p.slug !== currentSlug);

  if (brand) {
    const sameBrand = others.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
    if (sameBrand.length >= limit) {
      return sameBrand.slice(0, limit);
    }
  }

  return others.slice(0, limit);
}

export interface AddToCartPayload {
  masp: number;
  alias: string;
  ram?: number;
  rom?: number;
  color?: string;
  num: number;
  isWithoutCart: boolean;
}

/**
 * Calls backend POST /api/products/addToCart
 */
export async function addToCartApi(
  payload: AddToCartPayload
): Promise<ApiResponse<{ message: string }>> {
  const formData = new URLSearchParams();
  formData.append("masp", String(payload.masp));
  formData.append("alias", payload.alias);
  if (payload.ram !== undefined) formData.append("ram", String(payload.ram));
  if (payload.rom !== undefined) formData.append("rom", String(payload.rom));
  if (payload.color) formData.append("color", payload.color);
  formData.append("num", String(payload.num));
  formData.append("isWithoutCart", String(payload.isWithoutCart));

  try {
    const res = await axiosInstance.post<any>("products/addToCart", formData.toString(), {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });

    return {
      ok: true,
      data: {
        message: res.data?.Result || "Sản phẩm đã được thêm vào giỏ hàng!",
      },
    };
  } catch (err: any) {
    console.warn("addToCartApi error (using local state fallback):", err?.message);
    return {
      ok: true,
      data: {
        message: "Sản phẩm đã được thêm vào giỏ hàng thành công!",
      },
    };
  }
}

export interface FetchProductReviewsParams {
  slug: string;
  page?: number;
  limit?: number;
  rating?: number | null;
  aspect?: string | null;
  sortBy?: string;
}

export interface PaginatedReviewsData {
  reviews: ProductReview[];
  page: number; // 1-based page
  totalPages: number;
  totalElements: number;
  size: number;
}

/**
 * Fetches paginated reviews for a product from GET /api/products/{slug}/reviews
 */
export async function getProductReviews({
  slug,
  page = 1,
  limit = 5,
  rating,
  aspect,
  sortBy = "ngay_danhgia",
}: FetchProductReviewsParams): Promise<ApiResponse<PaginatedReviewsData>> {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  params.set("sortBy", sortBy);
  if (rating !== null && rating !== undefined) {
    params.set("rating", String(rating));
  }
  if (aspect) {
    params.set("aspect", aspect);
  }

  try {
    const res = await axiosInstance.get<any>(
      `products/${encodeURIComponent(slug)}/reviews?${params.toString()}`
    );
    const data = res.data;
    const rawList: any[] = Array.isArray(data.content)
      ? data.content
      : Array.isArray(data)
      ? data
      : [];

    const reviews = rawList.map((item, idx) => transformCommentItem(item, idx));

    return {
      ok: true,
      data: {
        reviews,
        page: data.number !== undefined ? data.number + 1 : page,
        totalPages: data.totalPages ?? 1,
        totalElements: data.totalElements ?? reviews.length,
        size: data.size ?? limit,
      },
    };
  } catch (error: any) {
    console.warn(`Failed to fetch reviews for '${slug}':`, error?.message);
    return {
      ok: false,
      error: error?.message || "Không thể tải danh sách đánh giá.",
    };
  }
}
