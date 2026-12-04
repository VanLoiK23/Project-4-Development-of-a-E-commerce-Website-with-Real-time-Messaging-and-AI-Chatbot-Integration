"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  Archive,
  ArchiveRestore,
  Barcode,
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileDown,
  FileText,
  MapPin,
  Package,
  Receipt,
  Smartphone,
  UserCheck,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { getAdminImportReceiptDetailApi } from "@/api/admin-import-receipts";
import { formatVND } from "@/lib/formatters";
import { formatOrderDateTime } from "@/types/customer-order";
import {
  formatImportLineVariant,
  formatImportReceiptCode,
  isImportReceiptArchived,
  type AdminImportReceiptViewMode,
  type CTPhieuNhapResponse,
  type PhieuNhapResponse,
} from "@/types/admin-import-receipt";

export interface AdminImportReceiptDetailModalProps {
  isOpen: boolean;
  receiptId: number | null;
  viewMode: AdminImportReceiptViewMode;
  reloadSignal: number;
  actionLoadingId: number | null;
  exportingReceiptId: number | null;
  onClose: () => void;
  onRequestArchive: (receipt: PhieuNhapResponse) => void;
  onRequestRestore: (receipt: PhieuNhapResponse) => void;
  onExportWord: (receipt: PhieuNhapResponse) => void;
}

const IMEI_PREVIEW_LIMIT = 8;

function ImportLineThumbnail({
  src,
  alt,
}: {
  src?: string | null;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink-3">
        <Icon icon={Smartphone} size={20} />
      </div>
    );
  }

  return (
    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas">
      <Image
        src={src}
        alt={alt}
        fill
        sizes="48px"
        unoptimized
        onError={() => setFailed(true)}
        className="object-contain p-1"
      />
    </div>
  );
}

function ImeiListSection({ imeis }: { imeis?: number[] }) {
  const [expanded, setExpanded] = useState(false);

  if (!imeis || imeis.length === 0) {
    return <span className="text-xs text-ink-3">Không có IMEI</span>;
  }

  const shouldTruncate = imeis.length > IMEI_PREVIEW_LIMIT;
  const visibleImeis =
    shouldTruncate && !expanded ? imeis.slice(0, IMEI_PREVIEW_LIMIT) : imeis;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {visibleImeis.map((imei) => (
          <span
            key={imei}
            className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-ink"
          >
            <Icon icon={Barcode} size={11} className="text-ink-3" />
            <span>{imei}</span>
          </span>
        ))}
      </div>

      {shouldTruncate && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-tech hover:underline cursor-pointer"
        >
          <Icon icon={expanded ? ChevronUp : ChevronDown} size={13} />
          <span>
            {expanded
              ? "Thu gọn danh sách IMEI"
              : `Xem tất cả ${imeis.length} IMEI (+${imeis.length - IMEI_PREVIEW_LIMIT})`}
          </span>
        </button>
      )}
    </div>
  );
}

export function AdminImportReceiptDetailModal({
  isOpen,
  receiptId,
  viewMode,
  reloadSignal,
  actionLoadingId,
  exportingReceiptId,
  onClose,
  onRequestArchive,
  onRequestRestore,
  onExportWord,
}: AdminImportReceiptDetailModalProps) {
  if (!isOpen || receiptId === null) return null;

  return (
    <AdminImportReceiptDetailModalContent
      key={receiptId}
      receiptId={receiptId}
      viewMode={viewMode}
      reloadSignal={reloadSignal}
      actionLoadingId={actionLoadingId}
      exportingReceiptId={exportingReceiptId}
      onClose={onClose}
      onRequestArchive={onRequestArchive}
      onRequestRestore={onRequestRestore}
      onExportWord={onExportWord}
    />
  );
}

function AdminImportReceiptDetailModalContent({
  receiptId,
  viewMode,
  reloadSignal,
  actionLoadingId,
  exportingReceiptId,
  onClose,
  onRequestArchive,
  onRequestRestore,
  onExportWord,
}: Omit<AdminImportReceiptDetailModalProps, "isOpen"> & {
  receiptId: number;
}) {
  const [detail, setDetail] = useState<PhieuNhapResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [manualRetryTick, setManualRetryTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchDetail() {
      const res = await getAdminImportReceiptDetailApi(receiptId);
      if (cancelled) return;
      if (res.ok) {
        setDetail(res.data);
        setError(null);
      } else {
        setError(res.error);
        setDetail(null);
      }
      setIsLoading(false);
    }

    void fetchDetail();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [receiptId, reloadSignal, manualRetryTick, onClose]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setManualRetryTick((t) => t + 1);
  };

  const items: CTPhieuNhapResponse[] = detail?.items ?? [];
  const totalQuantity =
    detail?.tongSoLuong ??
    items.reduce((acc, item) => acc + Number(item.soLuong ?? 0), 0);
  const isArchivedRecord = detail
    ? isImportReceiptArchived(detail.save) || viewMode === "archived"
    : viewMode === "archived";
  const isBusy = detail ? actionLoadingId === detail.id : false;
  const isExporting = detail ? exportingReceiptId === detail.id : false;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-import-detail-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-ink/45 p-0 backdrop-blur-xs sm:p-4 animate-in fade-in duration-150"
    >
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[95vh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-2xl sm:max-h-[90vh] sm:max-w-4xl sm:rounded-2xl animate-in slide-in-from-bottom-4 duration-150">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-surface px-5 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="admin-import-detail-title"
                className="text-base font-bold text-ink sm:text-lg"
              >
                Chi tiết phiếu nhập
              </h2>
              <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                {formatImportReceiptCode(receiptId)} • #{receiptId}
              </span>
              {detail && (
                <Badge
                  variant={isArchivedRecord ? "warning" : "success"}
                  size="sm"
                >
                  {isArchivedRecord && <Icon icon={Archive} size={12} />}
                  <span>
                    {isArchivedRecord ? "Đã lưu trữ" : "Đang hoạt động"}
                  </span>
                </Badge>
              )}
            </div>
            <p className="text-xs text-ink-2">
              Thông tin chứng từ nhập kho, nhà cung cấp, nhân viên lập và danh sách sản phẩm kèm IMEI
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết phiếu nhập"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink cursor-pointer"
          >
            <Icon icon={X} size={17} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-canvas/55 p-4 sm:p-6">
          {isLoading ? (
            <div className="space-y-4" aria-busy="true">
              <Skeleton className="h-28 w-full rounded-xl" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-28 w-full rounded-xl" />
                <Skeleton className="h-28 w-full rounded-xl" />
              </div>
              <Skeleton className="h-52 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : error ? (
            <div className="space-y-4 rounded-xl border border-line bg-surface p-6">
              <Alert variant="danger" title="Không thể tải chi tiết phiếu nhập">
                {error}
              </Alert>
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleRetry}
                >
                  Thử lại
                </Button>
              </div>
            </div>
          ) : detail ? (
            <>
              {/* Section 1: Receipt Metadata */}
              <section className="space-y-3.5 rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <div className="flex items-center gap-2">
                    <Icon icon={FileText} size={17} className="text-ink-2" />
                    <h3 className="text-sm font-semibold text-ink">
                      1. Thông tin chứng từ phiếu nhập
                    </h3>
                  </div>
                  <Badge
                    variant={isArchivedRecord ? "warning" : "success"}
                    size="sm"
                  >
                    {isArchivedRecord ? "Đã lưu trữ" : "Đang hoạt động"}
                  </Badge>
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-xs text-ink-3">Mã phiếu nhập</p>
                    <p className="mt-0.5 font-mono font-semibold text-ink">
                      {formatImportReceiptCode(detail.id)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-3">Ngày lập phiếu</p>
                    <p className="mt-0.5 flex items-center gap-1.5 font-medium text-ink">
                      <Icon
                        icon={Calendar}
                        size={14}
                        className="shrink-0 text-ink-2"
                      />
                      <span>{formatOrderDateTime(detail.thoiGian)}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-3">Tổng số lượng nhập</p>
                    <p className="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                      {totalQuantity} sản phẩm
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-3">Tổng giá trị nhập</p>
                    <p className="mt-0.5 font-mono font-bold text-ink tabular-nums">
                      {formatVND(Number(detail.tongTien ?? 0))}
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 2: Supplier & Staff Info */}
              <section className="space-y-3.5 rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex items-center gap-2 border-b border-line pb-3">
                  <Icon icon={Building2} size={17} className="text-ink-2" />
                  <h3 className="text-sm font-semibold text-ink">
                    2. Nhà cung cấp &amp; Nhân viên lập phiếu
                  </h3>
                </div>

                <div className="grid gap-4 text-sm sm:grid-cols-2">
                  <div className="space-y-1.5 rounded-lg border border-line bg-canvas/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">
                      Nhà cung cấp
                    </p>
                    <p className="font-semibold text-ink">
                      {detail.tenNhaCungCap || "Chưa có tên nhà cung cấp"}
                      {detail.maNhaCungCap !== null && (
                        <span className="ml-1.5 font-mono text-xs font-normal text-ink-2">
                          (#{detail.maNhaCungCap})
                        </span>
                      )}
                    </p>
                    <p className="flex items-start gap-1.5 text-xs leading-5 text-ink-2">
                      <Icon
                        icon={MapPin}
                        size={13}
                        className="mt-0.5 shrink-0 text-ink-3"
                      />
                      <span>
                        {detail.diaChiNhaCungCap ||
                          "Chưa có thông tin địa chỉ nhà cung cấp"}
                      </span>
                    </p>
                  </div>

                  <div className="space-y-1.5 rounded-lg border border-line bg-canvas/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">
                      Nhân viên tạo phiếu
                    </p>
                    <p className="flex items-center gap-1.5 font-semibold text-ink">
                      <Icon icon={UserCheck} size={14} className="text-ink-2" />
                      <span>
                        {detail.tenNguoiTaoPhieu || "Nhân viên kho"}
                        {detail.nguoiTaoPhieuNhap !== null && (
                          <span className="ml-1.5 font-mono text-xs font-normal text-ink-2">
                            (Mã NV: {detail.nguoiTaoPhieuNhap})
                          </span>
                        )}
                      </span>
                    </p>
                    <p className="text-xs text-ink-2">
                      Trạng thái lưu trữ:{" "}
                      <span className="font-medium text-ink">
                        {isArchivedRecord
                          ? "Đã chuyển vào kho lưu trữ"
                          : "Phiếu nhập đang hoạt động"}
                      </span>
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 3: Line Items & IMEIs */}
              <section className="space-y-3.5 rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
                  <div className="flex items-center gap-2">
                    <Icon icon={Package} size={17} className="text-ink-2" />
                    <h3 className="text-sm font-semibold text-ink">
                      3. Danh sách sản phẩm nhập ({items.length} dòng hàng •{" "}
                      {totalQuantity} máy)
                    </h3>
                  </div>
                </div>

                {items.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-2">
                    Không có chi tiết dòng hàng trong phiếu nhập này.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                          <th className="py-2 pr-3">
                            Sản phẩm &amp; Phiên bản
                          </th>
                          <th className="px-3 py-2 text-center">SL</th>
                          <th className="px-3 py-2 text-right">Đơn giá nhập</th>
                          <th className="px-3 py-2 text-right">Thành tiền</th>
                          <th className="py-2 pl-3">Danh sách IMEI</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {items.map((item, idx) => {
                          const variantText = formatImportLineVariant(item);
                          return (
                            <tr
                              key={`${item.maPhienBanSP}-${idx}`}
                              className="align-top"
                            >
                              <td className="py-3 pr-3">
                                <div className="flex items-center gap-3">
                                  <ImportLineThumbnail
                                    src={item.hinhAnh}
                                    alt={item.tenSanPham || "Sản phẩm nhập"}
                                  />
                                  <div className="min-w-0 space-y-0.5">
                                    <p className="truncate text-sm font-semibold text-ink">
                                      {item.tenSanPham ||
                                        (item.maSanPham
                                          ? `Sản phẩm #${item.maSanPham}`
                                          : "Sản phẩm")}
                                    </p>
                                    <p className="text-xs text-ink-2">
                                      {variantText || "Phiên bản tiêu chuẩn"}
                                      {item.maPhienBanSP
                                        ? ` • PB #${item.maPhienBanSP}`
                                        : ""}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="px-3 py-3 text-center font-mono text-sm font-semibold text-ink tabular-nums">
                                {item.soLuong ?? 0}
                              </td>

                              <td className="px-3 py-3 text-right font-mono text-ink-2 tabular-nums whitespace-nowrap">
                                {formatVND(Number(item.donGia ?? 0))}
                              </td>

                              <td className="px-3 py-3 text-right font-mono text-sm font-bold text-ink tabular-nums whitespace-nowrap">
                                {formatVND(Number(item.thanhTien ?? 0))}
                              </td>

                              <td className="py-3 pl-3 min-w-[220px]">
                                <ImeiListSection imeis={item.imeis} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Section 4: Receipt Summary */}
              <section className="space-y-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
                <div className="flex items-center gap-2 border-b border-line pb-3">
                  <Icon icon={Receipt} size={17} className="text-ink-2" />
                  <h3 className="text-sm font-semibold text-ink">
                    4. Tổng kết phiếu nhập
                  </h3>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-ink-2">
                    <span>Số dòng sản phẩm</span>
                    <span className="font-mono font-medium text-ink tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-ink-2">
                    <span>Tổng số lượng nhập kho</span>
                    <span className="font-mono font-medium text-ink tabular-nums">
                      {totalQuantity}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-line pt-3 text-base font-bold text-ink">
                    <span>Tổng giá trị phiếu nhập</span>
                    <span className="font-mono text-lg tabular-nums">
                      {formatVND(Number(detail.tongTien ?? 0))}
                    </span>
                  </div>
                </div>
              </section>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-line bg-surface px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {detail && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={isExporting}
                onClick={() => onExportWord(detail)}
              >
                {!isExporting && <Icon icon={FileDown} size={15} />}
                <span>Xuất file Word</span>
              </Button>
            )}

            {detail && !isArchivedRecord && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isBusy}
                onClick={() => onRequestArchive(detail)}
              >
                <Icon icon={Archive} size={15} />
                <span>Lưu trữ</span>
              </Button>
            )}

            {detail && isArchivedRecord && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={isBusy}
                onClick={() => onRequestRestore(detail)}
              >
                {!isBusy && <Icon icon={ArchiveRestore} size={15} />}
                <span>Khôi phục phiếu nhập</span>
              </Button>
            )}
          </div>

          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
