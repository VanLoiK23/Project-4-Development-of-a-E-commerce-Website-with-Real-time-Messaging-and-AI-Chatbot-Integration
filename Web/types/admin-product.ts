import type { PagedModelMetadata, SpringPagedModel } from "@/types/admin-account";

export type { PagedModelMetadata, SpringPagedModel };

export type AdminProductTrashMode = "active" | "disable" | "all";

export type AdminProductSort =
  | "newest"
  | "oldest"
  | "name_asc"
  | "name_desc"
  | "sold_desc";

/**
 * Mirrors Backend `ProductFilter` query parameters for `GET /api/admin/products`.
 */
export interface AdminProductFilterParams {
  keyword?: string;
  status?: number | null;
  inStock?: boolean | null;
  trash?: AdminProductTrashMode;
  sort?: AdminProductSort;
  page?: number;
  size?: number;
}

/**
 * Mirrors Backend `ProductVariantResponse` (note `@JsonProperty` renames).
 */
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

/**
 * Mirrors Backend `ProductResponse` (note `@JsonProperty` renames).
 */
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

/**
 * Mirrors Backend `ProductVariantRequest`.
 */
export interface ProductVariantRequestPayload {
  maPhienBanSP?: number;
  masp?: number;
  romId?: number | null;
  ramId?: number | null;
  mausacId?: number | null;
  giaNhap?: number | null;
  giaXuat: number;
  soLuongTon?: number;
  sale?: number | null;
  priceSale?: number | null;
}

/**
 * Mirrors Backend `ProductRequest` (explicitly omits `promo` and `detail` per specification).
 */
export interface ProductRequestPayload {
  id?: number;
  tenSanPham: string;
  alias?: string;
  hinhAnh?: string;
  xuatXuId?: number | null;
  thuongHieuId?: number | null;
  khuVucKhoId?: number | null;
  sortDesc?: string;
  status?: number;
  collection?: string;

  os?: string;
  releaseYear?: number | null;
  chipset?: string;
  expandableStorage?: boolean | null;
  batteryMah?: number | null;
  chargeW?: number | null;
  screenInch?: number | null;
  resolutionW?: number | null;
  resolutionH?: number | null;
  panel?: string;
  refreshHz?: number | null;
  brightnessNitsPeak?: number | null;
  rearMainMp?: number | null;
  ois?: boolean | null;
  weightG?: number | null;
  ipRating?: string;
  nfc?: boolean | null;
  has5g?: boolean | null;
  wifiGen?: string;
  stereoSpeaker?: boolean | null;
  headphoneJack?: boolean | null;

  specs?: Record<string, unknown>;
  variants: ProductVariantRequestPayload[];
}

export interface ProductStatusActionResponse {
  id: number;
  status?: number;
  message: string;
}

/**
 * Mirrors Backend `ProductImportRequest`.
 */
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

/**
 * Mirrors Backend `ProductImportResponse`.
 */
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

/**
 * Mirrors Backend `NhaCungCapResponse`.
 */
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

/**
 * Attribute & Warehouse Response DTOs from Backend.
 */
export interface CategoryResponse {
  maThuongHieu: number;
  tenThuongHieu: string;
  image: string | null;
  status: number | null;
  trash: string | null;
  deleteAt: string | null;
}

export interface XuatXuResponse {
  maXuatXu: number;
  tenXuatXu: string;
  status: number | null;
  trash: string | null;
  deleteAt: string | null;
}

export interface ColorResponse {
  maMauSac: number;
  tenMauSac: string;
  status: number | null;
  trash: string | null;
  deletedAt: string | null;
}

export interface RamResponse {
  maDungLuongRam: number;
  kichThuocRam: number;
  status: number | null;
  trash: string | null;
  deletedAt: string | null;
}

export interface RomResponse {
  maDungLuongRom: number;
  kichThuocRom: number;
  status: number | null;
  trash: string | null;
  deletedAt: string | null;
}

export interface KhuVucKhoResponse {
  maKhuVuc: number;
  tenKhuVuc: string;
  ghiChu: string | null;
  status: number | null;
  trash: string | null;
  deleteAt: string | null;
}

export interface AdminProductLookupData {
  brands: CategoryResponse[];
  origins: XuatXuResponse[];
  colors: ColorResponse[];
  rams: RamResponse[];
  roms: RomResponse[];
  warehouses: KhuVucKhoResponse[];
  failedSources: string[];
}

export const ADMIN_PRODUCT_SORT_OPTIONS: {
  value: AdminProductSort;
  label: string;
}[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "oldest", label: "Cũ nhất" },
  { value: "name_asc", label: "Tên A → Z" },
  { value: "name_desc", label: "Tên Z → A" },
  { value: "sold_desc", label: "Bán chạy nhất" },
];

/**
 * Parses comma-separated `hinhAnh` string into unique image URLs.
 */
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

/**
 * Formats variant configuration summary (e.g. "8 GB / 256 GB - Đen").
 */
export function formatVariantLabel(v: AdminProductVariantResponse): string {
  const memParts = [
    v.ramLabel ? `${v.ramLabel} GB` : null,
    v.romLabel || null,
  ].filter(Boolean);
  const memText = memParts.length > 0 ? memParts.join(" / ") : "Tiêu chuẩn";
  const colorText = v.colorName?.trim() || "Mặc định";
  return `${memText} • ${colorText}`;
}
