"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  PackagePlus,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  getAdminProductsApi,
  getAdminSuppliersApi,
  importAdminProductApi,
} from "@/api/admin-products";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  formatVariantLabel,
  type AdminProductResponse,
  type AdminProductVariantResponse,
  type NhaCungCapResponse,
  type ProductImportItemPayload,
  type ProductImportResponse,
} from "@/types/admin-product";

export interface AdminProductImportModalProps {
  isOpen: boolean;
  initialProduct: AdminProductResponse | null;
  onClose: () => void;
  onSuccess: (receipt: ProductImportResponse) => void;
}

interface ImportRowForm {
  localKey: string;
  productId: string;
  variantId: string;
  quantity: string;
  unitPrice: string;
  startImei: string;
}

function createEmptyImportRow(
  initialProduct?: AdminProductResponse | null
): ImportRowForm {
  const firstVariant = initialProduct?.variants?.[0];
  return {
    localKey: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: initialProduct ? String(initialProduct.id) : "",
    variantId: firstVariant ? String(firstVariant.maPhienBanSP) : "",
    quantity: "1",
    unitPrice:
      firstVariant?.giaNhap != null ? String(firstVariant.giaNhap) : "0",
    startImei: "",
  };
}

export function AdminProductImportModal({
  isOpen,
  initialProduct,
  onClose,
  onSuccess,
}: AdminProductImportModalProps) {
  if (!isOpen) return null;

  return (
    <AdminProductImportModalContent
      key={initialProduct?.id ?? "general-import"}
      initialProduct={initialProduct}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function AdminProductImportModalContent({
  initialProduct,
  onClose,
  onSuccess,
}: Omit<AdminProductImportModalProps, "isOpen">) {
  const [isLoadingMeta, setIsLoadingMeta] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [suppliers, setSuppliers] = useState<NhaCungCapResponse[]>([]);
  const [products, setProducts] = useState<AdminProductResponse[]>(() =>
    initialProduct ? [initialProduct] : []
  );

  const [supplierId, setSupplierId] = useState("");
  const [rows, setRows] = useState<ImportRowForm[]>(() => [
    createEmptyImportRow(initialProduct),
  ]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receiptResult, setReceiptResult] =
    useState<ProductImportResponse | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  useEffect(() => {
    let cancelled = false;

    async function loadMeta() {
      setIsLoadingMeta(true);
      setMetaError(null);

      const [suppliersRes, productsRes] = await Promise.all([
        getAdminSuppliersApi(),
        getAdminProductsApi({ trash: "active", page: 0, size: 100 }),
      ]);

      if (cancelled) return;

      if (!suppliersRes.ok) {
        setMetaError(suppliersRes.error);
      } else {
        const usableSuppliers = suppliersRes.data.filter(
          (s) =>
            (s.trash === null ||
              s.trash === undefined ||
              s.trash.toLowerCase() === "active") &&
            (s.status === null || s.status === undefined || s.status === 1)
        );
        setSuppliers(usableSuppliers);
        if (usableSuppliers.length > 0) {
          setSupplierId(String(usableSuppliers[0].id));
        }
      }

      if (productsRes.ok) {
        const list = productsRes.data.content;
        const merged =
          initialProduct && !list.some((p) => p.id === initialProduct.id)
            ? [initialProduct, ...list]
            : list;
        setProducts(merged);
      }

      setIsLoadingMeta(false);
    }

    void loadMeta();
    return () => {
      cancelled = true;
    };
  }, [initialProduct]);

  const productMap = useMemo(() => {
    const map = new Map<number, AdminProductResponse>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const variantLookup = useMemo(() => {
    const map = new Map<
      number,
      { product: AdminProductResponse; variant: AdminProductVariantResponse }
    >();
    products.forEach((p) => {
      (p.variants ?? []).forEach((v) => {
        map.set(v.maPhienBanSP, { product: p, variant: v });
      });
    });
    return map;
  }, [products]);

  const updateRow = (localKey: string, patch: Partial<ImportRowForm>) => {
    setRows((prev) =>
      prev.map((row) =>
        row.localKey === localKey ? { ...row, ...patch } : row
      )
    );
    setFormError(null);
  };

  const handleProductChange = (row: ImportRowForm, nextProductId: string) => {
    const prod = nextProductId ? productMap.get(Number(nextProductId)) : null;
    const firstVar = prod?.variants?.[0];
    updateRow(row.localKey, {
      productId: nextProductId,
      variantId: firstVar ? String(firstVar.maPhienBanSP) : "",
      unitPrice: firstVar?.giaNhap != null ? String(firstVar.giaNhap) : "0",
    });
  };

  const handleVariantChange = (row: ImportRowForm, nextVariantId: string) => {
    const found = nextVariantId
      ? variantLookup.get(Number(nextVariantId))
      : null;
    updateRow(row.localKey, {
      variantId: nextVariantId,
      unitPrice:
        found?.variant.giaNhap != null
          ? String(found.variant.giaNhap)
          : row.unitPrice,
    });
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, createEmptyImportRow(initialProduct)]);
  };

  const handleRemoveRow = (localKey: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.localKey !== localKey));
  };

  const summary = useMemo(() => {
    let totalQuantity = 0;
    let totalAmount = 0;

    rows.forEach((r) => {
      const q = Number(r.quantity);
      const p = Number(r.unitPrice);
      if (Number.isFinite(q) && q > 0 && Number.isFinite(p) && p >= 0) {
        totalQuantity += Math.trunc(q);
        totalAmount += Math.trunc(q) * Math.trunc(p);
      }
    });

    return { totalQuantity, totalAmount };
  }, [rows]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const supId = Number(supplierId);
    if (!supplierId || !Number.isInteger(supId) || supId <= 0) {
      setFormError("Vui lòng chọn nhà cung cấp.");
      return;
    }

    if (rows.length === 0) {
      setFormError("Phiếu nhập phải có ít nhất 1 phiên bản sản phẩm.");
      return;
    }

    const seenVariants = new Set<number>();
    const imeiRanges: { start: number; end: number; rowIndex: number }[] = [];
    const itemsPayload: ProductImportItemPayload[] = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rowNum = i + 1;
      const variantId = Number(r.variantId);
      const quantity = Number(r.quantity);
      const unitPrice = Number(r.unitPrice);
      const startImei = Number(r.startImei);

      if (!r.variantId || !Number.isInteger(variantId) || variantId <= 0) {
        setFormError(`Dòng #${rowNum}: Vui lòng chọn phiên bản sản phẩm.`);
        return;
      }
      if (seenVariants.has(variantId)) {
        setFormError(
          `Dòng #${rowNum}: Phiên bản #${variantId} bị lặp trong cùng phiếu nhập.`
        );
        return;
      }
      seenVariants.add(variantId);

      if (!Number.isInteger(quantity) || quantity < 1) {
        setFormError(`Dòng #${rowNum}: Số lượng nhập phải là số nguyên >= 1.`);
        return;
      }
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        setFormError(`Dòng #${rowNum}: Đơn giá nhập không được âm.`);
        return;
      }
      if (
        !r.startImei.trim() ||
        !Number.isInteger(startImei) ||
        startImei <= 0
      ) {
        setFormError(
          `Dòng #${rowNum}: Vui lòng nhập IMEI bắt đầu là số nguyên dương.`
        );
        return;
      }

      const endImei = startImei + quantity - 1;
      const overlap = imeiRanges.find(
        (range) => startImei <= range.end && endImei >= range.start
      );
      if (overlap) {
        setFormError(
          `Dòng #${rowNum}: Dải IMEI bị trùng với dòng #${overlap.rowIndex}.`
        );
        return;
      }
      imeiRanges.push({ start: startImei, end: endImei, rowIndex: rowNum });

      itemsPayload.push({
        variantId,
        quantity,
        unitPrice: Math.trunc(unitPrice),
        startImei,
      });
    }

    setFormError(null);
    setIsSubmitting(true);
    const res = await importAdminProductApi({
      supplierId: supId,
      items: itemsPayload,
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setReceiptResult(res.data);
    onSuccess(res.data);
  };

  const handleResetForNewReceipt = () => {
    setReceiptResult(null);
    setRows([createEmptyImportRow(initialProduct)]);
    setFormError(null);
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-product-import-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-ink/45 p-3 backdrop-blur-xs sm:p-5"
    >
      <div
        className="absolute inset-0"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
              <Icon
                icon={receiptResult ? CheckCircle2 : PackagePlus}
                size={20}
              />
            </div>
            <div>
              <h2
                id="admin-product-import-title"
                className="text-base font-bold text-ink sm:text-lg"
              >
                {receiptResult
                  ? `Phiếu nhập #${receiptResult.phieuNhapId} đã được tạo`
                  : "Lập phiếu nhập hàng"}
              </h2>
              <p className="text-xs text-ink-2">
                {receiptResult
                  ? "Số lượng tồn kho và danh sách IMEI đã được cập nhật vào hệ thống."
                  : initialProduct
                    ? `Đang chọn sẵn sản phẩm: ${initialProduct.name}`
                    : "Chọn nhà cung cấp, phiên bản sản phẩm, đơn giá và IMEI bắt đầu để nhập kho."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng hộp thoại nhập hàng"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        {/* Receipt Result View */}
        {receiptResult ? (
          <>
            <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
              <Alert variant="success" title="Nhập hàng thành công">
                Phiếu nhập{" "}
                <span className="font-mono font-bold">
                  #{receiptResult.phieuNhapId}
                </span>{" "}
                từ nhà cung cấp{" "}
                <strong>{receiptResult.supplierName}</strong> đã được ghi nhận.
              </Alert>

              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-line bg-canvas p-3.5">
                  <p className="text-[11px] text-ink-3">Mã phiếu nhập</p>
                  <p className="mt-1 font-mono text-base font-bold text-ink">
                    #{receiptResult.phieuNhapId}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-canvas p-3.5 sm:col-span-2">
                  <p className="text-[11px] text-ink-3">Nhà cung cấp</p>
                  <p className="mt-1 truncate text-sm font-bold text-ink">
                    {receiptResult.supplierName} (#{receiptResult.supplierId})
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-success-soft/50 p-3.5">
                  <p className="text-[11px] text-success">
                    Tổng tiền ({receiptResult.totalQuantity} máy)
                  </p>
                  <p className="mt-1 text-base font-bold text-success tabular-nums">
                    {formatVND(Number(receiptResult.totalAmount ?? 0))}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead className="border-b border-line bg-surface-subtle text-[11px] font-semibold uppercase tracking-wide text-ink-2">
                    <tr>
                      <th className="px-3.5 py-2.5">Sản phẩm</th>
                      <th className="px-3.5 py-2.5">Mã PB</th>
                      <th className="px-3.5 py-2.5 text-center">SL nhập</th>
                      <th className="px-3.5 py-2.5 text-right">Đơn giá</th>
                      <th className="px-3.5 py-2.5 text-center">Số IMEI</th>
                      <th className="px-3.5 py-2.5 text-center">Tồn sau nhập</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {receiptResult.items.map((item) => (
                      <tr key={item.variantId} className="bg-surface">
                        <td className="px-3.5 py-2.5 font-semibold text-ink">
                          {item.productName} (#{item.productId})
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-ink-2">
                          #{item.variantId}
                        </td>
                        <td className="px-3.5 py-2.5 text-center font-semibold text-ink">
                          {item.quantity}
                        </td>
                        <td className="px-3.5 py-2.5 text-right tabular-nums text-ink">
                          {formatVND(item.unitPrice)}
                        </td>
                        <td className="px-3.5 py-2.5 text-center">
                          <Badge variant="info" size="sm">
                            {item.imeiCount} IMEI
                          </Badge>
                        </td>
                        <td className="px-3.5 py-2.5 text-center">
                          <Badge variant="success" size="sm">
                            {item.stockAfter} máy
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface px-5 py-4 sm:px-6">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={handleResetForNewReceipt}
              >
                <Icon icon={RotateCcw} size={15} />
                <span>Lập phiếu nhập khác</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={onClose}
              >
                Hoàn tất
              </Button>
            </div>
          </>
        ) : (
          /* Import Form View */
          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
              {isLoadingMeta ? (
                <div className="space-y-3">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-32 w-full" />
                </div>
              ) : (
                <>
                  {metaError && (
                    <Alert
                      variant="warn"
                      title="Không thể tải danh sách nhà cung cấp"
                    >
                      <p className="text-xs">
                        {metaError}. Kiểm tra endpoint{" "}
                        <code className="font-mono">GET /api/admin/suppliers</code>{" "}
                        trước khi lập phiếu nhập.
                      </p>
                    </Alert>
                  )}

                  {formError && (
                    <Alert variant="danger" title="Không thể lập phiếu nhập">
                      {formError}
                    </Alert>
                  )}

                  {/* Supplier Select */}
                  <div>
                    <label
                      htmlFor="import-supplier"
                      className="mb-1.5 block text-xs font-semibold text-ink-2"
                    >
                      Nhà cung cấp <span className="text-danger">*</span>
                    </label>
                    {suppliers.length > 0 ? (
                      <select
                        id="import-supplier"
                        value={supplierId}
                        onChange={(e) => {
                          setSupplierId(e.target.value);
                          setFormError(null);
                        }}
                        className={`${inputClass} cursor-pointer`}
                      >
                        <option value="">-- Chọn nhà cung cấp --</option>
                        {suppliers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.tenNhaCungCap}
                            {s.soDienThoai ? ` (${s.soDienThoai})` : ""}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="import-supplier"
                        type="number"
                        min={1}
                        value={supplierId}
                        onChange={(e) => setSupplierId(e.target.value)}
                        placeholder="Nhập ID nhà cung cấp (supplierId)"
                        className={inputClass}
                      />
                    )}
                  </div>

                  {/* Items List */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-ink">
                          Chi tiết sản phẩm nhập ({rows.length} dòng)
                        </h3>
                        <p className="text-xs text-ink-2">
                          Hệ thống tự sinh dải IMEI liên tiếp từ{" "}
                          <code className="font-mono">startImei</code> theo số
                          lượng nhập.
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={handleAddRow}
                      >
                        <Icon icon={Plus} size={15} />
                        <span>Thêm dòng nhập</span>
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {rows.map((row, idx) => {
                        const selectedProduct = row.productId
                          ? productMap.get(Number(row.productId))
                          : undefined;
                        const variants = selectedProduct?.variants ?? [];
                        const qty = Number(row.quantity);
                        const startImeiNum = Number(row.startImei);
                        const hasValidImeiPreview =
                          row.startImei.trim().length > 0 &&
                          Number.isInteger(startImeiNum) &&
                          startImeiNum > 0 &&
                          Number.isInteger(qty) &&
                          qty >= 1;
                        const endImeiNum = hasValidImeiPreview
                          ? startImeiNum + qty - 1
                          : null;
                        const lineTotal =
                          Number.isFinite(qty) &&
                          qty > 0 &&
                          Number.isFinite(Number(row.unitPrice)) &&
                          Number(row.unitPrice) >= 0
                            ? Math.trunc(qty) * Math.trunc(Number(row.unitPrice))
                            : 0;

                        return (
                          <div
                            key={row.localKey}
                            className="space-y-3 rounded-xl border border-line bg-canvas/60 p-4"
                          >
                            <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
                              <span className="text-xs font-bold text-ink">
                                Dòng nhập #{idx + 1}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-ink tabular-nums">
                                  Thành tiền: {formatVND(lineTotal)}
                                </span>
                                {rows.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveRow(row.localKey)}
                                    aria-label={`Xóa dòng nhập ${idx + 1}`}
                                    className="inline-flex h-7 items-center gap-1 rounded-md border border-danger/25 bg-danger-soft/50 px-2 text-[11px] font-semibold text-danger hover:bg-danger-soft cursor-pointer"
                                  >
                                    <Icon icon={Trash2} size={12} />
                                    <span>Xóa</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              {/* Select Product */}
                              <div>
                                <label
                                  htmlFor={`imp-prod-${row.localKey}`}
                                  className="mb-1 block text-[11px] font-semibold text-ink-2"
                                >
                                  Sản phẩm
                                </label>
                                <select
                                  id={`imp-prod-${row.localKey}`}
                                  value={row.productId}
                                  onChange={(e) =>
                                    handleProductChange(row, e.target.value)
                                  }
                                  className={`${inputClass} cursor-pointer`}
                                >
                                  <option value="">-- Chọn sản phẩm --</option>
                                  {products.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      #{p.id} - {p.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Select Variant */}
                              <div>
                                <label
                                  htmlFor={`imp-var-${row.localKey}`}
                                  className="mb-1 block text-[11px] font-semibold text-ink-2"
                                >
                                  Phiên bản <span className="text-danger">*</span>
                                </label>
                                {variants.length > 0 ? (
                                  <select
                                    id={`imp-var-${row.localKey}`}
                                    value={row.variantId}
                                    onChange={(e) =>
                                      handleVariantChange(row, e.target.value)
                                    }
                                    className={`${inputClass} cursor-pointer`}
                                  >
                                    <option value="">
                                      -- Chọn phiên bản --
                                    </option>
                                    {variants.map((v) => (
                                      <option
                                        key={v.maPhienBanSP}
                                        value={v.maPhienBanSP}
                                      >
                                        #{v.maPhienBanSP} •{" "}
                                        {formatVariantLabel(v)} (Tồn:{" "}
                                        {v.stockQuantity ?? 0})
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    id={`imp-var-${row.localKey}`}
                                    type="number"
                                    min={1}
                                    value={row.variantId}
                                    onChange={(e) =>
                                      handleVariantChange(row, e.target.value)
                                    }
                                    placeholder={
                                      selectedProduct
                                        ? "Sản phẩm chưa có phiên bản"
                                        : "Chọn sản phẩm hoặc nhập variantId"
                                    }
                                    className={inputClass}
                                  />
                                )}
                              </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">
                              <div>
                                <label
                                  htmlFor={`imp-qty-${row.localKey}`}
                                  className="mb-1 block text-[11px] font-semibold text-ink-2"
                                >
                                  Số lượng nhập{" "}
                                  <span className="text-danger">*</span>
                                </label>
                                <input
                                  id={`imp-qty-${row.localKey}`}
                                  type="number"
                                  min={1}
                                  value={row.quantity}
                                  onChange={(e) =>
                                    updateRow(row.localKey, {
                                      quantity: e.target.value,
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`imp-price-${row.localKey}`}
                                  className="mb-1 block text-[11px] font-semibold text-ink-2"
                                >
                                  Đơn giá nhập (₫){" "}
                                  <span className="text-danger">*</span>
                                </label>
                                <input
                                  id={`imp-price-${row.localKey}`}
                                  type="number"
                                  min={0}
                                  step={1000}
                                  readOnly
                                  value={row.unitPrice}
                                  onChange={(e) =>
                                    updateRow(row.localKey, {
                                      unitPrice: e.target.value,
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`imp-imei-${row.localKey}`}
                                  className="mb-1 block text-[11px] font-semibold text-ink-2"
                                >
                                  IMEI bắt đầu (`startImei`){" "}
                                  <span className="text-danger">*</span>
                                </label>
                                <input
                                  id={`imp-imei-${row.localKey}`}
                                  type="number"
                                  min={1}
                                  value={row.startImei}
                                  onChange={(e) =>
                                    updateRow(row.localKey, {
                                      startImei: e.target.value,
                                    })
                                  }
                                  placeholder="VD: 356938035643801"
                                  className={`${inputClass} font-mono`}
                                />
                              </div>
                            </div>

                            {hasValidImeiPreview && endImeiNum !== null && (
                              <div className="rounded-lg border border-info/25 bg-info-soft/45 px-3 py-2 text-xs text-ink">
                                <span className="font-semibold text-info">
                                  Xem trước dải IMEI ({qty} máy):{" "}
                                </span>
                                <span className="font-mono">
                                  {startImeiNum}
                                  {qty > 1 ? ` → ${endImeiNum}` : ""}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer with live totals */}
            <div className="flex flex-col gap-3 border-t border-line bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <span className="text-ink-2">Tổng số lượng: </span>
                  <span className="font-bold text-ink tabular-nums">
                    {summary.totalQuantity} máy
                  </span>
                </div>
                <div>
                  <span className="text-ink-2">Tổng giá trị phiếu nhập: </span>
                  <span
                    className={cn(
                      "text-sm font-bold tabular-nums",
                      summary.totalAmount > 0 ? "text-ink" : "text-ink-3"
                    )}
                  >
                    {formatVND(summary.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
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
                  disabled={isLoadingMeta}
                  className="w-full sm:w-auto sm:min-w-[165px]"
                >
                  <Icon icon={PackagePlus} size={16} />
                  <span>Xác nhận nhập hàng</span>
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
