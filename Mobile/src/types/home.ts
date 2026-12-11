import { Product, FilterOptions } from "./product";
import { AspectLeader } from "./absa";

export interface RecommendationReason {
  aspectKey: string;
  text: string;
}

export interface Recommendation {
  product: Product;
  matchPercent: number;
  reasons: RecommendationReason[];
  requestId?: string;
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: string;
  publishedAt: string;
  category: string;
}

export interface SlideItem {
  id: number | string;
  image: string;
  trash?: string;
  status?: number;
  deletedAt?: string | null;
  title?: string;
  subtitle?: string;
  linkHref?: string;
}

export interface HomeData {
  collections: {
    flagship: Product[];
    upperMid: Product[];
    mid: Product[];
    gaming: Product[];
  };
  allProducts: Product[];
  aspectLeaders: AspectLeader[];
  posts: Post[];
  filterOptions: FilterOptions;
  slides: SlideItem[];
}
