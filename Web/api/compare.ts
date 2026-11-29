import axiosInstance from "@/utils/axios.customize";

export interface CompareVariant {
  maPhienBanSP: number;
  masp: number;
  romId?: number;
  romLabel?: string;
  ramId?: number;
  ramLabel?: string;
  mausacId?: number;
  colorName?: string;
  giaNhap?: number;
  originalPrice?: number;
  stockQuantity?: number;
  sale?: number;
  price: number;
  discountPercent?: number;
  inStock?: boolean;
}

export interface CompareProductItem {
  id: number;
  name: string;
  slug: string;
  hinhAnh?: string;
  image?: string;
  brand?: string;
  categoryType?: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  stockQuantity?: number;
  soldCount?: number;
  reviewCount?: number;
  inStock?: boolean;
  keySpecs?: string[];
  highlights?: string[];
  specsFilter?: {
    ramGb?: number;
    storageGb?: number;
    refreshHz?: number;
    resolution?: string;
    chargingTier?: string;
    os?: string;
  };
  absaOverall?: {
    score: number;
    sentiment: string;
  };
  aspects?: Array<{
    aspectKey: string;
    displayName: string;
    score: number;
    sentiment: string;
  }>;
  collections?: string[];
  variants: CompareVariant[];
  xuatXuId?: number;
  tenXuatXu?: string;
  thuongHieuId?: number;
  khuVucKhoId?: number;
  tenKhuVucKho?: string;
  soLuongNhap?: number;
  promo?: string;
  sortDesc?: string;
  detail?: string;
  tongSao?: number;
  diemTrungBinhSao?: number;
  status?: number;
  os?: string;
  releaseYear?: number;
  chipset?: string;
  expandableStorage?: boolean;
  batteryMah?: number;
  chargeW?: number;
  screenInch?: number;
  resolutionW?: number;
  resolutionH?: number;
  panel?: string;
  refreshHz?: number;
  brightnessNitsPeak?: number;
  rearMainMp?: number;
  ois?: boolean;
  weightG?: number;
  ipRating?: string;
  nfc?: boolean;
  has5g?: boolean;
  wifiGen?: string;
  stereoSpeaker?: boolean;
  headphoneJack?: boolean;
  specs?: Record<string, unknown>;
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/**
 * Calls Backend compare endpoint:
 * GET /api/products/compare/:slug?variants=102,205
 */
export async function getCompareProducts(
  slugs: string,
  variants?: string
): Promise<ApiResponse<CompareProductItem[]>> {
  if (!slugs || slugs.trim().length === 0) {
    return { ok: false, error: "Vui lòng chọn sản phẩm để so sánh" };
  }

  const queryParam = variants && variants.trim().length > 0 ? `?variants=${variants}` : "";
  const requestPath = `products/compare/${slugs}${queryParam}`;

  try {
    const res = await axiosInstance.get<CompareProductItem[]>(requestPath);
    return { ok: true, data: Array.isArray(res.data) ? res.data : [] };
  } catch (error: unknown) {
    console.error("Failed to fetch compare products:", error);
    const err = error as any;
    const errorMsg =
      err?.message || "Không thể kết nối đến máy chủ so sánh sản phẩm.";
    return { ok: false, error: errorMsg };
  }
}

/**
 * Searches products for the Compare Add Modal using homepage products endpoint.
 * GET /api/products?sort=popular&keyword=...&brands=...
 */
export async function searchProductsForCompare(
  keyword?: string,
  brand?: string
): Promise<ApiResponse<CompareProductItem[]>> {
  const params = new URLSearchParams();
  params.set("sort", "popular");
  if (keyword && keyword.trim().length > 0) {
    params.set("keyword", keyword.trim());
  }
  if (brand && brand !== "Tất cả") {
    params.set("brands", brand.trim());
  }

  try {
    const res = await axiosInstance.get<any>(`products?${params.toString()}`);
    const json = res.data;
    let content: CompareProductItem[] = [];

    if (Array.isArray(json)) {
      content = json;
    } else if (Array.isArray(json.content)) {
      content = json.content;
    } else if (json.data && Array.isArray(json.data.content)) {
      content = json.data.content;
    } else if (json.data && Array.isArray(json.data)) {
      content = json.data;
    }

    return { ok: true, data: content };
  } catch (error: unknown) {
    console.error("Failed to search products for compare:", error);
    const err = error as any;
    return {
      ok: false,
      error: err?.message || "Không thể tải danh sách sản phẩm.",
    };
  }
}
