import axiosClient from "@/api/axiosClient";
import { FILTER_OPTIONS } from "@/constants/filters";
import {
  buildAspectLeaders,
  transformProductPage,
  transformProductResponse,
} from "@/lib/adapters/product";
import { HomeData, Post, Recommendation, SlideItem } from "@/types/home";
import { Product } from "@/types/product";

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

interface FetchOptions {
  state?: "loading" | "error" | "default";
  profile?: "ready" | "cold";
}

async function axiosGet<T>(url: string): Promise<T> {
  const res = await axiosClient.get<T>(url);
  return res.data;
}

export async function getHomeData(
  options: FetchOptions = {}
): Promise<ApiResponse<HomeData>> {
  if (options.state === "error") {
    return {
      ok: false,
      error: "Không thể kết nối đến máy chủ. Vui lòng thử lại sau.",
    };
  }

  try {
    const productsPromise = axiosGet<any>("products?sort=popular&page=0");
    const slidesPromise = axiosGet<any>("slide");
    const postsPromise = axiosGet<any>("blog?page=1&limit=3&sortBy=createAt");
    const collectionsPromise = Promise.all([
      axiosGet<any>("products?collection=flagship&page=0").catch(() => null),
      axiosGet<any>("products?collection=upperMid&page=0").catch(() => null),
      axiosGet<any>("products?collection=mid&page=0").catch(() => null),
      axiosGet<any>("products?collection=gaming&page=0").catch(() => null),
    ]);

    const [productsRaw, slidesRaw, postsRaw, collectionsRaw] =
      await Promise.allSettled([
        productsPromise,
        slidesPromise,
        postsPromise,
        collectionsPromise,
      ]);

    if (
      productsRaw.status === "rejected" &&
      slidesRaw.status === "rejected" &&
      postsRaw.status === "rejected"
    ) {
      const reason = productsRaw.reason as { message?: string } | undefined;
      return {
        ok: false,
        error:
          reason?.message ||
          "Không thể kết nối đến máy chủ Backend. Vui lòng kiểm tra kết nối mạng.",
      };
    }

    const parsedProducts =
      productsRaw.status === "fulfilled"
        ? transformProductPage(productsRaw.value).products
        : [];

    const rawSlidesList =
      slidesRaw.status === "fulfilled" && Array.isArray(slidesRaw.value)
        ? slidesRaw.value
        : [];
    const slides: SlideItem[] = rawSlidesList.map((s: any) => ({
      id: Number(s.id),
      image: s.image || "",
      trash: s.trash || "active",
      status: Number(s.status ?? 1),
      deletedAt: s.deletedAt ?? null,
      title: s.title || `Khuyến mãi hot #${s.id}`,
      subtitle: s.subtitle || "Khám phá ngay ưu đãi công nghệ tốt nhất",
      linkHref: s.linkHref || "/products",
    }));

    const rawPostsList =
      postsRaw.status === "fulfilled" && Array.isArray(postsRaw.value)
        ? postsRaw.value
        : [];
    const posts: Post[] = rawPostsList.map((p: any) => ({
      id: String(p.id ?? ""),
      slug: p.slug || `post-${p.id}`,
      title: p.title || "Tin tức công nghệ",
      excerpt: p.excerpt || p.sortDesc || "",
      cover: p.cover || p.image || "/images/blog/battery-test.webp",
      publishedAt: p.publishedAt || p.createAt || new Date().toISOString(),
      category: p.category || "Công nghệ",
    }));

    let flagshipProds: Product[] = [];
    let upperMidProds: Product[] = [];
    let midProds: Product[] = [];
    let gamingProds: Product[] = [];

    if (collectionsRaw.status === "fulfilled" && collectionsRaw.value) {
      const [f, u, m, g] = collectionsRaw.value;
      if (f) flagshipProds = transformProductPage(f).products;
      if (u) upperMidProds = transformProductPage(u).products;
      if (m) midProds = transformProductPage(m).products;
      if (g) gamingProds = transformProductPage(g).products;
    }

    //manual filter if data null
    if (flagshipProds.length === 0) {
      flagshipProds = parsedProducts.filter(
        (p) =>
          p.collections.includes("flagship") || p.categoryType === "flagship"
      );
    }
    if (upperMidProds.length === 0) {
      upperMidProds = parsedProducts.filter(
        (p) =>
          p.collections.includes("upperMid") || p.categoryType === "upperMid"
      );
    }
    if (midProds.length === 0) {
      midProds = parsedProducts.filter(
        (p) => p.collections.includes("mid") || p.categoryType === "mid"
      );
    }
    if (gamingProds.length === 0) {
      gamingProds = parsedProducts.filter(
        (p) => p.collections.includes("gaming") || p.categoryType === "gaming"
      );
    }

    const aspectLeaders = buildAspectLeaders(parsedProducts);

    return {
      ok: true,
      data: {
        collections: {
          flagship: flagshipProds,
          upperMid: upperMidProds,
          mid: midProds,
          gaming: gamingProds,
        },
        allProducts: parsedProducts,
        aspectLeaders,
        posts,
        filterOptions: FILTER_OPTIONS,
        slides,
      },
    };
  } catch (error: any) {
    console.error("Failed to load home data from backend:", error);
    return {
      ok: false,
      error: error?.message || "Không thể kết nối đến máy chủ Backend.",
    };
  }
}

export async function getRecommendations(
  options: FetchOptions = {}
): Promise<ApiResponse<Recommendation[]>> {
  if (options.state === "error") {
    return {
      ok: false,
      error: "Không thể tải danh sách gợi ý.",
    };
  }

  try {
    const data = await axiosGet<any>("products/recommend");

    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data?.content)
        ? data.content
        : [];

    const recommendations: Recommendation[] = rawList.map((item: any) => {
      const prodData = item.product || item;
      return {
        product: transformProductResponse(prodData),
        matchPercent: Number(item.matchPercent || 92),
        reasons: Array.isArray(item.reasons)
          ? item.reasons
          : [
              {
                aspectKey: "overall",
                text: "Được AI chọn lọc phù hợp với nhu cầu",
              },
            ],
      };
    });

    return {
      ok: true,
      data: recommendations,
    };
  } catch {
    return {
      ok: true,
      data: [],
    };
  }
}
