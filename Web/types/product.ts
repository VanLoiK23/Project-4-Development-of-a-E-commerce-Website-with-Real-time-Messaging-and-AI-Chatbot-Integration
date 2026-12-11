import { AspectScore, SentimentType } from "./absa";
import { PricePreset, FilterOptions } from "@/constants/filters";
import { ProductRatingSumary } from "./product-detail";

export type { PricePreset, FilterOptions };

export interface ColorSwatch {
  key: string;
  name: string;
  tokenOrClass: string; 
  maPhienBanSp?: number;
}

export interface StorageVariant {
  id: string;
  maPhienBanSp?: number;
  storageLabel: string; 
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  inStock: boolean;
  colors: ColorSwatch[];
}

export interface SpecsFilter {
  ramGb?: number; 
  storageGb?: number; 
  refreshHz?: number; 
  resolution?: string; 
  chargingTier?: string; 
  productType?: string;
  highlights?: string[];
  os?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  categoryType: string; 
  image: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  soldCount: number;
  keySpecs: string[];
  specsFilter: SpecsFilter;
  absaOverall: {
    score: number;
    sentiment: SentimentType;
  };
  reviewCount: number;
  aspects: AspectScore[];
  collections: string[];
  variants: StorageVariant[];
  inStock: boolean;
  ratingSumary: ProductRatingSumary[];
}
