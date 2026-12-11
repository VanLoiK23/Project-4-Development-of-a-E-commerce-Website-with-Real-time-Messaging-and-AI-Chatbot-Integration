import { Product, ColorSwatch } from "./product";
import { SentimentType } from "./absa";

export interface ProductVariantDetail {
  id: string;
  maPhienBanSP: number;
  romId?: number;
  romLabel: string;
  ramId?: number;
  ramLabel?: string;
  mausacId?: number;
  colorName: string;
  colorSwatch?: ColorSwatch;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  stockQuantity: number;
  inStock: boolean;
  image?: string;
}

export interface ReviewAspectTag {
  aspect: string;
  label: string;
  score?: number;
  sentiment: SentimentType;
}

export interface ProductReview {
  id: number;
  userName: string;
  userAvatar?: string;
  rate: number;
  content: string;
  verified: boolean;
  hasMedia: boolean;
  img?: string;
  helpfulCount: number;
  variantLabel?: string;
  createdAt: string;
  aspects: ReviewAspectTag[];
}

export interface ProductRatingSumary {
  rate: number,
  number: number
}

export interface ProductDetailData extends Product {
  hinhAnh: string;
  images: string[];
  rawVariants: ProductVariantDetail[];
  sortDesc?: string;
  detail?: string;
  diemTrungBinhSao: number;
  tongSao?: number;
  // comments: ProductReview[];
  ratingSumary: ProductRatingSumary[];

  stockQuantity?: number;
  highlights?: string[];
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
  absaOverall: {
    score: number;
    sentiment: SentimentType;
    label?: string;
  };
  aspects: {
    aspectKey: string;
    displayName: string;
    score: number;
    sentiment: SentimentType;
    mentionCount: number;
    confidence: number;
  }[];
}

export interface SpecRowDef {
  label: string;
  getValue: (
    product: ProductDetailData,
    currentVariant?: ProductVariantDetail
  ) => string | number | boolean | null | undefined;
}

export interface SpecSectionDef {
  key: string;
  title: string;
  rows: SpecRowDef[];
}