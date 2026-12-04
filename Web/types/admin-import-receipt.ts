import type { PagedModelMetadata, SpringPagedModel } from "@/types/admin-account";

export type { PagedModelMetadata, SpringPagedModel };

export type ImportReceiptTimeRange =
  | "TODAY"
  | "YESTERDAY"
  | "THIS_WEEK"
  | "THIS_MONTH";

export type ImportReceiptSortField = "thoiGian" | "tongTien" | "id";

export type SortDirection = "asc" | "desc";

export type AdminImportReceiptViewMode = "active" | "archived";

/**
 * Mirrors Backend `CTPhieuNhapResponse` returned inside `PhieuNhapResponse.items`
 * from `GET /api/admin/import-receipts/{id}`.
 */
export interface CTPhieuNhapResponse {
  maPhieuNhap: number;
  maPhienBanSP: number;
  soLuong: number;
  donGia: number;
  maSanPham?: number | null;
  tenSanPham?: string | null;
  hinhAnh?: string | null;
  ramLabel?: string | null;
  romLabel?: string | null;
  mauSac?: string | null;
  phienBan?: string | null;
  thanhTien: number;
  imeis?: number[];
}

/**
 * Mirrors Backend `PhieuNhapResponse` returned by:
 * - `GET /api/admin/import-receipts`
 * - `GET /api/admin/import-receipts/archived`
 * - `GET /api/admin/import-receipts/{id}`
 * - `PATCH /api/admin/import-receipts/{id}/archive`
 * - `PATCH /api/admin/import-receipts/{id}/restore`
 */
export interface PhieuNhapResponse {
  id: number;
  thoiGian: string | null;
  maNhaCungCap: number | null;
  nguoiTaoPhieuNhap: number | null;
  tongTien: number;
  save: string | null;
  tenNhaCungCap?: string | null;
  diaChiNhaCungCap?: string | null;
  tenNguoiTaoPhieu?: string | null;
  tongSoLuong?: number | null;
  items?: CTPhieuNhapResponse[];
}

/**
 * Mirrors Backend `ImportReceiptFilter` query params for
 * `GET /api/admin/import-receipts` and `GET /api/admin/import-receipts/archived`.
 */
export interface ImportReceiptFilter {
  timeRange?: ImportReceiptTimeRange | "";
  sortBy?: ImportReceiptSortField;
  direction?: SortDirection;
  page?: number;
  size?: number;
}

export const IMPORT_RECEIPT_TIME_RANGE_OPTIONS: Array<{
  value: ImportReceiptTimeRange | "";
  label: string;
}> = [
  { value: "", label: "Mọi thời gian" },
  { value: "TODAY", label: "Hôm nay" },
  { value: "YESTERDAY", label: "Hôm qua" },
  { value: "THIS_WEEK", label: "Tuần này" },
  { value: "THIS_MONTH", label: "Tháng này" },
];

export const IMPORT_RECEIPT_SORT_OPTIONS: Array<{
  value: `${ImportReceiptSortField}:${SortDirection}`;
  label: string;
}> = [
  { value: "thoiGian:desc", label: "Ngày lập: Mới nhất" },
  { value: "thoiGian:asc", label: "Ngày lập: Cũ nhất" },
  { value: "tongTien:desc", label: "Tổng tiền: Cao → Thấp" },
  { value: "tongTien:asc", label: "Tổng tiền: Thấp → Cao" },
  { value: "id:desc", label: "Mã phiếu: Mới → Cũ" },
  { value: "id:asc", label: "Mã phiếu: Cũ → Mới" },
];

export function formatImportReceiptCode(id: number): string {
  return `PN-${id}`;
}

export function isImportReceiptArchived(save?: string | null): boolean {
  return String(save ?? "").trim().toLowerCase() === "disable";
}

export function formatImportLineVariant(
  item: Pick<CTPhieuNhapResponse, "phienBan" | "ramLabel" | "romLabel" | "mauSac">
): string {
  if (item.phienBan && item.phienBan.trim()) {
    return item.phienBan.trim();
  }
  return [item.ramLabel, item.romLabel, item.mauSac]
    .filter((part) => Boolean(part && part.trim()))
    .join(" - ");
}
