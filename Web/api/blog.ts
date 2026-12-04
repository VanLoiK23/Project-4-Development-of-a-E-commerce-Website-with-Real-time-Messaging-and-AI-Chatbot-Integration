import { BlogPost, BlogCategory, BlogListResponse } from "@/types/blog";
import axiosInstance from "@/utils/axios.customize";

export interface GetBlogPostsParams {
  category?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface BlogArticleComment {
  id: number;
  content: string;
  rating?: number;
  nameClient?: string;
  ngayDanhGia?: string;
  ngayDanhGiaString?: string;
  feedback?: number;
  contentFeedback?: string;
  ngayPhanHoiString?: string;
}

function getErrorMessage(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;

  if ("response" in error && typeof error.response === "object" && error.response !== null
    && "data" in error.response) {
    const responseMessage = getErrorMessage(error.response.data);
    if (responseMessage) return responseMessage;
  }
  if ("backendError" in error) {
    const backendMessage = getErrorMessage(error.backendError);
    if (backendMessage) return backendMessage;
  }
  return "message" in error && typeof error.message === "string" ? error.message : undefined;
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
    const backendPage = Math.max(0, page - 1);

    let path: string;

    if (search.trim()) {
      path = `articles/search?keyword=${encodeURIComponent(search.trim())}&page=${backendPage}&size=${pageSize}`;
    } else if (category && category !== "all") {
      path = `articles/category/${encodeURIComponent(category)}?page=${backendPage}&size=${pageSize}`;
    } else {
      path = `articles?page=${backendPage}&size=${pageSize}`;
    }

    const res = await axiosInstance.get<SpringPageResponse<BackendArticleResponse>>(path, {
      headers: { Accept: "application/json" },
    });

    const data = res.data;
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
    const res = await axiosInstance.get<BackendArticleResponse>(
      `articles/${encodeURIComponent(slug)}`,
      { headers: { Accept: "application/json" } }
    );
    return { ok: true, data: toBlogPost(res.data) };
  } catch (err: any) {
    console.error("Error in getBlogPostBySlug:", err);
    // Axios interceptor trả status trong backendError object
    if (err?.status === 404 || err?.response?.status === 404) {
      return { ok: false, error: "Bài viết không tồn tại hoặc đã bị gỡ." };
    }
    return { ok: false, error: "Đã xảy ra lỗi khi tải bài viết từ máy chủ." };
  }
}

/**
 * Fetch featured blog post for the hero card
 */
export async function getFeaturedBlogPost(): Promise<
  { ok: true; data: BlogPost | null } | { ok: false; error: string }
> {
  try {
    const res = await axiosInstance.get<BackendArticleResponse>("articles/featured", {
      headers: { Accept: "application/json" },
    });
    return { ok: true, data: toBlogPost(res.data) };
  } catch {
    // Fallback: fetch first page and take first article
    const fallbackList = await getBlogPosts({ page: 1, pageSize: 1 });
    if (fallbackList.ok && fallbackList.data.posts.length > 0) {
      return { ok: true, data: fallbackList.data.posts[0] };
    }
    return { ok: true, data: null };
  }
}

/**
 * Fetch blog categories with post counts
 */
export async function getBlogCategories(): Promise<
  { ok: true; data: BlogCategory[] } | { ok: false; error: string }
> {
  try {
    const res = await axiosInstance.get<BackendCategoryResponse[]>("articles/categories", {
      headers: { Accept: "application/json" },
    });

    const data = res.data;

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

export async function getArticleComments(
  slug: string
): Promise<{ ok: true; data: BlogArticleComment[] } | { ok: false; error: string }> {
  try {
    const res = await axiosInstance.get<BlogArticleComment[]>(`articles/${encodeURIComponent(slug)}/comments`);
    return { ok: true, data: Array.isArray(res.data) ? res.data : [] };
  } catch {
    return { ok: false, error: "Không thể tải bình luận của bài viết." };
  }
}

export async function addArticleComment(
  slug: string,
  content: string,
  rating: number
): Promise<{ ok: true; data: BlogArticleComment } | { ok: false; error: string }> {
  try {
    const res = await axiosInstance.post<BlogArticleComment>(
      `articles/${encodeURIComponent(slug)}/comments`,
      { content, rating }
    );
    return { ok: true, data: res.data };
  } catch (err: unknown) {
    const message = getErrorMessage(err) || "Không thể gửi bình luận. Vui lòng thử lại.";
    return { ok: false, error: message };
  }
}
