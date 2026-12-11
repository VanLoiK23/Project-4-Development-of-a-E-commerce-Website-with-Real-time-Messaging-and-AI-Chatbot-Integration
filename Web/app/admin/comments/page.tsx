"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/context/AuthContext";
import { AdminToastStack, type AdminToastItem } from "@/components/admin/AdminToast";
import {
  deleteAdminReviewApi,
  getAdminReviewDetailApi,
  getAdminReviewsApi,
  replyAdminReviewApi,
  updateAdminReviewReplyApi,
} from "@/api/admin-reviews";
import {
  formatReviewDate,
  getAspectLabel,
  getSentimentLabel,
  REVIEW_ASPECT_OPTIONS,
  REVIEW_REPLY_OPTIONS,
  REVIEW_SENTIMENT_OPTIONS,
  REVIEW_SORT_OPTIONS,
  type CommentProductResponse,
  type ReviewAspect,
  type ReviewFilterParams,
  type ReviewReplyStatus,
  type ReviewSentiment,
  type ReviewSortValue,
} from "@/types/admin-reviews";

const PAGE_SIZE = 10;

function Stars({ value }: { value: number | null }) {
  const rating = Math.max(0, Math.min(5, Math.round(value ?? 0)));
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(n => (
        <Star
          key={n}
          size={14}
          className={n <= rating ? "fill-amber-400 text-amber-400" : "text-ink-3"}
        />
      ))}
      <b className="ml-1 text-xs text-ink">{value ?? "—"}/5</b>
    </span>
  );
}

function Pill({ replied }: { replied: boolean }) {
  return replied ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success">
      <Check size={12} />
      Đã phản hồi
    </span>
  ) : (
    <span className="rounded-full bg-warn-soft px-2.5 py-1 text-[11px] font-semibold text-warn">
      Chưa phản hồi
    </span>
  );
}

function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-3 sm:p-6"
      onMouseDown={close}
    >
      <section
        role="dialog"
        aria-modal="true"
        className={`max-h-[92vh] w-full overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl ${wide ? "max-w-3xl" : "max-w-xl"
          }`}
        onMouseDown={e => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <button
            type="button"
            onClick={close}
            className="rounded-lg p-2 text-ink-2 hover:bg-surface-subtle"
          >
            <X size={18} />
          </button>
        </header>
        <div className="max-h-[calc(92vh-65px)] overflow-y-auto p-5">{children}</div>
      </section>
    </div>
  );
}

const inputClass =
  "h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15";
const selectClass =
  "h-10 rounded-lg border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15";
const labelClass = "mb-1.5 block text-xs font-semibold text-ink";

interface AdminReviewsViewProps {
  title?: string;
  subtitle?: string;
}

function AdminReviewsView({
  title = "Quản lý bình luận",
  subtitle = "Theo dõi đánh giá sản phẩm, phân tích cảm xúc và phản hồi khách hàng.",
}: AdminReviewsViewProps) {
  const searchParams = useSearchParams();
  const initialAspectParam = (searchParams.get("aspect") || "").toUpperCase() as ReviewAspect | "";
  const initialSentimentParam = (searchParams.get("sentiment") || "").toUpperCase() as
    | ReviewSentiment
    | "";
  const initialReplyStatusParam = (searchParams.get("replyStatus") || "").toUpperCase() as
    | ReviewReplyStatus
    | "";

  const { auth, isAppLoading } = useAuth();
  const isAdmin = auth.isAuthenticated && auth.user?.role?.toLowerCase() === "admin";
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [aspect, setAspect] = useState<ReviewAspect | "">(initialAspectParam);
  const [sentiment, setSentiment] = useState<ReviewSentiment | "">(
    initialAspectParam ? initialSentimentParam : ""
  );
  const [replyStatus, setReplyStatus] = useState<ReviewReplyStatus | "">(
    initialReplyStatusParam === "UNREPLIED" || initialReplyStatusParam === "REPLIED"
      ? initialReplyStatusParam
      : ""
  );
  const [sort, setSort] = useState<ReviewSortValue>("ngayDanhGia,desc");
  const [page, setPage] = useState(0);
  const [reload, setReload] = useState(0);
  const [reviews, setReviews] = useState<CommentProductResponse[]>([]);
  const [meta, setMeta] = useState({
    number: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
  });
  const [settledKey, setSettledKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<CommentProductResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [replyTarget, setReplyTarget] = useState<CommentProductResponse | null>(null);
  const [replyText, setReplyText] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CommentProductResponse | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [toasts, setToasts] = useState<AdminToastItem[]>([]);

  const toast = (item: Omit<AdminToastItem, "id">) => {
    const id = Date.now() + Math.floor(Math.random() * 999);
    setToasts(old => [...old, { ...item, id }]);
    window.setTimeout(() => setToasts(old => old.filter(x => x.id !== id)), 4500);
  };

  const filters = useMemo<ReviewFilterParams>(
    () => ({
      keyword,
      rating,
      aspect,
      sentiment: aspect ? sentiment : "",
      replyStatus,
      page,
      size: PAGE_SIZE,
      sort,
    }),
    [keyword, rating, aspect, sentiment, replyStatus, page, sort]
  );

  const queryKey = `${keyword}|${rating ?? ""}|${aspect}|${aspect ? sentiment : ""
    }|${replyStatus}|${sort}|${page}|${reload}`;
  const loading = !isAppLoading && settledKey !== queryKey;

  useEffect(() => {
    const t = window.setTimeout(() => {
      setKeyword(keywordInput.trim());
      setPage(0);
    }, 350);
    return () => window.clearTimeout(t);
  }, [keywordInput]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (isAppLoading || !isAdmin) return;
      setError(null);
      const result = await getAdminReviewsApi(filters);
      if (cancelled) return;
      if (result.ok) {
        setReviews(result.data.content);
        setMeta(result.data.page);
      } else {
        setReviews([]);
        setError(result.error);
      }
      setSettledKey(queryKey);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [filters, isAdmin, isAppLoading, queryKey]);

  const reset = () => {
    setKeywordInput("");
    setKeyword("");
    setRating(null);
    setAspect("");
    setSentiment("");
    setReplyStatus("");
    setSort("ngayDanhGia,desc");
    setPage(0);
  };

  const activeCount = [rating !== null, !!aspect, !!(aspect && sentiment), !!replyStatus].filter(
    Boolean
  ).length;

  const openDetail = async (item: CommentProductResponse) => {
    setDetail(item);
    setDetailLoading(true);
    const result = await getAdminReviewDetailApi(item.id);
    setDetailLoading(false);
    if (result.ok) setDetail(result.data);
    else {
      setDetail(null);
      toast({
        variant: "danger",
        title: "Không thể tải chi tiết",
        description: result.error,
      });
    }
  };

  const openReply = (item: CommentProductResponse) => {
    setReplyTarget(item);
    setReplyText(item.feedbackContent || "");
  };

  const saveReply = async () => {
    if (!replyTarget || !replyText.trim() || saving) return;
    if (replyText.trim().length > 255) {
      toast({
        variant: "danger",
        title: "Nội dung quá dài",
        description: "Phản hồi không được vượt quá 255 ký tự.",
      });
      return;
    }
    setSaving(true);
    const body = { feedbackContent: replyText.trim() };
    const result =
      replyTarget.feedback === 1
        ? await updateAdminReviewReplyApi(replyTarget.id, body)
        : await replyAdminReviewApi(replyTarget.id, body);
    setSaving(false);
    if (!result.ok) {
      toast({
        variant: "danger",
        title: "Không thể lưu phản hồi",
        description: result.error,
      });
      return;
    }
    setReplyTarget(null);
    toast({
      variant: "success",
      title: "Đã lưu phản hồi",
      description: "Phản hồi bình luận đã được cập nhật.",
    });
    setReload(x => x + 1);
  };

  const removeReview = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    const result = await deleteAdminReviewApi(deleteTarget.id);
    setDeleting(false);
    if (!result.ok) {
      toast({
        variant: "danger",
        title: "Xóa bình luận thất bại",
        description: result.error,
      });
      return;
    }
    setDeleteTarget(null);
    toast({
      variant: "success",
      title: "Đã xóa bình luận",
      description: `Bình luận #${deleteTarget.id} đã được xóa.`,
    });
    if (reviews.length === 1 && page > 0) setPage(p => Math.max(0, p - 1));
    else setReload(x => x + 1);
  };

  return (
    <div className="space-y-5">
      <AdminToastStack
        toasts={toasts}
        onDismiss={id => setToasts(old => old.filter(x => x.id !== id))}
      />

      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{title}</h1>
          <p className="max-w-2xl text-sm text-ink-2">{subtitle}</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={() => setReload(x => x + 1)}
          disabled={loading || isAppLoading}
        >
          <Icon icon={RefreshCw} size={16} />
          <span>Làm mới</span>
        </Button>
      </div>

      {!isAppLoading && !isAdmin && (
        <Alert variant="warn" title="Yêu cầu quyền Quản trị viên (ADMIN)">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-1.5 text-xs sm:text-sm">
              <Icon icon={ShieldAlert} size={15} />
              API <code className="font-mono">/api/admin/reviews</code> yêu cầu vai trò{" "}
              <strong>ADMIN</strong>.
            </span>
            <Link
              href="/login?next=/admin/reviews"
              className="inline-flex min-h-[36px] items-center justify-center rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-ink-inverse hover:bg-brand-hover"
            >
              Đăng nhập tài khoản Admin
            </Link>
          </div>
        </Alert>
      )}

      {isAdmin && (
        <>
          <section className="rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
                <div className="relative h-10 min-w-0 flex-1">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
                  />
                  <input
                    value={keywordInput}
                    onChange={e => setKeywordInput(e.target.value)}
                    placeholder="Tìm nội dung, khách hàng, sản phẩm..."
                    className={`${inputClass} pl-10 pr-9`}
                  />
                  {keywordInput && (
                    <button
                      type="button"
                      aria-label="Xóa từ khóa"
                      onClick={() => setKeywordInput("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-3 hover:bg-surface-subtle hover:text-ink"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] lg:flex lg:shrink-0 lg:items-center">
                  <select
                    value={replyStatus}
                    onChange={e => {
                      setReplyStatus(e.target.value as ReviewReplyStatus | "");
                      setPage(0);
                    }}
                    className={`${selectClass} w-full lg:w-44`}
                  >
                    {REVIEW_REPLY_OPTIONS.map(x => (
                      <option key={x.value || "all"} value={x.value}>
                        {x.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={sort}
                    onChange={e => {
                      setSort(e.target.value as ReviewSortValue);
                      setPage(0);
                    }}
                    className={`${selectClass} w-full lg:w-48`}
                  >
                    {REVIEW_SORT_OPTIONS.map(x => (
                      <option key={x.value} value={x.value}>
                        {x.label}
                      </option>
                    ))}
                  </select>

                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => setFilterOpen(true)}
                    className="h-10 shrink-0 justify-center"
                  >
                    <Icon icon={Filter} size={15} />
                    <span>Lọc{activeCount ? ` (${activeCount})` : ""}</span>
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <p className="text-xs text-ink-2">
                  <strong className="text-ink">{meta.totalElements.toLocaleString("vi-VN")}</strong>{" "}
                  bình luận
                  {activeCount ? ` · ${activeCount} bộ lọc` : ""}
                </p>
                {(keyword || activeCount || sort !== "ngayDanhGia,desc") && (
                  <button
                    type="button"
                    onClick={reset}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-5">
              <div>
                <h2 className="text-sm font-bold text-ink">Danh sách đánh giá</h2>
                <p className="mt-0.5 text-xs text-ink-2">
                  Hiển thị {reviews.length} trên {meta.totalElements.toLocaleString("vi-VN")} bình
                  luận
                </p>
              </div>
              <span className="rounded-lg bg-surface-subtle px-2.5 py-1 text-xs text-ink-2">
                Trang {meta.number + 1}/{Math.max(meta.totalPages, 1)}
              </span>
            </div>

            {loading || isAppLoading ? (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-ink-2">
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand" />
                <span className="text-sm">Đang tải bình luận...</span>
              </div>
            ) : error ? (
              <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
                <AlertCircle size={30} className="text-danger" />
                <p className="mt-3 max-w-lg text-sm text-danger">{error}</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setReload(x => x + 1)}
                  className="mt-4"
                >
                  Thử lại
                </Button>
              </div>
            ) : reviews.length === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
                <MessageCircle size={34} className="text-ink-3" />
                <p className="mt-3 text-sm font-semibold text-ink">Không có bình luận</p>
                <p className="mt-1 text-xs text-ink-2">Thử thay đổi từ khóa hoặc bộ lọc.</p>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-4 text-xs font-semibold text-brand hover:underline"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {reviews.map(item => (
                  <article
                    key={item.id}
                    className="grid gap-4 px-4 py-4 transition-colors hover:bg-canvas/60 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto]"
                  >
                    <div className="min-w-0 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-sm font-bold text-ink">
                              {item.customerName || "Khách hàng ẩn danh"}
                            </h3>
                            {item.verified === 1 && (
                              <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success">
                                Đã mua hàng
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-ink-2">
                            {formatReviewDate(item.ngayDanhGia)} · Mã #{item.id}
                          </p>
                        </div>
                        <Pill replied={item.feedback === 1} />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <Stars value={item.rate} />
                        <span className="max-w-full truncate text-xs text-ink-2">
                          {item.productName || `Sản phẩm #${item.idSp ?? "—"}`}
                        </span>
                      </div>

                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink">
                        {item.content || "(Không có nội dung)"}
                      </p>

                      {item.img && (
                        <a
                          href={item.img}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block"
                        >
                          <img
                            src={item.img}
                            alt="Ảnh đánh giá"
                            className="h-24 w-24 rounded-lg border border-line bg-canvas object-cover"
                          />
                        </a>
                      )}

                      {item.feedbackContent && (
                        <div className="rounded-lg border border-line bg-surface-subtle px-3 py-2.5">
                          <p className="text-[11px] font-semibold text-brand">
                            Phản hồi của {item.nhanVien || "Quản trị viên"}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-ink-2">
                            {item.feedbackContent}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-row items-center gap-2 border-t border-line pt-3 lg:flex-col lg:items-stretch lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void openDetail(item)}
                      >
                        Chi tiết
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => openReply(item)}
                      >
                        <Icon icon={MessageCircle} size={14} />
                        <span>{item.feedback === 1 ? "Sửa phản hồi" : "Trả lời"}</span>
                      </Button>
                      <button
                        type="button"
                        aria-label="Xóa bình luận"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-danger/30 text-danger hover:bg-danger-soft"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {!loading && !error && meta.totalPages > 1 && (
              <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-xs text-ink-2">
                  Trang <strong className="text-ink">{meta.number + 1}</strong> / {meta.totalPages} ·{" "}
                  {meta.totalElements} kết quả
                </p>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={page <= 0}
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                  >
                    <Icon icon={ChevronLeft} size={15} />
                    <span>Trước</span>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={page + 1 >= meta.totalPages}
                    onClick={() => setPage(p => Math.min(meta.totalPages - 1, p + 1))}
                  >
                    <span>Sau</span>
                    <Icon icon={ChevronRight} size={15} />
                  </Button>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {filterOpen && (
        <Modal title="Bộ lọc bình luận" close={() => setFilterOpen(false)}>
          <div className="space-y-5">
            <div>
              <label className={labelClass}>Đánh giá</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: "", label: "Tất cả" },
                  ...[5, 4, 3, 2, 1].map(n => ({ value: String(n), label: `${n} sao` })),
                ].map(x => (
                  <button
                    key={x.value || "all"}
                    type="button"
                    onClick={() => {
                      setRating(x.value ? Number(x.value) : null);
                      setPage(0);
                    }}
                    className={`rounded-full border px-3 py-2 text-xs font-semibold ${(!x.value && rating === null) || (!!x.value && rating === Number(x.value))
                        ? "border-brand bg-brand text-ink-inverse"
                        : "border-line bg-surface text-ink hover:bg-surface-subtle"
                      }`}
                  >
                    {x.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass}>Khía cạnh</label>
              <select
                value={aspect}
                onChange={e => {
                  setAspect(e.target.value as ReviewAspect | "");
                  if (!e.target.value) setSentiment("");
                  setPage(0);
                }}
                className={inputClass}
              >
                <option value="">Tất cả khía cạnh</option>
                {REVIEW_ASPECT_OPTIONS.map(x => (
                  <option key={x.value} value={x.value}>
                    {x.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Cảm xúc của khía cạnh</label>
              <select
                value={sentiment}
                disabled={!aspect}
                onChange={e => {
                  setSentiment(e.target.value as ReviewSentiment | "");
                  setPage(0);
                }}
                className={`${inputClass} disabled:opacity-50`}
              >
                {REVIEW_SENTIMENT_OPTIONS.map(x => (
                  <option key={x.value || "all"} value={x.value}>
                    {x.label}
                  </option>
                ))}
              </select>
              {!aspect && (
                <p className="mt-1 text-[11px] text-ink-2">
                  Chọn khía cạnh trước. Backend chỉ áp dụng lọc cảm xúc khi có aspect.
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Trạng thái phản hồi</label>
              <select
                value={replyStatus}
                onChange={e => {
                  setReplyStatus(e.target.value as ReviewReplyStatus | "");
                  setPage(0);
                }}
                className={inputClass}
              >
                {REVIEW_REPLY_OPTIONS.map(x => (
                  <option key={x.value || "all"} value={x.value}>
                    {x.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 border-t border-line pt-4">
              <Button type="button" variant="secondary" size="md" className="flex-1" onClick={reset}>
                Đặt lại
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                className="flex-1"
                onClick={() => setFilterOpen(false)}
              >
                Áp dụng
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {detail && (
        <Modal title="Chi tiết bình luận" wide close={() => setDetail(null)}>
          {detailLoading ? (
            <p className="py-12 text-center text-sm text-ink-2">Đang tải chi tiết...</p>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-base font-bold text-ink">
                    {detail.customerName || "Khách hàng ẩn danh"}
                  </h3>
                  <p className="mt-1 text-xs text-ink-2">
                    {detail.customerEmail || "Không có email"} ·{" "}
                    {detail.customerPhone || "Không có số điện thoại"}
                  </p>
                </div>
                <Pill replied={detail.feedback === 1} />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Stars value={detail.rate} />
                <span className="text-xs text-ink-2">
                  {detail.productName || `Sản phẩm #${detail.idSp ?? "—"}`}
                </span>
              </div>

              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink">
                {detail.content || "(Không có nội dung)"}
              </p>

              {detail.img && (
                <a href={detail.img} target="_blank" rel="noreferrer">
                  <img
                    src={detail.img}
                    alt="Ảnh đánh giá"
                    className="max-h-72 max-w-full rounded-xl border border-line object-contain"
                  />
                </a>
              )}

              <div className="grid gap-3 rounded-xl border border-line bg-canvas p-4 sm:grid-cols-2">
                {[
                  ["Ngày đánh giá", formatReviewDate(detail.ngayDanhGia)],
                  ["Mã đơn", detail.orderId ?? "—"],
                  ["Biến thể", detail.variantLabel || "—"],
                  ["Nguồn", detail.source || "—"],
                  ["Hữu ích", detail.helpfulCount ?? 0],
                  [
                    "Hợp lệ",
                    detail.isValid == null ? "Chưa xác định" : detail.isValid ? "Có" : "Không",
                  ],
                ].map(([k, v]) => (
                  <div key={String(k)}>
                    <p className="text-[11px] text-ink-2">{k}</p>
                    <p className="mt-1 text-xs font-medium text-ink">{v}</p>
                  </div>
                ))}
                {detail.invalidReason && (
                  <div className="sm:col-span-2">
                    <p className="text-[11px] text-ink-2">Lý do</p>
                    <p className="mt-1 text-xs text-danger">{detail.invalidReason}</p>
                  </div>
                )}
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold text-ink">
                  Phân tích cảm xúc theo khía cạnh
                </h4>
                {detail.aspectSentiments?.length ? (
                  <div className="space-y-2">
                    {detail.aspectSentiments.map((x, i) => (
                      <div
                        key={`${x.aspect}-${i}`}
                        className="flex items-center justify-between rounded-lg border border-line p-3"
                      >
                        <div>
                          <p className="text-xs font-semibold text-ink">
                            {getAspectLabel(x.aspect)}
                          </p>
                          <p className="mt-1 text-[11px] text-ink-2">
                            {getSentimentLabel(x.sentiment)}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-ink">
                          {x.confidence == null ? "—" : `${(x.confidence * 100).toFixed(1)}%`}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-ink-2">Chưa có dữ liệu phân tích.</p>
                )}
              </div>

              {detail.feedbackContent && (
                <div className="rounded-xl border border-success/20 bg-success-soft p-4">
                  <p className="text-xs font-bold text-success">
                    Phản hồi · {detail.nhanVien || "Admin"}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink">
                    {detail.feedbackContent}
                  </p>
                  <p className="mt-2 text-[11px] text-ink-2">
                    {formatReviewDate(detail.ngayPhanHoi)}
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setDetail(null);
                    openReply(detail);
                  }}
                >
                  <Icon icon={MessageCircle} size={15} />
                  <span>{detail.feedback === 1 ? "Sửa phản hồi" : "Trả lời bình luận"}</span>
                </Button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {replyTarget && (
        <Modal
          title={replyTarget.feedback === 1 ? "Sửa phản hồi" : "Trả lời bình luận"}
          close={() => !saving && setReplyTarget(null)}
        >
          <div className="space-y-4">
            <div className="rounded-lg bg-surface-subtle p-3">
              <p className="text-[11px] font-semibold text-ink-2">
                {replyTarget.customerName || "Khách hàng ẩn danh"} ·{" "}
                {replyTarget.productName || `Sản phẩm #${replyTarget.idSp ?? "—"}`}
              </p>
              <p className="mt-1 line-clamp-3 text-xs leading-5 text-ink">
                {replyTarget.content || "(Không có nội dung)"}
              </p>
            </div>

            <div>
              <label className={labelClass}>Nội dung phản hồi</label>
              <textarea
                rows={5}
                maxLength={255}
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                placeholder="Nhập nội dung phản hồi..."
                className="w-full resize-y rounded-lg border border-line bg-canvas p-3 text-sm leading-6 text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
              <p className="mt-1 text-right text-[11px] text-ink-2">{replyText.length}/255</p>
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={saving}
                onClick={() => setReplyTarget(null)}
              >
                Hủy
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={saving || !replyText.trim()}
                onClick={() => void saveReply()}
              >
                <Icon icon={saving ? RefreshCw : Send} size={15} />
                <span>{saving ? "Đang lưu..." : "Lưu phản hồi"}</span>
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <Modal
          title="Xác nhận xóa bình luận"
          close={() => !deleting && setDeleteTarget(null)}
        >
          <div className="space-y-4">
            <div className="flex gap-3 rounded-xl border border-danger/20 bg-danger-soft p-4">
              <AlertCircle size={20} className="mt-0.5 shrink-0 text-danger" />
              <div>
                <p className="text-sm font-semibold text-ink">
                  Bạn có chắc chắn muốn xóa bình luận này?
                </p>
                <p className="mt-1 text-xs leading-5 text-ink-2">
                  Thao tác không thể hoàn tác. Bình luận #{deleteTarget.id} sẽ bị xóa khỏi hệ thống.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-line bg-canvas p-3">
              <p className="text-xs font-semibold text-ink">
                {deleteTarget.customerName || "Khách hàng ẩn danh"}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-ink-2">
                {deleteTarget.content || "(Không có nội dung)"}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Hủy
              </Button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void removeReview()}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-danger px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                <Trash2 size={15} />
                {deleting ? "Đang xóa..." : "Xóa bình luận"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default function AdminProductCommentsPage() {
  return (
    <Suspense fallback={null}>
      <AdminReviewsView />
    </Suspense>
  );
}