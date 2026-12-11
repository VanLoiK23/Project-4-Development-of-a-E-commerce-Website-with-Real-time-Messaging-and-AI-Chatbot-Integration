import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  Cpu,
  PackagePlus,
  Plus,
  RotateCcw,
  Smartphone,
  Trash2,
  X,
} from "lucide-react-native";
import { AuthAlert } from "@/components/auth";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  AdminProductPickerModal,
  type ProductPickerOptionItem,
} from "@/components/admin/products/AdminProductPickerModal";
import {
  getAdminProductsApi,
  getAdminSuppliersApi,
  importAdminProductApi,
} from "@/api/admin-products";
import { formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  formatVariantLabel,
  safeNumber,
  type AdminProductResponse,
  type AdminProductVariantResponse,
  type NhaCungCapResponse,
  type ProductImportItemPayload,
  type ProductImportResponse,
} from "@/types/admin-product";

export interface AdminProductImportModalProps {
  visible: boolean;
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

type ImportPickerState =
  | { type: "supplier" }
  | { type: "product"; localKey: string }
  | { type: "variant"; localKey: string }
  | null;

function createEmptyImportRow(
  initialProduct?: AdminProductResponse | null,
  usedVariantIds?: Set<number>
): ImportRowForm {
  const variants = initialProduct?.variants ?? [];
  const preferredVariant =
    (usedVariantIds
      ? variants.find((v) => !usedVariantIds.has(v.maPhienBanSP))
      : undefined) ?? variants[0];

  return {
    localKey: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: initialProduct ? String(initialProduct.id) : "",
    variantId: preferredVariant ? String(preferredVariant.maPhienBanSP) : "",
    quantity: "1",
    unitPrice:
      preferredVariant?.giaNhap != null
        ? String(Math.trunc(Number(preferredVariant.giaNhap)))
        : "0",
    startImei: "",
  };
}

export function AdminProductImportModal({
  visible,
  initialProduct,
  onClose,
  onSuccess,
}: AdminProductImportModalProps) {
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [suppliers, setSuppliers] = useState<NhaCungCapResponse[]>([]);
  const [products, setProducts] = useState<AdminProductResponse[]>([]);

  const [supplierId, setSupplierId] = useState("");
  const [rows, setRows] = useState<ImportRowForm[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receiptResult, setReceiptResult] =
    useState<ProductImportResponse | null>(null);
  const [pickerState, setPickerState] = useState<ImportPickerState>(null);

  useEffect(() => {
    if (!visible) {
      setPickerState(null);
      return;
    }

    setProducts(initialProduct ? [initialProduct] : []);
    setRows([createEmptyImportRow(initialProduct)]);
    setFormError(null);
    setReceiptResult(null);
    setPickerState(null);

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
        setSuppliers([]);
        setSupplierId("");
      } else {
        const usableSuppliers = suppliersRes.data.filter(
          (s) =>
            (s.trash === null ||
              s.trash === undefined ||
              s.trash.toLowerCase() === "active") &&
            (s.status === null || s.status === undefined || s.status === 1)
        );
        setSuppliers(usableSuppliers);
        setSupplierId(
          usableSuppliers.length > 0 ? String(usableSuppliers[0].id) : ""
        );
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
  }, [visible, initialProduct]);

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

  const selectedSupplier = useMemo(
    () => suppliers.find((s) => String(s.id) === supplierId) ?? null,
    [suppliers, supplierId]
  );

  const updateRow = (localKey: string, patch: Partial<ImportRowForm>) => {
    setRows((prev) =>
      prev.map((row) =>
        row.localKey === localKey ? { ...row, ...patch } : row
      )
    );
    setFormError(null);
  };

  const handleProductChange = (localKey: string, nextProductId: string) => {
    const prod = nextProductId ? productMap.get(Number(nextProductId)) : null;
    const firstVar = prod?.variants?.[0];
    updateRow(localKey, {
      productId: nextProductId,
      variantId: firstVar ? String(firstVar.maPhienBanSP) : "",
      unitPrice:
        firstVar?.giaNhap != null
          ? String(Math.trunc(Number(firstVar.giaNhap)))
          : "0",
    });
  };

  const handleVariantChange = (localKey: string, nextVariantId: string) => {
    const found = nextVariantId
      ? variantLookup.get(Number(nextVariantId))
      : null;
    setRows((prev) =>
      prev.map((row) => {
        if (row.localKey !== localKey) return row;
        return {
          ...row,
          variantId: nextVariantId,
          unitPrice:
            found?.variant.giaNhap != null
              ? String(Math.trunc(Number(found.variant.giaNhap)))
              : row.unitPrice,
        };
      })
    );
    setFormError(null);
  };

  const handleAddRow = () => {
    const usedIds = new Set(
      rows
        .map((r) => Number(r.variantId))
        .filter((id) => Number.isInteger(id) && id > 0)
    );
    setRows((prev) => [...prev, createEmptyImportRow(initialProduct, usedIds)]);
    setFormError(null);
  };

  const handleRemoveRow = (localKey: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.localKey !== localKey));
    setFormError(null);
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

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const supId = Number(supplierId.trim());
    if (!supplierId.trim() || !Number.isInteger(supId) || supId <= 0) {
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
      const variantId = Number(r.variantId.trim());
      const quantity = Number(r.quantity.trim());
      const unitPrice = Number(r.unitPrice.trim());
      const startImei = Number(r.startImei.trim());

      if (!r.variantId.trim() || !Number.isInteger(variantId) || variantId <= 0) {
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

      if (!r.quantity.trim() || !Number.isInteger(quantity) || quantity < 1) {
        setFormError(`Dòng #${rowNum}: Số lượng nhập phải là số nguyên >= 1.`);
        return;
      }
      if (
        !r.unitPrice.trim() ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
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

  const supplierOptions: ProductPickerOptionItem[] = useMemo(
    () =>
      suppliers.map((s) => ({
        value: String(s.id),
        label: s.tenNhaCungCap,
        description: s.soDienThoai
          ? `SĐT: ${s.soDienThoai}${s.diaChi ? ` • ${s.diaChi}` : ""}`
          : s.diaChi || `Mã NCC #${s.id}`,
      })),
    [suppliers]
  );

  const productOptions: ProductPickerOptionItem[] = useMemo(
    () =>
      products.map((p) => ({
        value: String(p.id),
        label: `#${p.id} - ${p.name}`,
        description: `${p.brand?.trim() || "Chưa phân loại"} • ${
          p.variants?.length ?? 0
        } phiên bản • Tồn: ${safeNumber(p.stockQuantity, 0)}`,
      })),
    [products]
  );

  const activePickerRow = useMemo(() => {
    if (!pickerState || pickerState.type === "supplier") return null;
    return rows.find((r) => r.localKey === pickerState.localKey) ?? null;
  }, [pickerState, rows]);

  const variantOptions: ProductPickerOptionItem[] = useMemo(() => {
    if (!activePickerRow?.productId) return [];
    const prod = productMap.get(Number(activePickerRow.productId));
    if (!prod || !Array.isArray(prod.variants)) return [];
    return prod.variants.map((v) => ({
      value: String(v.maPhienBanSP),
      label: `#${v.maPhienBanSP} • ${formatVariantLabel(v)}`,
      description: `Tồn hiện tại: ${safeNumber(v.stockQuantity, 0)} • Giá nhập: ${
        v.giaNhap != null ? formatVND(safeNumber(v.giaNhap)) : "Chưa có"
      }`,
    }));
  }, [activePickerRow, productMap]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-surface">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          {/* Header */}
          <View className="flex-row items-start justify-between gap-3 border-b border-line bg-surface px-4 py-3.5">
            <View className="flex-row items-center gap-3 flex-1 min-w-0">
              <View className="w-10 h-10 rounded-xl bg-info-soft items-center justify-center shrink-0">
                {receiptResult ? (
                  <CheckCircle2 size={20} color="#0369A1" strokeWidth={2} />
                ) : (
                  <PackagePlus size={20} color="#0369A1" strokeWidth={2} />
                )}
              </View>
              <View className="flex-1 min-w-0 gap-0.5">
                <Text className="text-base font-bold text-ink" numberOfLines={1}>
                  {receiptResult
                    ? `Phiếu nhập #${receiptResult.phieuNhapId}`
                    : "Lập phiếu nhập hàng"}
                </Text>
                <Text className="text-xs text-ink-2" numberOfLines={2}>
                  {receiptResult
                    ? "Số lượng tồn kho và danh sách IMEI đã được cập nhật."
                    : initialProduct
                      ? `Đang chọn sẵn: ${initialProduct.name}`
                      : "Chọn nhà cung cấp, phiên bản, đơn giá và IMEI bắt đầu."}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="Đóng lập phiếu nhập hàng"
              className={cn(
                "w-9 h-9 rounded-full border border-line bg-surface-subtle items-center justify-center shrink-0",
                isSubmitting ? "opacity-50" : "active:opacity-75"
              )}
            >
              <X size={18} color="#1E1E24" strokeWidth={2} />
            </Pressable>
          </View>

          {receiptResult ? (
            <>
              {/* Receipt Result Body */}
              <ScrollView
                className="flex-1 bg-canvas"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 28 }}
              >
                <AuthAlert variant="success" title="Nhập hàng thành công">
                  {`Phiếu nhập #${receiptResult.phieuNhapId} từ nhà cung cấp ${receiptResult.supplierName} đã được ghi nhận.`}
                </AuthAlert>

                <View className="rounded-2xl border border-line bg-surface p-4 gap-3">
                  <View className="flex-row gap-3">
                    <View className="flex-1 rounded-xl border border-line bg-canvas p-3 gap-0.5">
                      <Text className="text-[11px] text-ink-3">
                        Mã phiếu nhập
                      </Text>
                      <Text className="font-mono text-base font-bold text-ink">
                        {`#${receiptResult.phieuNhapId}`}
                      </Text>
                    </View>
                    <View className="flex-1 rounded-xl border border-success/30 bg-success-soft/50 p-3 gap-0.5">
                      <Text className="text-[11px] font-medium text-success">
                        {`Tổng tiền (${safeNumber(receiptResult.totalQuantity, 0)} máy)`}
                      </Text>
                      <Text className="font-mono text-sm font-bold text-success">
                        {formatVND(safeNumber(receiptResult.totalAmount, 0))}
                      </Text>
                    </View>
                  </View>

                  <View className="rounded-xl border border-line bg-canvas p-3 gap-0.5">
                    <Text className="text-[11px] text-ink-3">Nhà cung cấp</Text>
                    <Text className="text-sm font-bold text-ink">
                      {`${receiptResult.supplierName || "—"} (#${receiptResult.supplierId})`}
                    </Text>
                  </View>
                </View>

                <View className="rounded-2xl border border-line bg-surface p-4 gap-3">
                  <Text className="text-sm font-bold text-ink">
                    {`Chi tiết đã nhập (${receiptResult.items?.length ?? 0} dòng)`}
                  </Text>

                  <View className="gap-2.5">
                    {(receiptResult.items ?? []).map((item) => (
                      <View
                        key={item.variantId}
                        className="rounded-xl border border-line bg-canvas p-3.5 gap-2"
                      >
                        <View className="flex-row items-start justify-between gap-2">
                          <Text className="flex-1 text-sm font-bold text-ink">
                            {`${item.productName} (#${item.productId})`}
                          </Text>
                          <Text className="font-mono text-xs font-semibold text-ink-2">
                            {`PB #${item.variantId}`}
                          </Text>
                        </View>

                        <View className="flex-row flex-wrap items-center justify-between gap-2 pt-1 border-t border-line/70">
                          <Text className="text-xs text-ink-2">
                            {`SL: `}
                            <Text className="font-bold text-ink">
                              {safeNumber(item.quantity, 0)}
                            </Text>
                            {` • Đơn giá: `}
                            <Text className="font-mono font-bold text-ink">
                              {formatVND(safeNumber(item.unitPrice, 0))}
                            </Text>
                          </Text>

                          <View className="flex-row items-center gap-1.5">
                            <Badge variant="info" size="sm">
                              {`${safeNumber(item.imeiCount, 0)} IMEI`}
                            </Badge>
                            <Badge variant="success" size="sm">
                              {`Tồn: ${safeNumber(item.stockAfter, 0)} máy`}
                            </Badge>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              </ScrollView>

              {/* Result Footer */}
              <View className="flex-row items-center gap-2.5 border-t border-line bg-surface px-4 py-3.5">
                <Pressable
                  onPress={handleResetForNewReceipt}
                  accessibilityRole="button"
                  className="min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3 py-2.5 active:opacity-80"
                >
                  <RotateCcw size={15} color="#1E1E24" strokeWidth={2} />
                  <Text className="text-xs font-semibold text-ink">
                    Lập phiếu khác
                  </Text>
                </Pressable>

                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  className="min-h-[44px] flex-1 items-center justify-center rounded-xl bg-brand px-4 py-2.5 active:bg-brand-hover"
                >
                  <Text className="text-sm font-semibold text-ink-inverse">
                    Hoàn tất
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              {/* Import Form Body */}
              <ScrollView
                className="flex-1 bg-canvas"
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 28 }}
              >
                {isLoadingMeta ? (
                  <View className="gap-3">
                    <Skeleton className="h-14 w-full rounded-xl" />
                    <Skeleton className="h-44 w-full rounded-2xl" />
                    <Skeleton className="h-32 w-full rounded-2xl" />
                  </View>
                ) : (
                  <>
                    {metaError ? (
                      <AuthAlert
                        variant="warn"
                        title="Không thể tải danh sách nhà cung cấp"
                      >
                        {metaError}
                      </AuthAlert>
                    ) : null}

                    {formError ? (
                      <AuthAlert
                        variant="danger"
                        title="Không thể lập phiếu nhập"
                      >
                        {formError}
                      </AuthAlert>
                    ) : null}

                    {/* Supplier Section */}
                    <View className="rounded-2xl border border-line bg-surface p-4 gap-2">
                      <Text className="text-xs font-bold text-ink-2">
                        Nhà cung cấp{" "}
                        <Text className="text-danger">*</Text>
                      </Text>

                      {suppliers.length > 0 ? (
                        <Pressable
                          onPress={() => setPickerState({ type: "supplier" })}
                          accessibilityRole="button"
                          accessibilityLabel="Chọn nhà cung cấp"
                          className="min-h-[44px] flex-row items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-3.5 py-2.5 active:opacity-80"
                        >
                          <View className="flex-row items-center gap-2 flex-1 min-w-0">
                            <Building2
                              size={16}
                              color="#5A5D68"
                              strokeWidth={2}
                            />
                            <Text
                              className={cn(
                                "text-sm flex-1",
                                selectedSupplier
                                  ? "font-semibold text-ink"
                                  : "text-ink-3"
                              )}
                              numberOfLines={1}
                            >
                              {selectedSupplier
                                ? `${selectedSupplier.tenNhaCungCap}${
                                    selectedSupplier.soDienThoai
                                      ? ` (${selectedSupplier.soDienThoai})`
                                      : ""
                                  }`
                                : "-- Chọn nhà cung cấp --"}
                            </Text>
                          </View>
                          <ChevronDown
                            size={16}
                            color="#5A5D68"
                            strokeWidth={2}
                          />
                        </Pressable>
                      ) : (
                        <TextInput
                          value={supplierId}
                          onChangeText={(text) => {
                            setSupplierId(text.replace(/[^0-9]/g, ""));
                            setFormError(null);
                          }}
                          keyboardType="number-pad"
                          placeholder="Nhập ID nhà cung cấp (supplierId)"
                          placeholderTextColor="#8E9099"
                          className="h-11 rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink"
                        />
                      )}
                    </View>

                    {/* Rows Header */}
                    <View className="flex-row items-center justify-between gap-2 px-0.5">
                      <View className="flex-1 min-w-0">
                        <Text className="text-sm font-bold text-ink">
                          {`Chi tiết sản phẩm nhập (${rows.length} dòng)`}
                        </Text>
                        <Text className="text-[11px] text-ink-2 mt-0.5">
                          Hệ thống tự sinh dải IMEI liên tiếp từ startImei theo số lượng.
                        </Text>
                      </View>

                      <Pressable
                        onPress={handleAddRow}
                        accessibilityRole="button"
                        className="min-h-[36px] flex-row items-center gap-1 rounded-xl border border-line bg-surface px-3 py-1.5 active:opacity-80 shrink-0"
                      >
                        <Plus size={14} color="#1E1E24" strokeWidth={2.2} />
                        <Text className="text-xs font-semibold text-ink">
                          Thêm dòng
                        </Text>
                      </Pressable>
                    </View>

                    {/* Import Rows */}
                    <View className="gap-3">
                      {rows.map((row, idx) => {
                        const selectedProduct = row.productId
                          ? productMap.get(Number(row.productId))
                          : undefined;
                        const variants = selectedProduct?.variants ?? [];
                        const selectedVariant = row.variantId
                          ? variants.find(
                              (v) => String(v.maPhienBanSP) === row.variantId
                            )
                          : undefined;

                        const qty = Number(row.quantity);
                        const unitPriceNum = Number(row.unitPrice);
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
                          row.quantity.trim() !== "" &&
                          row.unitPrice.trim() !== "" &&
                          Number.isFinite(qty) &&
                          qty > 0 &&
                          Number.isFinite(unitPriceNum) &&
                          unitPriceNum >= 0
                            ? Math.trunc(qty) * Math.trunc(unitPriceNum)
                            : 0;

                        return (
                          <View
                            key={row.localKey}
                            className="rounded-2xl border border-line bg-surface p-4 gap-3"
                          >
                            {/* Row Header */}
                            <View className="flex-row items-center justify-between gap-2 border-b border-line pb-2.5">
                              <Text className="text-xs font-bold text-ink">
                                {`Dòng nhập #${idx + 1}`}
                              </Text>
                              <View className="flex-row items-center gap-2">
                                <Text className="font-mono text-xs font-bold text-ink">
                                  {`Thành tiền: ${formatVND(lineTotal)}`}
                                </Text>
                                {rows.length > 1 ? (
                                  <Pressable
                                    onPress={() => handleRemoveRow(row.localKey)}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Xóa dòng nhập ${idx + 1}`}
                                    className="flex-row items-center gap-1 rounded-lg border border-danger/30 bg-danger-soft/60 px-2 py-1 active:opacity-80"
                                  >
                                    <Trash2
                                      size={12}
                                      color="#B91C1C"
                                      strokeWidth={2}
                                    />
                                    <Text className="text-[11px] font-semibold text-danger">
                                      Xóa
                                    </Text>
                                  </Pressable>
                                ) : null}
                              </View>
                            </View>

                            {/* Product Picker */}
                            <View className="gap-1.5">
                              <Text className="text-[11px] font-semibold text-ink-2">
                                Sản phẩm
                              </Text>
                              <Pressable
                                onPress={() =>
                                  setPickerState({
                                    type: "product",
                                    localKey: row.localKey,
                                  })
                                }
                                accessibilityRole="button"
                                className="min-h-[42px] flex-row items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-3 py-2 active:opacity-80"
                              >
                                <View className="flex-row items-center gap-2 flex-1 min-w-0">
                                  <Smartphone
                                    size={15}
                                    color="#5A5D68"
                                    strokeWidth={2}
                                  />
                                  <Text
                                    className={cn(
                                      "text-xs flex-1",
                                      selectedProduct
                                        ? "font-semibold text-ink"
                                        : "text-ink-3"
                                    )}
                                    numberOfLines={1}
                                  >
                                    {selectedProduct
                                      ? `#${selectedProduct.id} - ${selectedProduct.name}`
                                      : "-- Chọn sản phẩm --"}
                                  </Text>
                                </View>
                                <ChevronDown
                                  size={15}
                                  color="#5A5D68"
                                  strokeWidth={2}
                                />
                              </Pressable>
                            </View>

                            {/* Variant Picker */}
                            <View className="gap-1.5">
                              <Text className="text-[11px] font-semibold text-ink-2">
                                Phiên bản{" "}
                                <Text className="text-danger">*</Text>
                              </Text>
                              {variants.length > 0 ? (
                                <Pressable
                                  onPress={() =>
                                    setPickerState({
                                      type: "variant",
                                      localKey: row.localKey,
                                    })
                                  }
                                  accessibilityRole="button"
                                  className="min-h-[42px] flex-row items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-3 py-2 active:opacity-80"
                                >
                                  <View className="flex-row items-center gap-2 flex-1 min-w-0">
                                    <Cpu
                                      size={15}
                                      color="#5A5D68"
                                      strokeWidth={2}
                                    />
                                    <Text
                                      className={cn(
                                        "text-xs flex-1",
                                        selectedVariant
                                          ? "font-semibold text-ink"
                                          : "text-ink-3"
                                      )}
                                      numberOfLines={1}
                                    >
                                      {selectedVariant
                                        ? `#${selectedVariant.maPhienBanSP} • ${formatVariantLabel(selectedVariant)} (Tồn: ${safeNumber(selectedVariant.stockQuantity, 0)})`
                                        : "-- Chọn phiên bản --"}
                                    </Text>
                                  </View>
                                  <ChevronDown
                                    size={15}
                                    color="#5A5D68"
                                    strokeWidth={2}
                                  />
                                </Pressable>
                              ) : (
                                <TextInput
                                  value={row.variantId}
                                  onChangeText={(text) =>
                                    handleVariantChange(
                                      row.localKey,
                                      text.replace(/[^0-9]/g, "")
                                    )
                                  }
                                  keyboardType="number-pad"
                                  placeholder={
                                    selectedProduct
                                      ? "Sản phẩm chưa có phiên bản — nhập variantId"
                                      : "Chọn sản phẩm hoặc nhập variantId"
                                  }
                                  placeholderTextColor="#8E9099"
                                  className="h-10 rounded-xl border border-line bg-canvas px-3 text-xs text-ink"
                                />
                              )}
                            </View>

                            {/* Quantity & Unit Price */}
                            <View className="flex-row gap-2.5">
                              <View className="flex-1 gap-1.5">
                                <Text className="text-[11px] font-semibold text-ink-2">
                                  Số lượng nhập{" "}
                                  <Text className="text-danger">*</Text>
                                </Text>
                                <TextInput
                                  value={row.quantity}
                                  onChangeText={(text) =>
                                    updateRow(row.localKey, {
                                      quantity: text.replace(/[^0-9]/g, ""),
                                    })
                                  }
                                  keyboardType="number-pad"
                                  placeholder="1"
                                  placeholderTextColor="#8E9099"
                                  className="h-10 rounded-xl border border-line bg-canvas px-3 font-mono text-sm text-ink"
                                />
                              </View>

                              <View className="flex-[1.5] gap-1.5">
                                <Text className="text-[11px] font-semibold text-ink-2">
                                  Đơn giá nhập (₫){" "}
                                  <Text className="text-danger">*</Text>
                                </Text>
                                <TextInput
                                  value={row.unitPrice}
                                  onChangeText={(text) =>
                                    updateRow(row.localKey, {
                                      unitPrice: text.replace(/[^0-9]/g, ""),
                                    })
                                  }
                                  keyboardType="number-pad"
                                  placeholder="0"
                                  placeholderTextColor="#8E9099"
                                  className="h-10 rounded-xl border border-line bg-canvas px-3 font-mono text-sm text-ink"
                                />
                              </View>
                            </View>

                            {/* Start IMEI */}
                            <View className="gap-1.5">
                              <Text className="text-[11px] font-semibold text-ink-2">
                                IMEI bắt đầu (startImei){" "}
                                <Text className="text-danger">*</Text>
                              </Text>
                              <TextInput
                                value={row.startImei}
                                onChangeText={(text) =>
                                  updateRow(row.localKey, {
                                    startImei: text.replace(/[^0-9]/g, ""),
                                  })
                                }
                                keyboardType="number-pad"
                                placeholder="VD: 356938035643801"
                                placeholderTextColor="#8E9099"
                                className="h-10 rounded-xl border border-line bg-canvas px-3 font-mono text-sm text-ink"
                              />
                            </View>

                            {/* IMEI Range Preview */}
                            {hasValidImeiPreview && endImeiNum !== null ? (
                              <View className="rounded-xl border border-info/25 bg-info-soft/50 px-3 py-2">
                                <Text className="text-xs text-ink">
                                  <Text className="font-semibold text-info">
                                    {`Xem trước dải IMEI (${qty} máy): `}
                                  </Text>
                                  <Text className="font-mono">
                                    {`${startImeiNum}${
                                      qty > 1 ? ` → ${endImeiNum}` : ""
                                    }`}
                                  </Text>
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>
                  </>
                )}
              </ScrollView>

              {/* Footer with live totals */}
              <View className="border-t border-line bg-surface px-4 py-3.5 gap-3">
                <View className="flex-row items-center justify-between gap-3">
                  <View>
                    <Text className="text-[11px] text-ink-2">Tổng số máy</Text>
                    <Text className="font-mono text-sm font-bold text-ink">
                      {`${summary.totalQuantity} máy`}
                    </Text>
                  </View>

                  <View className="items-end">
                    <Text className="text-[11px] text-ink-2">
                      Tổng giá trị phiếu nhập
                    </Text>
                    <Text
                      className={cn(
                        "font-mono text-base font-bold",
                        summary.totalAmount > 0 ? "text-ink" : "text-ink-3"
                      )}
                    >
                      {formatVND(summary.totalAmount)}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center gap-2.5">
                  <Pressable
                    onPress={onClose}
                    disabled={isSubmitting}
                    accessibilityRole="button"
                    className={cn(
                      "min-h-[44px] flex-1 items-center justify-center rounded-xl border border-line bg-surface-subtle px-4 py-2.5",
                      isSubmitting ? "opacity-55" : "active:opacity-80"
                    )}
                  >
                    <Text className="text-sm font-semibold text-ink">Hủy</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => void handleSubmit()}
                    disabled={isSubmitting || isLoadingMeta}
                    accessibilityRole="button"
                    className={cn(
                      "min-h-[44px] flex-[1.5] flex-row items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5",
                      isSubmitting || isLoadingMeta
                        ? "opacity-60"
                        : "active:bg-brand-hover"
                    )}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <PackagePlus size={16} color="#FFFFFF" strokeWidth={2} />
                    )}
                    <Text className="text-sm font-semibold text-ink-inverse">
                      {isSubmitting
                        ? "Đang gửi..."
                        : "Xác nhận nhập hàng"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </>
          )}

          {/* In-Modal Picker Overlay (avoids nested native Modal issues on iOS) */}
          <AdminProductPickerModal
            useNativeModal={false}
            visible={pickerState?.type === "supplier"}
            title="Chọn nhà cung cấp"
            subtitle="Chỉ hiển thị các nhà cung cấp đang hoạt động"
            icon={Building2}
            searchable
            searchPlaceholder="Tìm tên hoặc SĐT nhà cung cấp..."
            selectedValue={supplierId}
            options={supplierOptions}
            onSelect={(val) => {
              setSupplierId(val);
              setFormError(null);
            }}
            onClose={() => setPickerState(null)}
          />

          <AdminProductPickerModal
            useNativeModal={false}
            visible={pickerState?.type === "product"}
            title="Chọn sản phẩm"
            subtitle="Chọn sản phẩm cần nhập kho cho dòng này"
            icon={Smartphone}
            searchable
            searchPlaceholder="Tìm theo tên hoặc mã sản phẩm..."
            selectedValue={activePickerRow?.productId ?? ""}
            options={productOptions}
            onSelect={(val) => {
              if (pickerState?.type === "product") {
                handleProductChange(pickerState.localKey, val);
              }
            }}
            onClose={() => setPickerState(null)}
          />

          <AdminProductPickerModal
            useNativeModal={false}
            visible={pickerState?.type === "variant"}
            title="Chọn phiên bản"
            subtitle="Hiển thị kèm số lượng tồn kho hiện tại"
            icon={Cpu}
            selectedValue={activePickerRow?.variantId ?? ""}
            options={variantOptions}
            emptyText="Sản phẩm này chưa có phiên bản."
            onSelect={(val) => {
              if (pickerState?.type === "variant") {
                handleVariantChange(pickerState.localKey, val);
              }
            }}
            onClose={() => setPickerState(null)}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
