"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, Star, User } from "lucide-react";
import { addArticleComment, getArticleComments, BlogArticleComment } from "@/api/blog";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/lib/formatters";
import { Icon } from "@/components/ui/Icon";

interface ArticleCommentsProps {
  slug: string;
}

export function ArticleComments({ slug }: ArticleCommentsProps) {
  const { auth, isAppLoading } = useAuth();
  const [comments, setComments] = useState<BlogArticleComment[]>([]);
  const [content, setContent] = useState("");
  const [rating, setRating] = useState(5);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getArticleComments(slug).then((result) => {
      if (!active) return;
      if (result.ok) setComments(result.data);
      else setError(result.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!auth.isAuthenticated) return;

    setSubmitting(true);
    setError("");
    const result = await addArticleComment(slug, content, rating);
    if (result.ok) {
      setComments((current) => [result.data, ...current]);
      setContent("");
    } else {
      setError(result.error);
    }
    setSubmitting(false);
  };

  return (
    <section aria-labelledby="article-comments-heading" className="pt-8 border-t border-line">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Icon icon={MessageCircle} size={20} />
          <h2 id="article-comments-heading" className="text-xl sm:text-2xl font-bold text-ink">
            Bình luận
          </h2>
          <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink-2">
            {comments.length}
          </span>
        </div>

        {isAppLoading ? (
          <div className="h-24 animate-pulse rounded-xl border border-line bg-surface-subtle" />
        ) : auth.isAuthenticated ? (
          <form onSubmit={submitComment} className="rounded-xl border border-line bg-surface p-4 space-y-3">
            <label htmlFor="article-comment" className="text-sm font-semibold text-ink">
              Viết bình luận
            </label>
            <fieldset>
              <legend className="mb-1 text-sm font-semibold text-ink">Đánh giá bài viết</legend>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((value) => (
                  <label key={value} className="cursor-pointer rounded p-1">
                    <input
                      type="radio"
                      name={`article-rating-${slug}`}
                      value={value}
                      checked={rating === value}
                      onChange={() => setRating(value)}
                      aria-label={`${value} sao`}
                      className="peer sr-only"
                    />
                    <span className="inline-flex rounded peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand">
                      <Icon
                        icon={Star}
                        size={22}
                        className={value <= rating ? "fill-amber-400 text-amber-400" : "text-ink-3"}
                      />
                    </span>
                  </label>
                ))}
                <span className="ml-1 text-xs text-ink-3">{rating}/5 sao</span>
              </div>
            </fieldset>
            <textarea
              id="article-comment"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={255}
              rows={4}
              required
              className="w-full resize-y rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              placeholder="Chia sẻ suy nghĩ của bạn..."
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-ink-3">{content.length}/255</span>
              <button
                type="submit"
                disabled={submitting || !content.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-ink-inverse disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Icon icon={Send} size={15} />
                {submitting ? "Đang gửi..." : "Gửi bình luận"}
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-xl border border-line bg-surface-subtle p-5 text-sm text-ink-2">
            <span>Vui lòng </span>
            <Link href="/login" className="font-semibold text-brand hover:underline">
              đăng nhập
            </Link>
            <span> để viết bình luận.</span>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <div className="space-y-3" aria-label="Đang tải bình luận">
            <div className="h-20 animate-pulse rounded-xl bg-surface-subtle" />
            <div className="h-20 animate-pulse rounded-xl bg-surface-subtle" />
          </div>
        ) : comments.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-3">Chưa có bình luận nào. Hãy là người đầu tiên!</p>
        ) : (
          <div className="space-y-3">
            {comments.map((comment) => (
              <article key={comment.id} className="rounded-xl border border-line bg-surface p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-subtle border border-line">
                    <Icon icon={User} size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-ink">{comment.nameClient || "Người dùng"}</p>
                      {comment.rating !== undefined && (
                        <span className="inline-flex items-center gap-1 text-xs text-ink-3" aria-label={`Đánh giá ${comment.rating} trên 5 sao`}>
                          <Icon icon={Star} size={13} className="fill-amber-400 text-amber-400" />
                          {comment.rating}/5
                        </span>
                      )}
                      {(comment.ngayDanhGia || comment.ngayDanhGiaString) && (
                        <time className="text-xs text-ink-3">
                          {comment.ngayDanhGia
                            ? formatDate(comment.ngayDanhGia)
                            : comment.ngayDanhGiaString}
                        </time>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-2">
                      {comment.content}
                    </p>
                    {comment.feedback === 1 && comment.contentFeedback && (
                      <div className="mt-3 rounded-lg border-l-2 border-brand bg-surface-subtle px-3 py-2">
                        <p className="text-xs font-semibold text-ink">Phản hồi từ cửa hàng</p>
                        <p className="mt-1 text-sm text-ink-2">{comment.contentFeedback}</p>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
