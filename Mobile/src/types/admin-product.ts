import type { PagedModelMetadata, SpringPagedModel } from "@/types/admin-order";

export type { PagedModelMetadata, SpringPagedModel };

export type AdminProductTrashMode = "active" | "disable" | "all";

export type AdminProductSort =
  | "newest"
  | "oldest"
  | "name_asc"
  | "name_desc"
  | "sold_desc";

export interface AdminProductFilterParams {
  keyword?: string;
  status?: number | null;
  inStock?: boolean | null;
  trash?: AdminProductTrashMode;
  sort?: AdminProductSort;
  page?: number;
  size?: number;
}

export interface AdminProductVariantResponse {
  maPhienBanSP: number;
  masp: number | null;
  romId: number | null;
  romLabel: string | null;
  ramId: number | null;
  ramLabel: string | null;
  mausacId: number | null;
  colorName: string | null;
  giaNhap: number | null;
  originalPrice: number | null;
  stockQuantity: number | null;
  sale: number | null;
  price: number | null;
  discountPercent: number | null;
  inStock: boolean | null;
}

export interface AdminProductResponse {
  id: number;
  name: string;
  slug: string | null;
  hinhAnh: string | null;
  image: string | null;
  brand: string | null;
  categoryType: string | null;
  price: number | null;
  originalPrice: number | null;
  discountPercent: number | null;
  stockQuantity: number | null;
  soldCount: number | null;
  reviewCount: number | null;
  inStock: boolean | null;
  keySpecs?: string[];
  highlights?: string[];
  collections: string[] | null;
  variants: AdminProductVariantResponse[] | null;

  xuatXuId: number | null;
  tenXuatXu: string | null;
  thuongHieuId: number | null;
  khuVucKhoId: number | null;
  tenKhuVucKho: string | null;
  soLuongNhap: number | null;
  promo: string | null;
  sortDesc: string | null;
  detail: string | null;
  tongSao: number | null;
  diemTrungBinhSao: number | null;
  created: string | null;
  createdBy: string | null;
  modified: string | null;
  modifiedBy: string | null;
  trash: string | null;
  status: number | null;

  os: string | null;
  releaseYear: number | null;
  chipset: string | null;
  expandableStorage: boolean | null;
  batteryMah: number | null;
  chargeW: number | null;
  screenInch: number | null;
  resolutionW: number | null;
  resolutionH: number | null;
  panel: string | null;
  refreshHz: number | null;
  brightnessNitsPeak: number | null;
  rearMainMp: number | null;
  ois: boolean | null;
  weightG: number | null;
  ipRating: string | null;
  nfc: boolean | null;
  has5g: boolean | null;
  wifiGen: string | null;
  stereoSpeaker: boolean | null;
  headphoneJack: boolean | null;

  specs: Record<string, unknown> | null;
}

export interface ProductStatusActionResponse {
  id: number;
  status?: number;
  message: string;
}

export interface ProductImportItemPayload {
  variantId: number;
  quantity: number;
  unitPrice: number;
  startImei: number;
}

export interface ProductImportRequestPayload {
  supplierId: number;
  items: ProductImportItemPayload[];
}

export interface ProductImportResponseItem {
  variantId: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  imeiCount: number;
  stockAfter: number;
}

export interface ProductImportResponse {
  phieuNhapId: number;
  supplierId: number;
  supplierName: string;
  totalAmount: number;
  totalQuantity: number;
  items: ProductImportResponseItem[];
}

export interface NhaCungCapResponse {
  id: number;
  tenNhaCungCap: string;
  diaChi: string | null;
  email: string | null;
  soDienThoai: string | null;
  status: number | null;
  trash: string | null;
  deleteAt: string | null;
}

export const ADMIN_PRODUCT_STATUS_OPTIONS: {
  value: string;
  label: string;
}[] = [
  { value: "", label: "Tất cả" },
  { value: "1", label: "Đang bán" },
  { value: "0", label: "Ngừng bán" },
];

export const ADMIN_PRODUCT_STOCK_OPTIONS: {
  value: string;
  label: string;
}[] = [
  { value: "", label: "Tất cả" },
  { value: "true", label: "Còn hàng" },
  { value: "false", label: "Hết hàng" },
];

export function parseProductImages(
  hinhAnh?: string | null,
  fallbackImage?: string | null
): string[] {
  const urls = (hinhAnh ?? "")
    .split(",")
    .map((u) => u.trim())
    .filter((u) => u.length > 0);
  if (urls.length > 0) {
    return Array.from(new Set(urls));
  }
  if (fallbackImage && fallbackImage.trim().length > 0) {
    return [fallbackImage.trim()];
  }
  return [];
}

export function formatVariantLabel(v?: AdminProductVariantResponse | null): string {
  if (!v) return "Mặc định";
  const ramText = v.ramLabel ? String(v.ramLabel).trim() : "";
  const romText = v.romLabel ? String(v.romLabel).trim() : "";
  const formattedRam =
    ramText && !ramText.toUpperCase().includes("GB")
      ? `${ramText} GB`
      : ramText;
  const memParts = [formattedRam || null, romText || null].filter(Boolean);
  const memText = memParts.length > 0 ? memParts.join(" / ") : "Tiêu chuẩn";
  const colorText = v.colorName?.trim() || "Mặc định";
  return `${memText} • ${colorText}`;
}

export function safeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}
