import { Product, StorageVariant, ColorSwatch, SpecsFilter } from "./product";
import { AspectScore, SentimentType } from "./absa";

export interface ProductVariantDetail {
  id: string;
  maPhienBanSP: number;
  romId?: number;
  romLabel: string; // e.g. "256 GB"
  ramId?: number;
  ramLabel?: string; // e.g. "8 GB"
  mausacId?: number;
  colorName: string; // e.g. "Màu xám", "Đen Phantom"
  colorSwatch?: ColorSwatch;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  stockQuantity: number;
  inStock: boolean;
  image?: string;
}

export interface ReviewAspectTag {
  aspect: string; // e.g. "Hiệu năng"
  label: string; // e.g. "Siêu mạnh mẽ"
  score?: number; // e.g. 5
  sentiment: SentimentType;
}

export interface ProductReview {
  id: number;
  userName: string;
  userAvatar?: string;
  rate: number;
  content: string;
  verified: boolean; // "Đã mua hàng"
  hasMedia: boolean;
  img?: string;
  helpfulCount: number;
  variantLabel?: string;
  createdAt: string; // e.g. "2 tuần trước"
  aspects: ReviewAspectTag[];
}

export interface ProductRatingSumary {
  rate: number,
  number: number
}

export interface ProductDetailData extends Product {
  hinhAnh: string; // raw comma-separated list
  images: string[]; // parsed image URLs
  rawVariants: ProductVariantDetail[];
  sortDesc?: string;
  detail?: string;
  diemTrungBinhSao: number;
  tongSao?: number;
  // comments: ProductReview[];
  ratingSumary: ProductRatingSumary[];
  stockQuantity?: number;
  highlights?: string[];

  // Detailed hardware specs from Backend ProductResponse
  os?: string;
  releaseYear?: number;
  chipset?: string;
  cpuSpeed?: string;
  gpu?: string;
  expandableStorage?: boolean;
  availableStorage?: string | number;
  batteryMah?: number;
  chargeW?: number;
  chargingTech?: string;
  screenInch?: number;
  resolutionW?: number;
  resolutionH?: number;
  panel?: string;
  refreshHz?: number;
  brightnessNitsPeak?: number;
  rearMainMp?: number;
  frontCameraMp?: number;
  ois?: boolean;
  weightG?: number;
  dimensions?: string;
  frameMaterial?: string;
  backMaterial?: string;
  ipRating?: string;
  nfc?: boolean;
  has5g?: boolean;
  wifiGen?: string;
  sim?: string;
  stereoSpeaker?: boolean;
  headphoneJack?: boolean;
  specialFeatures?: string[];
  specs?: Record<string, unknown>;
}

export interface SpecRowDef {
  label: string;
  getValue: (
    product: ProductDetailData,
    currentVariant?: ProductVariantDetail
  ) => React.ReactNode;
}

export interface SpecSectionDef {
  key: string;
  title: string;
  rows: SpecRowDef[];
}
