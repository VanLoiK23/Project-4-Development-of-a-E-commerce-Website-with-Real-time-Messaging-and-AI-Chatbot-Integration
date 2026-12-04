"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, MessageSquareReply, RefreshCw, Search, Trash2 } from "lucide-react";
import axiosInstance from "@/utils/axios.customize";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";

interface ArticleComment {
  id: number;
  content: string;
  rating?: number;
  nameClient?: string;
  nameArticle?: string;
  feedback?: number;
  contentFeedback?: string;
  ngayDanhGiaString?: string;
}

function readError(error: unknown): string {
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const data = error as Record<string, unknown>;
    if (typeof data.message === "string"
      && data.message !== "An unexpected error occurred"
      && !data.message.startsWith("Request failed with status code")) {
      return data.message;
    }
    if (data.status === 400) return "Dữ liệu chưa hợp lệ. Vui lòng kiểm tra nội dung phản hồi.";
    if (data.status === 404) return "Bình luận không còn tồn tại.";
    if (data.status === 401 || data.status === 403) {
      return "Bạn không có quyền thực hiện thao tác này. Vui lòng đăng nhập bằng tài khoản ADMIN.";
    }
    if (typeof data.message === "string") return data.message;
  }
  return "Không thể hoàn thành thao tác. Vui lòng thử lại.";
}

export function AdminArticleCommentsView() {
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [keyword, setKeyword] = useState("");
  const [settledKeyword, setSettledKeyword] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");
  const [replyStatusFilter, setReplyStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [replyTarget, setReplyTarget] = useState<ArticleComment | null>(null);
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettledKeyword(keyword.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  const loadComments = useCallback(async () => {
    try {
      const response = await axiosInstance.get("admin/article-comments", {
        params: {
          page,
          size,
          keyword: settledKeyword || undefined,
          rating: ratingFilter || undefined,
          status: replyStatusFilter || undefined,
        },
      });
      setLoadError("");
      const data = response.data as Record<string, unknown>;
      const pageInfo = (data.page && typeof data.page === "object"
        ? data.page
        : data) as Record<string, unknown>;
      setComments(Array.isArray(data.content) ? data.content as ArticleComment[] : []);
      setTotalElements(typeof pageInfo.totalElements === "number" ? pageInfo.totalElements : 0);
      setTotalPages(typeof pageInfo.totalPages === "number" ? pageInfo.totalPages : 0);
    } catch (error: unknown) {
      setComments([]);
      setLoadError(readError(error));
    } finally {
      setLoading(false);
    }
  }, [page, size, settledKeyword, ratingFilter, replyStatusFilter]);

  useEffect(() => {
    void Promise.resolve().then(loadComments);
  }, [loadComments, reload]);

  const submitReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!replyTarget || !reply.trim()) {
      setReplyError("Nội dung phản hồi không được để trống.");
      return;
    }
    setBusyId(replyTarget.id);
    setReplyError("");
    try {
      await axiosInstance.put(`admin/article-comments/${replyTarget.id}/reply`, {
        contentFeedback: reply.trim(),
      });
      setReplyTarget(null);
      setReply("");
      setActionMessage("Đã gửi phản hồi bình luận.");
      setReload((value) => value + 1);
    } catch (error: unknown) {
      setReplyError(readError(error));
    } finally {
      setBusyId(null);
    }
  };

  const deleteComment = async (comment: ArticleComment) => {
    if (!window.confirm("Bạn có chắc muốn xóa bình luận này?")) return;
    setBusyId(comment.id);
    setActionMessage("");
    try {
      await axiosInstance.delete(`admin/article-comments/${comment.id}`);
      setActionMessage("Đã xóa bình luận.");
      setReload((value) => value + 1);
    } catch (error: unknown) {
      setActionMessage(readError(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink sm:text-2xl">Bình luận bài viết</h1>
          <p className="mt-1 text-sm text-ink-2">Theo dõi, phản hồi và kiểm duyệt bình luận độc giả.</p>
        </div>
        <Button variant="secondary" onClick={() => setReload((value) => value + 1)} loading={loading}>
          <RefreshCw size={16} />
          Làm mới
        </Button>
      </div>

      {loadError && <Alert variant="danger" title="Không tải được dữ liệu">{loadError}</Alert>}
      {actionMessage && <Alert variant="info">{actionMessage}</Alert>}

      <div className="rounded-xl border border-line bg-surface shadow-sm">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <label className="relative block w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" size={17} />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm nội dung, độc giả hoặc bài viết..."
              className="min-h-11 w-full rounded-md border border-line bg-canvas pl-10 pr-3 text-sm text-ink outline-none focus:border-brand"
            />
          </label>
          <select
            value={ratingFilter}
            onChange={(event) => { setRatingFilter(event.target.value); setPage(0); }}
            aria-label="Lọc theo số sao"
            className="min-h-11 rounded-md border border-line bg-canvas px-3 text-sm text-ink"
          >
            <option value="">Tất cả số sao</option>
            {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} sao</option>)}
          </select>
          <select
            value={replyStatusFilter}
            onChange={(event) => { setReplyStatusFilter(event.target.value); setPage(0); }}
            aria-label="Lọc trạng thái phản hồi"
            className="min-h-11 rounded-md border border-line bg-canvas px-3 text-sm text-ink"
          >
            <option value="">Tất cả phản hồi</option>
            <option value="0">Chưa phản hồi</option>
            <option value="1">Đã phản hồi</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="bg-surface-subtle text-xs uppercase text-ink-2">
              <tr>
                <th className="px-4 py-3">Độc giả / Bài viết</th>
                <th className="px-4 py-3">Bình luận</th>
                <th className="px-4 py-3">Đánh giá</th>
                <th className="px-4 py-3">Phản hồi</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-ink-2">Đang tải...</td></tr>
              ) : comments.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-ink-2">Chưa có bình luận.</td></tr>
              ) : comments.map((comment) => (
                <tr key={comment.id} className="border-t border-line align-top">
                  <td className="px-4 py-4">
                    <p className="font-medium text-ink">{comment.nameClient || "Độc giả"}</p>
                    <p className="mt-1 max-w-[220px] truncate text-xs text-ink-2">{comment.nameArticle || "Bài viết"}</p>
                    <p className="mt-1 text-xs text-ink-3">{comment.ngayDanhGiaString || ""}</p>
                  </td>
                  <td className="max-w-[360px] whitespace-pre-wrap px-4 py-4 text-ink">{comment.content}</td>
                  <td className="px-4 py-4 text-ink">{comment.rating ?? "—"}</td>
                  <td className="max-w-[260px] px-4 py-4">
                    {comment.feedback === 1 ? (
                      <p className="whitespace-pre-wrap text-xs text-ink-2">{comment.contentFeedback || "Đã phản hồi"}</p>
                    ) : <span className="text-xs text-ink-3">Chưa phản hồi</span>}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => { setReplyTarget(comment); setReply(comment.contentFeedback || ""); setReplyError(""); }}
                      >
                        <MessageSquareReply size={15} />
                        Phản hồi
                      </Button>
                      <Button size="sm" variant="danger" loading={busyId === comment.id} onClick={() => void deleteComment(comment)}>
                        <Trash2 size={15} />
                        Xóa
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-line px-4 py-3 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between">
          <span>{totalElements} bình luận</span>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <select
              value={size}
              onChange={(event) => { setSize(Number(event.target.value)); setPage(0); }}
              aria-label="Số dòng mỗi trang"
              className="min-h-9 rounded-md border border-line bg-canvas px-2 text-sm text-ink"
            >
              {[10, 20, 50].map((value) => <option key={value} value={value}>{value} / trang</option>)}
            </select>
            <span>Trang {Math.min(page + 1, Math.max(totalPages, 1))} / {Math.max(totalPages, 1)}</span>
            <div className="flex gap-1">
              <Button variant="secondary" size="sm" aria-label="Trang trước" disabled={page <= 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>
                <ChevronLeft size={16} />
              </Button>
              <Button variant="secondary" size="sm" aria-label="Trang sau" disabled={page + 1 >= totalPages} onClick={() => setPage((value) => value + 1)}>
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {replyTarget && (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="article-comment-reply-title" className="w-full max-w-xl rounded-xl bg-surface shadow-xl">
            <div className="border-b border-line px-5 py-4">
              <h2 id="article-comment-reply-title" className="font-semibold text-ink">Phản hồi bình luận</h2>
              <p className="mt-1 text-sm text-ink-2">{replyTarget.nameClient || "Độc giả"} · {replyTarget.nameArticle || "Bài viết"}</p>
            </div>
            <form onSubmit={(event) => void submitReply(event)} className="space-y-4 p-5">
              <p className="rounded-lg bg-surface-subtle p-3 text-sm text-ink-2">{replyTarget.content}</p>
              {replyError && <Alert variant="danger">{replyError}</Alert>}
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-ink">Nội dung phản hồi</span>
                <textarea
                  autoFocus
                  required
                  maxLength={255}
                  rows={5}
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-brand"
                />
              </label>
              <div className="flex justify-end gap-2 border-t border-line pt-4">
                <Button variant="secondary" onClick={() => setReplyTarget(null)}>Hủy</Button>
                <Button type="submit" loading={busyId === replyTarget.id}>Gửi phản hồi</Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
