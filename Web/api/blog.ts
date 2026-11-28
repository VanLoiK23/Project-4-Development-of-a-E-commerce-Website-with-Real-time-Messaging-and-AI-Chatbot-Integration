import { BlogPost, BlogCategory, BlogListResponse } from "@/types/blog";

export interface GetBlogPostsParams {
  category?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

interface SpringPageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

interface BackendArticleResponse {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  cover?: string;
  details: string;
  publishedAt?: string;
  category?: string;
  status: number;
  trash: string;
}

interface BackendCategoryResponse {
  name: string;
  slug: string;
  count: number;
}

const getBaseUrl = (): string => {
  let url =
    (typeof window === "undefined"
      ? process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_BACKEND_URL
      : process.env.NEXT_PUBLIC_BACKEND_URL) || "http://localhost:8080/api/";

  if (!url.endsWith("/")) {
    url += "/";
  }
  // Ensure the base url points to the /api/ prefix
  if (!url.endsWith("/api/")) {
    url = url.replace(/\/+$/, "") + "/api/";
  }
  return url;
};

/**
 * Helper to remove Vietnamese diacritics and convert to ASCII slug
 */
export function slugifyVietnamese(str: string = ""): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Helper to estimate reading time from text/HTML content
 */
function calculateReadingTime(content: string = ""): number {
  const plainText = content.replace(/<[^>]*>/g, " ");
  const wordCount = plainText.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(3, Math.ceil(wordCount / 200));
}

/**
 * Adapter: Convert Backend ArticleResponse to Frontend BlogPost
 */
function toBlogPost(item: BackendArticleResponse): BlogPost {
  const categoryName = item.category || "Công nghệ";
  const categorySlug = slugifyVietnamese(categoryName);

  return {
    id: String(item.id),
    slug: item.slug || `bai-viet-${item.id}`,
    title: item.title,
    excerpt: item.excerpt || "",
    content: item.details || "",
    category: categoryName,
    categorySlug: categorySlug || "cong-nghe",
    coverImage: item.cover || "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80",
    author: {
      name: "Ban Biên Tập Phone Store",
      role: "Chuyên gia đánh giá công nghệ",
    },
    publishedAt: item.publishedAt ? new Date(item.publishedAt).toISOString() : new Date().toISOString(),
    readTimeMinutes: calculateReadingTime(item.details),
    isFeatured: item.id === 5 || item.id === 6,
    tags: [categoryName, "Smartphone", "Đánh giá"],
  };
}

/**
 * Fetch blog posts with pagination, category filter, and search keyword
 */
export async function getBlogPosts(
  params: GetBlogPostsParams = {}
): Promise<{ ok: true; data: BlogListResponse } | { ok: false; error: string }> {
  try {
    const { category = "all", search = "", page = 1, pageSize = 6 } = params;
    const baseUrl = getBaseUrl().replace(/\/$/, "");
    const backendPage = Math.max(0, page - 1);

    let url = `${baseUrl}/articles?page=${backendPage}&size=${pageSize}`;

    if (search.trim()) {
      url = `${baseUrl}/articles/search?keyword=${encodeURIComponent(search.trim())}&page=${backendPage}&size=${pageSize}`;
    } else if (category && category !== "all") {
      url = `${baseUrl}/articles/category/${encodeURIComponent(category)}?page=${backendPage}&size=${pageSize}`;
    }

    const res = await fetch(url, {
      next: { revalidate: 60 },
      headers: {
        "Accept": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: Failed to fetch articles`);
    }

    const data: SpringPageResponse<BackendArticleResponse> = await res.json();
    const posts: BlogPost[] = (data.content || []).map(toBlogPost);

    return {
      ok: true,
      data: {
        posts,
        total: data.totalElements ?? posts.length,
        page: (data.number ?? backendPage) + 1,
        pageSize: data.size ?? pageSize,
        totalPages: data.totalPages ?? 1,
      },
    };
  } catch (err) {
    console.error("Error in getBlogPosts:", err);
    return {
      ok: false,
      error: "Không thể tải danh sách bài viết từ máy chủ. Vui lòng thử lại sau.",
    };
  }
}

/**
 * Fetch a single blog post by its unique slug
 */
export async function getBlogPostBySlug(
  slug: string
): Promise<{ ok: true; data: BlogPost } | { ok: false; error: string }> {
  try {
    const baseUrl = getBaseUrl().replace(/\/$/, "");
    const res = await fetch(`${baseUrl}/articles/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
      headers: {
        "Accept": "application/json",
      },
    });

    if (res.status === 404) {
      return { ok: false, error: "Bài viết không tồn tại hoặc đã bị gỡ." };
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: Failed to fetch article by slug`);
    }

    const data: BackendArticleResponse = await res.json();
    return {
      ok: true,
      data: toBlogPost(data),
    };
  } catch (err) {
    console.error("Error in getBlogPostBySlug:", err);
    return {
      ok: false,
      error: "Đã xảy ra lỗi khi tải bài viết từ máy chủ.",
    };
  }
}

/**
 * Fetch featured blog post for the hero card
 */
export async function getFeaturedBlogPost(): Promise<
  { ok: true; data: BlogPost | null } | { ok: false; error: string }
> {
  try {
    const baseUrl = getBaseUrl().replace(/\/$/, "");
    const res = await fetch(`${baseUrl}/articles/featured`, {
      next: { revalidate: 60 },
      headers: {
        "Accept": "application/json",
      },
    });

    if (!res.ok) {
      // Fallback: fetch first page and take first article
      const fallbackList = await getBlogPosts({ page: 1, pageSize: 1 });
      if (fallbackList.ok && fallbackList.data.posts.length > 0) {
        return { ok: true, data: fallbackList.data.posts[0] };
      }
      return { ok: true, data: null };
    }

    const data: BackendArticleResponse = await res.json();
    return { ok: true, data: toBlogPost(data) };
  } catch (err) {
    console.error("Error in getFeaturedBlogPost:", err);
    return { ok: false, error: "Không thể tải bài viết nổi bật." };
  }
}

/**
 * Fetch blog categories with post counts
 */
export async function getBlogCategories(): Promise<
  { ok: true; data: BlogCategory[] } | { ok: false; error: string }
> {
  try {
    const baseUrl = getBaseUrl().replace(/\/$/, "");
    const res = await fetch(`${baseUrl}/articles/categories`, {
      next: { revalidate: 120 },
      headers: {
        "Accept": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: Failed to fetch categories`);
    }

    const data: BackendCategoryResponse[] = await res.json();
    
    // Add "All" category at the start
    const totalCount = data.reduce((sum, item) => sum + (item.count || 0), 0);
    const categories: BlogCategory[] = [
      { name: "Tất cả", slug: "all", count: totalCount },
      ...data.map((c) => ({
        name: c.name,
        slug: c.slug || slugifyVietnamese(c.name),
        count: c.count || 0,
      })),
    ];

    return { ok: true, data: categories };
  } catch (err) {
    console.error("Error in getBlogCategories:", err);
    return { ok: false, error: "Không thể tải danh mục bài viết." };
  }
}
