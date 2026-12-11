export type ReviewSentiment = "NEGATIVE" | "NEUTRAL" | "POSITIVE";
export type ReviewReplyStatus = "UNREPLIED" | "REPLIED";

export type ReviewAspect =
  | "PERFORMANCE"
  | "BATTERY"
  | "SCREEN"
  | "CAMERA"
  | "STORAGE"
  | "DESIGN"
  | "PRICE"
  | "SERVICE_SHIPPING";

export type ReviewSortField = "ngayDanhGia" | "rate" | "helpfulCount" | "id";

export type ReviewSortDirection = "asc" | "desc";
export type ReviewSortValue = `${ReviewSortField},${ReviewSortDirection}`;

export interface PagedModelMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface SpringPagedModel<T> {
  content: T[];
  page: PagedModelMetadata;
}

export interface AspectSentimentResponse {
  aspect: string;
  sentiment: ReviewSentiment | string | null;
  code: number | null;
  confidence: number | null;
}

export interface CommentProductResponse {
  id: number;
  externalReviewId: string | null;
  content: string | null;
  rate: number | null;
  img: string | null;
  hasMedia: number | null;
  helpfulCount: number | null;
  variantLabel: string | null;
  userHash: string | null;
  verified: number | null;
  source: string | null;
  scrapedAt: string | null;
  absaAspects: unknown;
  idUser: number | null;
  idSp: number | null;
  feedback: number | null;
  feedbackContent: string | null;
  nhanVien: string | null;
  ngayPhanHoi: string | null;
  orderId: number | null;
  ngayDanhGia: string | null;
  isValid: boolean | null;
  invalidReason: string | null;
  absaModel: string | null;
  absaAt: string | null;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  productName: string | null;
  aspectSentiments: AspectSentimentResponse[] | null;
}

export interface ReviewFilterParams {
  keyword?: string;
  rating?: number | null;
  aspect?: ReviewAspect | "" | null;
  sentiment?: ReviewSentiment | "" | null;
  replyStatus?: ReviewReplyStatus | "" | null;
  productId?: number | null;
  page?: number;
  size?: number;
  sort?: ReviewSortValue;
}

export interface CommentProductRequest {
  feedbackContent: string;
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

export const REVIEW_ASPECT_OPTIONS: { value: ReviewAspect; label: string }[] = [
  { value: "PERFORMANCE", label: "Hiệu năng" },
  { value: "BATTERY", label: "Pin" },
  { value: "SCREEN", label: "Màn hình" },
  { value: "CAMERA", label: "Camera" },
  { value: "STORAGE", label: "Bộ nhớ" },
  { value: "DESIGN", label: "Thiết kế" },
  { value: "PRICE", label: "Giá cả" },
  { value: "SERVICE_SHIPPING", label: "Dịch vụ & vận chuyển" },
];

export const REVIEW_SENTIMENT_OPTIONS: {
  value: ReviewSentiment | "";
  label: string;
}[] = [
  { value: "", label: "Tất cả cảm xúc" },
  { value: "POSITIVE", label: "Tích cực" },
  { value: "NEUTRAL", label: "Trung tính" },
  { value: "NEGATIVE", label: "Tiêu cực" },
];

export const REVIEW_REPLY_OPTIONS: {
  value: ReviewReplyStatus | "";
  label: string;
}[] = [
  { value: "", label: "Tất cả phản hồi" },
  { value: "UNREPLIED", label: "Chưa phản hồi" },
  { value: "REPLIED", label: "Đã phản hồi" },
];

export const REVIEW_SORT_OPTIONS: {
  value: ReviewSortValue;
  label: string;
}[] = [
  { value: "ngayDanhGia,desc", label: "Đánh giá mới nhất" },
  { value: "ngayDanhGia,asc", label: "Đánh giá cũ nhất" },
  { value: "rate,desc", label: "Số sao: Cao đến thấp" },
  { value: "rate,asc", label: "Số sao: Thấp đến cao" },
  { value: "helpfulCount,desc", label: "Hữu ích nhiều nhất" },
  { value: "id,desc", label: "ID mới nhất" },
];

export function formatReviewDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")} ${String(date.getDate()).padStart(2, "0")}/${String(
    date.getMonth() + 1
  ).padStart(2, "0")}/${date.getFullYear()}`;
}

export function getSentimentLabel(value?: string | null): string {
  switch (value) {
    case "POSITIVE": return "Tích cực";
    case "NEUTRAL": return "Trung tính";
    case "NEGATIVE": return "Tiêu cực";
    default: return "Chưa phân tích";
  }
}

export function getAspectLabel(value?: string | null): string {
  return REVIEW_ASPECT_OPTIONS.find((item) => item.value === value)?.label ?? value ?? "Khác";
}
