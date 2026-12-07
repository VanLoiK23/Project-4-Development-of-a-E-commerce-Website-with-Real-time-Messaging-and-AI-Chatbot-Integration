import axiosClient from "@/api/axiosClient";
import {
  FILTER_OPTIONS,
  ProductFilterState,
  buildProductQuery,
} from "@/constants/filters";
import { transformProductPage } from "@/lib/adapters/product";
import { MOCK_PRODUCTS } from "@/mocks/home";
import { Product, SpecsFilter, StorageVariant, FilterOptions, } from "@/types/product";
import { formatDate } from "@/lib/formatters";
import {
  ProductDetailData,
  ProductReview,
  ReviewAspectTag,
} from "@/types/product-detail";
import { SentimentType } from "@/types/absa";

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
    const res = await axiosClient.get<any>(`products?${query}`);
    const parsed = transformProductPage(res.data);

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
    console.warn(
      "Failed to fetch products from backend, falling back to mock:",
      error?.message
    );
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

export async function fetchProductsPage(
  filterState: ProductFilterState,
  options: FetchOptions = {}
): Promise<ApiResponse<ProductsData>> {
  return getProductsData(options, filterState);
}

export interface ProductsResponse {
  ok: boolean;
  data: Product[];
  total?: number;
  page?: number;
  pageSize?: number;
}

interface ProductDetailApiVariant {
  maPhienBanSP?: number | null;
  romId?: number | null;
  romLabel?: string | null;
  rom?: number | null;
  ramId?: number | null;
  ramLabel?: string | null;
  ram?: number | null;
  mausacId?: number | null;
  colorName?: string | null;
  originalPrice?: number | null;
  giaXuat?: number | null;
  stockQuantity?: number | null;
  soLuongTon?: number | null;
  price?: number | null;
  priceSale?: number | null;
  discountPercent?: number | null;
  inStock?: boolean | null;
  hinhAnh?: string | null;
}

interface ProductDetailApiComment {
  id: number;
  userHash?: string | null;
  userName?: string | null;
  hoten?: string | null;
  userAvatar?: string | null;
  content?: string | null;
  rate?: number | null;
  img?: string | null;
  hasMedia?: number | null;
  helpfulCount?: number | null;
  variantLabel?: string | null;
  verified?: number | null;
  ngayDanhGia?: string | null;
  scrapedAt?: string | null;
  absaAspects?: unknown;
}

interface ProductDetailApiResponse {
  id: number;
  name: string;
  slug: string;
  hinhAnh?: string | null;
  image?: string | null;
  brand?: string | null;
  categoryType?: string | null;
  price?: number | null;
  originalPrice?: number | null;
  discountPercent?: number | null;
  stockQuantity?: number | null;
  soldCount?: number | null;
  reviewCount?: number | null;
  inStock?: boolean | null;
  keySpecs?: string[] | null;
  highlights?: string[] | null;
  specsFilter?: Record<string, unknown> | null;
  absaOverall?: { score?: number; sentiment?: string } | null;
  aspects?: {
    aspectKey: string;
    displayName: string;
    score: number;
    sentiment: string;
    mentionCount: number;
  }[] | null;
  collections?: string[] | null;
  variants?: ProductDetailApiVariant[] | null;
  sortDesc?: string | null;
  detail?: string | null;
  diemTrungBinhSao?: number | null;
  tongSao?: number | null;
  listcomment?: ProductDetailApiComment[] | null;
  os?: string | null;
  releaseYear?: number | null;
  chipset?: string | null;
  expandableStorage?: boolean | null;
  batteryMah?: number | null;
  chargeW?: number | null;
  screenInch?: number | null;
  resolutionW?: number | null;
  resolutionH?: number | null;
  panel?: string | null;
  refreshHz?: number | null;
  brightnessNitsPeak?: number | null;
  rearMainMp?: number | null;
  ois?: boolean | null;
  weightG?: number | null;
  ipRating?: string | null;
  nfc?: boolean | null;
  has5g?: boolean | null;
  wifiGen?: string | null;
  stereoSpeaker?: boolean | null;
  headphoneJack?: boolean | null;
  specs?: Record<string, unknown> | null;
}

interface ProductPageApiResponse {
  content?: ProductDetailApiResponse[];
  _embedded?: {
    productResponseList?: ProductDetailApiResponse[];
  };
}

interface ProductReviewsApiResponse {
  content?: ProductDetailApiComment[];
  number?: number;
  totalPages?: number;
  totalElements?: number;
  size?: number;
}

export interface ProductReviewsPage {
  reviews: ProductReview[];
  page: number;
  totalPages: number;
  totalElements: number;
  size: number;
}

export type ProductReviewsResult =
  | { ok: true; data: ProductReviewsPage }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readSpecString(
  specs: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = specs[key];
  return typeof value === "string" ? value : undefined;
}

function readSpecNumber(
  specs: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = specs[key];
  return typeof value === "number" ? value : undefined;
}

function readSpecBoolean(
  specs: Record<string, unknown>,
  key: string,
): boolean | undefined {
  const value = specs[key];
  return typeof value === "boolean" ? value : undefined;
}

function readSpecStringArray(
  specs: Record<string, unknown>,
  key: string,
): string[] | undefined {
  const value = specs[key];
  return Array.isArray(value) && value.every((item) => typeof item === "string")
    ? value
    : undefined;
}

function mapSentiment(value: unknown): { sentiment: SentimentType; label: string } {
  if (value === 3 || value === "3" || value === "POSITIVE" || value === "positive") {
    return { sentiment: "POSITIVE", label: "Tích cực" };
  }
  if (value === 2 || value === "2" || value === "NEUTRAL" || value === "neutral") {
    return { sentiment: "NEUTRAL", label: "Trung tính" };
  }
  if (value === 1 || value === "1" || value === "NEGATIVE" || value === "negative") {
    return { sentiment: "NEGATIVE", label: "Tiêu cực" };
  }
  return { sentiment: "POSITIVE", label: "Tích cực" };
}

function mapAspectName(value: string): string {
  switch (value.trim().toUpperCase()) {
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
      return value || "Tổng quan";
  }
}

function parseReviewAspects(rawAspects: unknown): ReviewAspectTag[] {
  if (!rawAspects) return [];

  let parsed: unknown = rawAspects;
  if (typeof rawAspects === "string") {
    try {
      parsed = JSON.parse(rawAspects) as unknown;
    } catch (error) {
      console.warn("Could not parse review ABSA aspects:", error);
      return [];
    }
  }

  const mapAspect = (raw: unknown, fallbackKey = ""): ReviewAspectTag | null => {
    if (!isRecord(raw)) return null;
    const aspectCode =
      typeof raw.a === "string"
        ? raw.a
        : typeof raw.aspect === "string"
          ? raw.aspect
          : typeof raw.name === "string"
            ? raw.name
            : fallbackKey;
    const sentimentValue = raw.s ?? raw.sentiment ?? raw.label;
    const mapped = mapSentiment(sentimentValue);
    return {
      aspect: mapAspectName(aspectCode),
      label: typeof raw.label === "string" ? raw.label : mapped.label,
      score:
        typeof raw.score === "number"
          ? raw.score
          : sentimentValue === 3
            ? 5
            : sentimentValue === 2
              ? 3
              : 1,
      sentiment: mapped.sentiment,
    };
  };

  if (Array.isArray(parsed)) {
    return parsed
      .map((item) => mapAspect(item))
      .filter((item): item is ReviewAspectTag => item !== null);
  }
  if (!isRecord(parsed)) return [];

  return Object.entries(parsed)
    .map(([key, value]) => {
      if (isRecord(value)) {
        return mapAspect({ ...value, aspect: value.aspect ?? key }, key);
      }
      return mapAspect({ sentiment: value, aspect: key }, key);
    })
    .filter((item): item is ReviewAspectTag => item !== null);
}

function toProductReview(
  comment: ProductDetailApiComment,
  index: number,
): ProductReview {
  const dateValue = comment.ngayDanhGia || comment.scrapedAt;
  const createdAt = dateValue ? formatDate(dateValue) : "Gần đây";
  const userHash = comment.userHash;

  return {
    id: comment.id || index + 1,
    userName:
      comment.hoten ||
      comment.userName ||
      (userHash ? `Khách hàng ${userHash.slice(0, 6)}` : "Khách hàng"),
    userAvatar: comment.userAvatar ?? undefined,
    rate: comment.rate ?? 5,
    content: comment.content ?? "",
    verified: comment.verified === 1 || Boolean(comment.verified),
    hasMedia: comment.hasMedia === 1 || Boolean(comment.img),
    img: comment.img ?? undefined,
    helpfulCount: comment.helpfulCount ?? 0,
    variantLabel: comment.variantLabel ?? undefined,
    createdAt,
    aspects: parseReviewAspects(comment.absaAspects),
  };
}

export async function getProducts(params?: {
  page?: number;
  pageSize?: number;
  brand?: string;
  categoryType?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}): Promise<ProductsResponse> {
  const response = await axiosClient.get("/products", { params });
  return response.data;
}

function toProductDetailData(product: ProductDetailApiResponse): ProductDetailData {
  if (!product || !product.name || !product.slug) {
    throw new Error("Dữ liệu sản phẩm từ API không hợp lệ");
  }

  const specs = product.specs ?? {};
  const collections = product.collections ?? [];
  const imageList = (product.hinhAnh ?? "")
    .split(",")
    .map((image) => image.trim())
    .filter(
      (image) =>
        image.startsWith("http://") ||
        image.startsWith("https://") ||
        image.startsWith("/"),
    );
  const image = product.image || imageList[0] || "";
  const sourceVariants = product.variants ?? [];
  const rawVariants = sourceVariants.map((variant, index) => {
    const variantId = variant.maPhienBanSP ?? index + 1;
    const stockQuantity = variant.stockQuantity ?? variant.soLuongTon ?? 10;
    const colorName = variant.colorName ?? "Tiêu chuẩn";
    const romLabel = variant.romLabel || (variant.rom ? `${variant.rom} GB` : "256 GB");
    const ramLabel = variant.ramLabel || (variant.ram ? `${variant.ram} GB` : "8 GB");
    const colorNameKey = colorName.toLowerCase().replace(/\s+/g, "-");

    return {
      id: String(variantId),
      maPhienBanSP: variantId,
      romId: variant.romId ?? undefined,
      romLabel,
      ramId: variant.ramId ?? undefined,
      ramLabel,
      mausacId: variant.mausacId ?? undefined,
      colorName,
      colorSwatch: {
        key: colorNameKey || String(variantId),
        name: colorName,
        tokenOrClass: getColorSwatchClass(colorName),
      },
      price: variant.price ?? variant.priceSale ?? product.price ?? 0,
      originalPrice: variant.originalPrice ?? variant.giaXuat ?? undefined,
      discountPercent: variant.discountPercent ?? product.discountPercent ?? undefined,
      stockQuantity,
      inStock: variant.inStock ?? stockQuantity > 0,
      image:
        variant.hinhAnh ||
        (imageList.length > 0 ? imageList[index % imageList.length] : undefined),
    };
  });

  const variantsByStorage = new Map<string, StorageVariant>();
  rawVariants.forEach((variant) => {
    const existing = variantsByStorage.get(variant.romLabel);
    const swatch = variant.colorSwatch;
    const colorSwatch = {
      key: swatch.key,
      name: variant.colorName,
      tokenOrClass: swatch.tokenOrClass,
      maPhienBanSp: variant.maPhienBanSP,
    };
    if (existing) {
      if (!existing.colors.some((color) => color.name === variant.colorName)) {
        existing.colors.push(colorSwatch);
      }
      return;
    }
    variantsByStorage.set(variant.romLabel, {
      id: variant.id,
      maPhienBanSp: variant.maPhienBanSP,
      storageLabel: variant.romLabel,
      price: variant.price,
      originalPrice: variant.originalPrice,
      discountPercent: variant.discountPercent,
      inStock: variant.inStock,
      colors: [colorSwatch],
    });
  });
  const variants = Array.from(variantsByStorage.values());
  const aspects = (product.aspects ?? []).map((aspect) => ({
    aspectKey: aspect.aspectKey,
    displayName: aspect.displayName,
    score: aspect.score,
    sentiment: mapSentiment(aspect.sentiment).sentiment,
    mentionCount: aspect.mentionCount,
    confidence: 0.95,
  }));
  const specsFilter: SpecsFilter = {
    ramGb:
      typeof product.specsFilter?.ramGb === "number"
        ? product.specsFilter.ramGb
        : undefined,
    storageGb:
      typeof product.specsFilter?.storageGb === "number"
        ? product.specsFilter.storageGb
        : undefined,
    refreshHz:
      typeof product.specsFilter?.refreshHz === "number"
        ? product.specsFilter.refreshHz
        : undefined,
    resolution:
      typeof product.specsFilter?.resolution === "string"
        ? product.specsFilter.resolution
        : undefined,
    chargingTier:
      typeof product.specsFilter?.chargingTier === "string"
        ? product.specsFilter.chargingTier
        : undefined,
    os:
      typeof product.specsFilter?.os === "string"
        ? product.specsFilter.os
        : undefined,
  };
  const sentiment = product.absaOverall?.sentiment;
  const numberOfReviews = product.reviewCount ?? 0;
  const absaScore = product.absaOverall?.score ?? 4.5;
  const keySpecs = product.keySpecs?.length
    ? product.keySpecs
    : [
      product.chipset || readSpecString(specs, "chipset") || "Hiệu năng ổn định",
      product.batteryMah || readSpecNumber(specs, "battery_mah")
        ? `${product.batteryMah ?? readSpecNumber(specs, "battery_mah")} mAh`
        : "Pin bền bỉ",
      product.refreshHz || readSpecNumber(specs, "refresh_hz")
        ? `${product.refreshHz ?? readSpecNumber(specs, "refresh_hz")}Hz`
        : "Màn hình sắc nét",
    ];

  return {
    id: String(product.id),
    slug: product.slug,
    name: product.name,
    brand: product.brand ?? "",
    categoryType: product.categoryType || collections[0] || "mid",
    image,
    price: product.price ?? rawVariants[0]?.price ?? 0,
    originalPrice: product.originalPrice ?? undefined,
    discountPercent: product.discountPercent ?? undefined,
    soldCount: product.soldCount ?? 0,
    keySpecs,
    specsFilter,
    absaOverall: {
      score: absaScore,
      sentiment:
        sentiment === "POSITIVE" || sentiment === "NEGATIVE"
          ? sentiment
          : "NEUTRAL",
    },
    reviewCount: numberOfReviews,
    aspects,
    collections,
    variants,
    inStock: product.inStock ?? false,
    hinhAnh: product.hinhAnh ?? image,
    images: imageList.length > 0 ? imageList : image ? [image] : [],
    rawVariants,
    sortDesc: product.sortDesc ?? undefined,
    detail: product.detail ?? undefined,
    diemTrungBinhSao: product.diemTrungBinhSao ?? absaScore,
    tongSao: product.tongSao ?? undefined,
    comments: (product.listcomment ?? []).map(toProductReview),
    stockQuantity: product.stockQuantity ?? 0,
    highlights:
      product.highlights ?? readSpecStringArray(specs, "special_features") ?? [],
    os: product.os ?? readSpecString(specs, "os"),
    releaseYear: product.releaseYear ?? undefined,
    chipset: product.chipset ?? readSpecString(specs, "chipset"),
    cpuSpeed: readSpecString(specs, "cpu_speed"),
    gpu: readSpecString(specs, "gpu"),
    expandableStorage:
      product.expandableStorage ?? readSpecBoolean(specs, "expandable_storage"),
    availableStorage: readSpecString(specs, "available_storage") ??
      readSpecNumber(specs, "available_storage"),
    batteryMah:
      product.batteryMah ?? readSpecNumber(specs, "battery_mah"),
    chargeW: product.chargeW ?? readSpecNumber(specs, "charge_w"),
    chargingTech: readSpecString(specs, "charging_tech"),
    screenInch: product.screenInch ?? readSpecNumber(specs, "screen_inch"),
    resolutionW: product.resolutionW ?? readSpecNumber(specs, "resolution_w"),
    resolutionH: product.resolutionH ?? readSpecNumber(specs, "resolution_h"),
    panel: product.panel ?? readSpecString(specs, "panel"),
    refreshHz: product.refreshHz ?? readSpecNumber(specs, "refresh_hz"),
    brightnessNitsPeak:
      product.brightnessNitsPeak ?? readSpecNumber(specs, "brightness_nits_peak"),
    rearMainMp: product.rearMainMp ?? readSpecNumber(specs, "rear_main_mp"),
    frontCameraMp: readSpecNumber(specs, "front_camera_mp"),
    ois: product.ois ?? readSpecBoolean(specs, "ois"),
    weightG: product.weightG ?? readSpecNumber(specs, "weight_g"),
    dimensions: readSpecString(specs, "dimensions"),
    frameMaterial: readSpecString(specs, "frame_material"),
    backMaterial: readSpecString(specs, "back_material"),
    ipRating: product.ipRating ?? readSpecString(specs, "ip_rating"),
    nfc: product.nfc ?? readSpecBoolean(specs, "nfc"),
    has5g: product.has5g ?? readSpecBoolean(specs, "has_5g"),
    wifiGen: product.wifiGen ?? readSpecString(specs, "wifi_gen"),
    sim: readSpecString(specs, "sim"),
    stereoSpeaker:
      product.stereoSpeaker ?? readSpecBoolean(specs, "stereo_speaker"),
    headphoneJack:
      product.headphoneJack ?? readSpecBoolean(specs, "headphone_jack"),
    specialFeatures:
      readSpecStringArray(specs, "special_features") ?? product.highlights ?? [],
    specs,
  };
}

export async function getProductBySlug(
  slug: string,
  options?: { state?: "default" | "error" },
): Promise<ProductDetailData> {
  const response = await axiosClient.get<ProductDetailApiResponse>(
    `/products/${encodeURIComponent(slug)}`,
    {
      params: options,
    },
  );
  return toProductDetailData(response.data);
}

export async function getRelatedProducts(
  currentSlug: string,
  brand?: string,
  limit = 4,
): Promise<Product[]> {
  const response = await axiosClient.get<ProductPageApiResponse>("/products");
  const content =
    response.data._embedded?.productResponseList ??
    response.data.content ??
    [];
  const others = content
    .map(toProductDetailData)
    .filter((product) => product.slug !== currentSlug);
  const sameBrand = brand
    ? others.filter(
      (product) => product.brand.toLowerCase() === brand.toLowerCase(),
    )
    : [];
  return (sameBrand.length >= limit ? sameBrand : others).slice(0, limit);
}

export async function getProductReviews(options: {
  slug: string;
  page?: number;
  limit?: number;
  rating?: number | null;
  aspect?: string | null;
}): Promise<ProductReviewsResult> {
  const page = options.page ?? 1;
  const limit = options.limit ?? 5;

  try {
    const response = await axiosClient.get<ProductReviewsApiResponse>(
      `/products/${encodeURIComponent(options.slug)}/reviews`,
      {
        params: {
          page,
          limit,
          sortBy: "ngay_danhgia",
          ...(options.rating != null ? { rating: options.rating } : {}),
          ...(options.aspect ? { aspect: options.aspect } : {}),
        },
      },
    );
    const body = response.data;
    const reviews = (body.content ?? []).map(toProductReview);
    return {
      ok: true,
      data: {
        reviews,
        page: (body.number ?? page - 1) + 1,
        totalPages: body.totalPages ?? 1,
        totalElements: body.totalElements ?? reviews.length,
        size: body.size ?? limit,
      },
    };
  } catch (error) {
    const message =
      isRecord(error) && typeof error.message === "string"
        ? error.message
        : "Không thể tải danh sách đánh giá.";
    console.error("Failed to load product reviews:", error);
    return { ok: false, error: message };
  }
}

function getColorSwatchClass(colorName: string): string {
  const lower = colorName.toLowerCase();
  if (lower.includes("đen") || lower.includes("black")) return "bg-slate-900";
  if (lower.includes("trắng") || lower.includes("white")) return "bg-white";
  if (lower.includes("xanh") || lower.includes("blue")) return "bg-blue-600";
  if (lower.includes("vàng") || lower.includes("gold")) return "bg-amber-400";
  if (lower.includes("tím") || lower.includes("purple")) return "bg-purple-600";
  if (lower.includes("đỏ") || lower.includes("red")) return "bg-rose-600";
  if (lower.includes("hồng") || lower.includes("pink")) return "bg-pink-300";
  return "bg-slate-400";
}
