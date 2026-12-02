"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Package,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCustomerOrderDetailApi } from "@/api/customer-orders";
import {
  fetchExistingCustomerCommentApi,
  saveCustomerCommentApi,
} from "@/api/customer-comments";
import {
  formatVariantLabel,
  type CustomerCommentResponse,
  type CustomerOrderItem,
} from "@/types/customer-order";
import { cn } from "@/lib/utils";

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB matching backend multipart config

export interface OrderReviewModalProps {
  isOpen: boolean;
  orderId: number | null;
  orderCode?: string | null;
  initialItems?: CustomerOrderItem[];
  initialVariantId?: number | null;
  onClose: () => void;
  onSuccess: (result: {
    orderId: number;
    variantId: number;
    isEdit: boolean;
    comment: CustomerCommentResponse;
  }) => void;
}

function clampHalfStar(value: number): number {
  const rounded = Math.round(value * 2) / 2;
  return Math.min(5, Math.max(0.5, rounded));
}

function getRatingLabel(rate: number): string {
  if (rate >= 4.5) return "Tuyệt vời";
  if (rate >= 3.5) return "Hài lòng";
  if (rate >= 2.5) return "Bình thường";
  if (rate >= 1.5) return "Không hài lòng";
  return "Rất tệ";
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function OrderReviewModal({
  isOpen,
  orderId,
  orderCode,
  initialItems,
  initialVariantId,
  onClose,
  onSuccess,
}: OrderReviewModalProps) {
  if (!isOpen || orderId === null) return null;

  return (
    <OrderReviewModalContent
      key={`${orderId}-${initialVariantId ?? "auto"}`}
      orderId={orderId}
      orderCode={orderCode}
      initialItems={initialItems}
      initialVariantId={initialVariantId}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

interface OrderReviewModalContentProps {
  orderId: number;
  orderCode?: string | null;
  initialItems?: CustomerOrderItem[];
  initialVariantId?: number | null;
  onClose: () => void;
  onSuccess: (result: {
    orderId: number;
    variantId: number;
    isEdit: boolean;
    comment: CustomerCommentResponse;
  }) => void;
}

function OrderReviewModalContent({
  orderId,
  orderCode,
  initialItems,
  initialVariantId,
  onClose,
  onSuccess,
}: OrderReviewModalContentProps) {
  const hasInitialItems = Boolean(initialItems && initialItems.length > 0);
  const initialSelectedVariant = useMemo(() => {
    if (!initialItems || initialItems.length === 0) return null;
    const match =
      initialItems.find((it) => it.variantId === initialVariantId) ||
      initialItems.find((it) => it.variantId !== null);
    return match?.variantId ?? null;
  }, [initialItems, initialVariantId]);

  const [items, setItems] = useState<CustomerOrderItem[]>(initialItems || []);
  const [resolvedOrderCode, setResolvedOrderCode] = useState<string>(
    orderCode || ""
  );
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    initialSelectedVariant
  );

  const [isLoadingOrder, setIsLoadingOrder] = useState(!hasInitialItems);
  const [loadedVariantKey, setLoadedVariantKey] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [rate, setRate] = useState<number>(5);
  const [hoverRate, setHoverRate] = useState<number | null>(null);
  const [content, setContent] = useState<string>("");
  const [img, setImg] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewError, setImagePreviewError] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedItem = useMemo(
    () => items.find((item) => item.variantId === selectedVariantId) ?? null,
    [items, selectedVariantId]
  );

  const currentVariantKey =
    selectedVariantId !== null ? `${orderId}-${selectedVariantId}` : "";
  const isLoadingExist =
    Boolean(currentVariantKey) && loadedVariantKey !== currentVariantKey;

  const previewObjectUrl = useMemo(() => {
    if (!selectedFile) return null;
    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  useEffect(() => {
    if (!previewObjectUrl) return;
    return () => {
      URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  // Load order items if opened directly from order card
  useEffect(() => {
    if (hasInitialItems) return;

    let cancelled = false;
    async function fetchItems() {
      const res = await getCustomerOrderDetailApi(orderId);
      if (cancelled) return;

      if (!res.ok) {
        setError(res.error);
        setItems([]);
        setSelectedVariantId(null);
      } else {
        const orderItems = res.data.items || [];
        setResolvedOrderCode(res.data.codeCart);
        setItems(orderItems);
        const target =
          orderItems.find((it) => it.variantId === initialVariantId) ||
          orderItems.find((it) => it.variantId !== null);
        setSelectedVariantId(target?.variantId ?? null);
      }
      setIsLoadingOrder(false);
    }

    void fetchItems();

    return () => {
      cancelled = true;
    };
  }, [hasInitialItems, orderId, initialVariantId]);

  // Always check GET /api/customer/comments/exist when (orderId, selectedVariantId) is active
  useEffect(() => {
    if (selectedVariantId === null) return;

    let cancelled = false;
    const targetKey = `${orderId}-${selectedVariantId}`;

    async function fetchExisting() {
      const res = await fetchExistingCustomerCommentApi(
        orderId,
        selectedVariantId!
      );
      if (cancelled) return;

      if (!res.ok) {
        setIsEditing(false);
        setRate(5);
        setContent("");
        setImg("");
        setError(res.error);
      } else if (res.data) {
        setIsEditing(true);
        setRate(clampHalfStar(Number(res.data.rate ?? 5)));
        setContent(res.data.content ?? "");
        setImg(res.data.img ?? "");
        setError(null);
      } else {
        setIsEditing(false);
        setRate(5);
        setContent("");
        setImg("");
        setError(null);
      }
      setSelectedFile(null);
      setFileError(null);
      setImagePreviewError(false);
      setLoadedVariantKey(targetKey);
    }

    void fetchExisting();

    return () => {
      cancelled = true;
    };
  }, [orderId, selectedVariantId]);

  // Modal lifecycle: body overflow & Escape
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  const displayRate = hoverRate ?? rate;
  const activePreviewSrc = previewObjectUrl || img.trim() || "";

  const handleSelectVariant = (variantId: number | null) => {
    if (variantId === null || variantId === selectedVariantId) return;
    setError(null);
    setFileError(null);
    setSelectedFile(null);
    setSelectedVariantId(variantId);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFileError(null);
    setError(null);

    if (!file.type.startsWith("image/")) {
      setFileError("Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP).");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFileError("Kích thước ảnh không được vượt quá 10MB.");
      return;
    }

    setSelectedFile(file);
    setImagePreviewError(false);
  };

  const handleRemoveImage = () => {
    if (selectedFile) {
      setSelectedFile(null);
      setFileError(null);
      setImagePreviewError(false);
      return;
    }
    setImg("");
    setImagePreviewError(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || selectedVariantId === null) return;

    const trimmedImg = img.trim();
    if (!selectedFile && trimmedImg.length > 255) {
      setError("Đường dẫn hình ảnh không được vượt quá 255 ký tự.");
      return;
    }

    if (rate < 0.5 || rate > 5) {
      setError("Vui lòng chọn số sao từ 0.5 đến 5.0.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = await saveCustomerCommentApi({
      orderId,
      maphienbansp: selectedVariantId,
      rate,
      content: content.trim(),
      img: trimmedImg,
      file: selectedFile,
    });

    setIsSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onSuccess({
      orderId,
      variantId: selectedVariantId,
      isEdit: isEditing,
      comment: res.data,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-review-modal-title"
      className="fixed inset-0 z-[1350] flex items-center justify-center p-0 sm:p-4 bg-ink/50 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="absolute inset-0"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full sm:max-w-xl max-h-[94vh] sm:max-h-[88vh] flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-line bg-surface shadow-2xl animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 shrink-0">
          <div>
            <h2
              id="order-review-modal-title"
              className="text-base font-bold text-ink sm:text-lg"
            >
              {isEditing ? "Chỉnh sửa đánh giá sản phẩm" : "Đánh giá sản phẩm"}
            </h2>
            {resolvedOrderCode && (
              <p className="mt-0.5 text-xs text-ink-2">
                Đơn hàng:{" "}
                <span className="font-mono font-semibold text-ink">
                  {resolvedOrderCode}
                </span>
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại đánh giá"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-5"
        >
          {isLoadingOrder ? (
            <div className="space-y-4" aria-busy="true">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          ) : (
            <>
              {/* Product selector when order has multiple products */}
              {items.length > 1 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
                    Chọn sản phẩm cần đánh giá
                  </p>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {items.map((item, idx) => {
                      if (item.variantId === null) return null;
                      const active = item.variantId === selectedVariantId;
                      return (
                        <button
                          key={`${item.variantId}-${idx}`}
                          type="button"
                          onClick={() => handleSelectVariant(item.variantId)}
                          className={cn(
                            "flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer max-w-[240px]",
                            active
                              ? "border-brand bg-brand text-ink-inverse"
                              : "border-line bg-canvas text-ink hover:bg-surface-subtle"
                          )}
                        >
                          <img
                            src={
                              item.thumbnail || "/images/placeholder-phone.webp"
                            }
                            alt={item.productName || "Sản phẩm"}
                            className="h-8 w-8 shrink-0 rounded bg-white object-contain p-0.5"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold">
                              {item.productName || "Sản phẩm"}
                            </p>
                            <p
                              className={cn(
                                "truncate text-[11px]",
                                active ? "text-white/80" : "text-ink-3"
                              )}
                            >
                              {formatVariantLabel(item) ||
                                `Phiên bản #${item.variantId}`}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected Product Card */}
              {selectedItem ? (
                <div className="flex items-center gap-3 rounded-xl border border-line bg-canvas p-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                    <img
                      src={
                        selectedItem.thumbnail ||
                        "/images/placeholder-phone.webp"
                      }
                      alt={selectedItem.productName || "Sản phẩm"}
                      className="h-full w-full object-contain p-1"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {selectedItem.productName || "Sản phẩm"}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-2">
                      {formatVariantLabel(selectedItem) ||
                        "Phiên bản tiêu chuẩn"}
                    </p>
                  </div>
                  {isEditing && !isLoadingExist && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success">
                      <Icon icon={CheckCircle2} size={12} />
                      Đã đánh giá
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas p-4 text-sm text-ink-2">
                  <Icon icon={Package} size={18} />
                  <span>Không tìm thấy thông tin sản phẩm để đánh giá.</span>
                </div>
              )}

              {error && (
                <Alert variant="danger" title="Thông báo">
                  {error}
                </Alert>
              )}

              {isLoadingExist ? (
                <div className="space-y-3 py-2" aria-busy="true">
                  <div className="flex items-center gap-2 text-xs text-ink-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang kiểm tra đánh giá trước đó...</span>
                  </div>
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-24 w-full rounded-lg" />
                </div>
              ) : (
                <>
                  {/* Half-Star Rating Picker */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-sm font-semibold text-ink">
                        Mức độ hài lòng (hỗ trợ nửa sao)
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 border border-amber-200">
                          {displayRate.toFixed(1)} / 5.0 sao
                        </span>
                        <span className="text-xs font-medium text-ink-2">
                          {getRatingLabel(displayRate)}
                        </span>
                      </div>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-canvas px-4 py-3"
                      onMouseLeave={() => setHoverRate(null)}
                    >
                      <div
                        className="flex items-center gap-1.5"
                        role="radiogroup"
                        aria-label="Chọn số sao từ 0.5 đến 5.0"
                      >
                        {[1, 2, 3, 4, 5].map((starIndex) => {
                          const leftValue = starIndex - 0.5;
                          const rightValue = starIndex;
                          const isFull = displayRate >= starIndex;
                          const isHalf = !isFull && displayRate >= leftValue;

                          return (
                            <div
                              key={starIndex}
                              className="relative h-9 w-9 select-none"
                            >
                              <Star
                                size={36}
                                className="h-9 w-9 text-line fill-surface stroke-[1.6]"
                                aria-hidden="true"
                              />

                              {(isFull || isHalf) && (
                                <div
                                  className={cn(
                                    "pointer-events-none absolute inset-y-0 left-0 overflow-hidden",
                                    isFull ? "w-full" : "w-1/2"
                                  )}
                                >
                                  <Star
                                    size={36}
                                    className="h-9 w-9 text-amber-400 fill-amber-400 stroke-[1.6]"
                                    aria-hidden="true"
                                  />
                                </div>
                              )}

                              <button
                                type="button"
                                role="radio"
                                aria-checked={rate === leftValue}
                                aria-label={`Chọn ${leftValue} sao`}
                                onMouseEnter={() => setHoverRate(leftValue)}
                                onFocus={() => setHoverRate(leftValue)}
                                onBlur={() => setHoverRate(null)}
                                onClick={() => setRate(leftValue)}
                                className="absolute inset-y-0 left-0 w-1/2 cursor-pointer rounded-l-sm focus-visible:outline-2 focus-visible:outline-brand"
                              />

                              <button
                                type="button"
                                role="radio"
                                aria-checked={rate === rightValue}
                                aria-label={`Chọn ${rightValue} sao`}
                                onMouseEnter={() => setHoverRate(rightValue)}
                                onFocus={() => setHoverRate(rightValue)}
                                onBlur={() => setHoverRate(null)}
                                onClick={() => setRate(rightValue)}
                                className="absolute inset-y-0 right-0 w-1/2 cursor-pointer rounded-r-sm focus-visible:outline-2 focus-visible:outline-brand"
                              />
                            </div>
                          );
                        })}
                      </div>

                      <div className="ml-auto flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setRate((prev) => clampHalfStar(prev - 0.5))
                          }
                          disabled={rate <= 0.5}
                          aria-label="Giảm 0.5 sao"
                          className="h-8 rounded-md border border-line bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-40 cursor-pointer"
                        >
                          -0.5
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRate((prev) => clampHalfStar(prev + 0.5))
                          }
                          disabled={rate >= 5}
                          aria-label="Tăng 0.5 sao"
                          className="h-8 rounded-md border border-line bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-40 cursor-pointer"
                        >
                          +0.5
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Content Textarea */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="review-content"
                      className="block text-sm font-semibold text-ink"
                    >
                      Nhận xét chi tiết
                    </label>
                    <textarea
                      id="review-content"
                      rows={4}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="Chia sẻ trải nghiệm thực tế của bạn về hiệu năng, pin, camera, màn hình..."
                      maxLength={2000}
                      className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
                    />
                    <p className="text-right text-[11px] text-ink-3">
                      {content.length}/2000 ký tự
                    </p>
                  </div>

                  {/* Image File Upload + URL + Preview */}
                  <div className="space-y-2">
                    <label
                      htmlFor="review-image-url"
                      className="block text-sm font-semibold text-ink"
                    >
                      Hình ảnh đính kèm (tùy chọn)
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <div className="relative flex-1">
                        <input
                          id="review-image-url"
                          type="url"
                          value={img}
                          onChange={(e) => {
                            setImg(e.target.value);
                            setImagePreviewError(false);
                          }}
                          disabled={isSubmitting}
                          placeholder="Đường dẫn ảnh hoặc chọn tệp từ thiết bị"
                          maxLength={255}
                          className="h-10 w-full rounded-lg border border-line bg-surface pl-3 pr-9 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
                        />
                        {img && (
                          <button
                            type="button"
                            onClick={() => {
                              setImg("");
                              setImagePreviewError(false);
                            }}
                            aria-label="Xóa đường dẫn ảnh"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink cursor-pointer"
                          >
                            <Icon icon={X} size={15} />
                          </button>
                        )}
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isSubmitting}
                        onClick={() => fileInputRef.current?.click()}
                        className="h-10 shrink-0"
                      >
                        <Icon icon={ImagePlus} size={15} />
                        {selectedFile ? "Đổi ảnh khác" : "Chọn ảnh"}
                      </Button>
                    </div>

                    {isEditing && img.trim() && !selectedFile && (
                      <p className="text-xs text-ink-2">
                        Nếu không chọn ảnh mới, đánh giá sẽ giữ nguyên ảnh hiện tại.
                      </p>
                    )}

                    {fileError && (
                      <p className="text-xs leading-5 text-danger">{fileError}</p>
                    )}

                    {activePreviewSrc && (
                      <div className="mt-2 flex items-start gap-3 rounded-xl border border-line bg-canvas p-3">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-line bg-surface flex items-center justify-center">
                          {imagePreviewError ? (
                            <span className="px-2 text-center text-[11px] text-ink-3">
                              Không tải được ảnh
                            </span>
                          ) : (
                            <img
                              src={activePreviewSrc}
                              alt="Xem trước ảnh đánh giá"
                              onError={() => setImagePreviewError(true)}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          {selectedFile ? (
                            <>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center rounded-full bg-info-soft px-2 py-0.5 text-[11px] font-semibold text-info">
                                  Ảnh mới sẽ tải lên
                                </span>
                                <span className="text-[11px] text-ink-3">
                                  {formatFileSize(selectedFile.size)}
                                </span>
                              </div>
                              <p className="truncate text-xs font-medium text-ink">
                                {selectedFile.name}
                              </p>
                            </>
                          ) : (
                            <>
                              <span className="inline-flex items-center rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-2">
                                {isEditing ? "Ảnh hiện tại" : "Xem trước ảnh"}
                              </span>
                              <p className="truncate text-xs font-medium text-ink">
                                {img.trim()}
                              </p>
                            </>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isSubmitting}
                            onClick={handleRemoveImage}
                            className="h-8 px-2.5 text-xs text-danger hover:bg-danger-soft hover:text-danger"
                          >
                            <Icon icon={Trash2} size={14} />
                            {selectedFile ? "Hủy chọn ảnh mới" : "Xóa ảnh"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {/* Footer inside form */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={isSubmitting}
              disabled={
                isLoadingOrder ||
                isLoadingExist ||
                selectedVariantId === null
              }
              className="w-full sm:w-auto"
            >
              {isEditing ? "Cập nhật đánh giá" : "Gửi đánh giá"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
