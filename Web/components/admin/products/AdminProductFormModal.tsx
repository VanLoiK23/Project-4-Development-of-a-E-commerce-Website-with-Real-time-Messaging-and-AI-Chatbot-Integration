"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Edit3,
  ImagePlus,
  PlusCircle,
  Trash2,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  createAdminProductApi,
  getAdminProductDetailApi,
  getAdminProductLookupsApi,
  updateAdminProductApi,
} from "@/api/admin-products";
import { COLLECTIONS } from "@/lib/collections";
import { cn } from "@/lib/utils";
import {
  AdminProductSpecsSection,
  INITIAL_PRODUCT_SPECS,
  type ProductSpecsFormState,
} from "@/components/admin/products/AdminProductSpecsSection";
import {
  AdminProductVariantsEditor,
  createEmptyVariantRow,
  type VariantFormRow,
} from "@/components/admin/products/AdminProductVariantsEditor";
import {
  parseProductImages,
  type AdminProductLookupData,
  type AdminProductResponse,
  type ProductRequestPayload,
  type ProductVariantRequestPayload,
} from "@/types/admin-product";

export interface AdminProductFormModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  productId: number | null;
  onClose: () => void;
  onSuccess: (saved: AdminProductResponse, mode: "create" | "edit") => void;
}

type FormSectionTab = "basic" | "specs" | "variants" | "images";

interface NewImagePreview {
  id: string;
  file: File;
  previewUrl: string;
}

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGES = 3;

const KNOWN_SPEC_KEYS = new Set([
  "os",
  "release_year",
  "chipset",
  "expandable_storage",
  "battery_mah",
  "charge_w",
  "screen_inch",
  "resolution_w",
  "resolution_h",
  "panel",
  "refresh_hz",
  "brightness_nits_peak",
  "rear_main_mp",
  "ois",
  "weight_g",
  "ip_rating",
  "nfc",
  "has_5g",
  "wifi_gen",
  "stereo_speaker",
  "headphone_jack",
]);

function slugifyVietnamese(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function toOptNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

function toOptInt(raw: string): number | null {
  const num = toOptNumber(raw);
  return num !== null ? Math.trunc(num) : null;
}

function mapProductToSpecsState(
  p: AdminProductResponse
): ProductSpecsFormState {
  const extraSpecs = p.specs
    ? Object.entries(p.specs)
        .filter(([k]) => !KNOWN_SPEC_KEYS.has(k))
        .map(([key, val]) => ({
          key,
          value:
            val === null || val === undefined
              ? ""
              : typeof val === "object"
                ? JSON.stringify(val)
                : String(val),
        }))
    : [];

  return {
    os: p.os ?? "",
    releaseYear: p.releaseYear != null ? String(p.releaseYear) : "",
    chipset: p.chipset ?? "",
    expandableStorage: Boolean(p.expandableStorage),
    batteryMah: p.batteryMah != null ? String(p.batteryMah) : "",
    chargeW: p.chargeW != null ? String(p.chargeW) : "",
    screenInch: p.screenInch != null ? String(p.screenInch) : "",
    resolutionW: p.resolutionW != null ? String(p.resolutionW) : "",
    resolutionH: p.resolutionH != null ? String(p.resolutionH) : "",
    panel: p.panel ?? "",
    refreshHz: p.refreshHz != null ? String(p.refreshHz) : "",
    brightnessNitsPeak:
      p.brightnessNitsPeak != null ? String(p.brightnessNitsPeak) : "",
    rearMainMp: p.rearMainMp != null ? String(p.rearMainMp) : "",
    ois: Boolean(p.ois),
    weightG: p.weightG != null ? String(p.weightG) : "",
    ipRating: p.ipRating ?? "",
    nfc: Boolean(p.nfc),
    has5g: Boolean(p.has5g),
    wifiGen: p.wifiGen ?? "",
    stereoSpeaker: Boolean(p.stereoSpeaker),
    headphoneJack: Boolean(p.headphoneJack),
    extraSpecs,
  };
}

function mapProductToVariantRows(p: AdminProductResponse): VariantFormRow[] {
  if (!p.variants || p.variants.length === 0) {
    return [];
  }
  return p.variants.map((v) => {
    const salePct =
      v.sale != null
        ? Math.round(v.sale * 10000) / 100
        : (v.discountPercent ?? 0);
    return {
      localKey: `existing-${v.maPhienBanSP}`,
      maPhienBanSP: v.maPhienBanSP,
      ramId: v.ramId != null ? String(v.ramId) : "",
      romId: v.romId != null ? String(v.romId) : "",
      mausacId: v.mausacId != null ? String(v.mausacId) : "",
      giaNhap: v.giaNhap != null ? String(v.giaNhap) : "0",
      giaXuat: v.originalPrice != null ? String(v.originalPrice) : "",
      salePercent: String(salePct),
      priceSale: v.price != null ? String(v.price) : "",
      soLuongTon: v.stockQuantity,
    };
  });
}

export function AdminProductFormModal({
  isOpen,
  mode,
  productId,
  onClose,
  onSuccess,
}: AdminProductFormModalProps) {
  if (!isOpen) return null;

  return (
    <AdminProductFormModalContent
      key={`${mode}-${productId ?? "new"}`}
      mode={mode}
      productId={productId}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function AdminProductFormModalContent({
  mode,
  productId,
  onClose,
  onSuccess,
}: Omit<AdminProductFormModalProps, "isOpen">) {
  const [activeTab, setActiveTab] = useState<FormSectionTab>("basic");
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const [lookups, setLookups] = useState<AdminProductLookupData>({
    brands: [],
    origins: [],
    colors: [],
    rams: [],
    roms: [],
    warehouses: [],
    failedSources: [],
  });

  // Basic Info State (promo and detail intentionally omitted per requirements)
  const [tenSanPham, setTenSanPham] = useState("");
  const [alias, setAlias] = useState("");
  const [thuongHieuId, setThuongHieuId] = useState("");
  const [xuatXuId, setXuatXuId] = useState("");
  const [khuVucKhoId, setKhuVucKhoId] = useState("");
  const [status, setStatus] = useState<"1" | "0">("1");
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const [customCollections, setCustomCollections] = useState("");
  const [sortDesc, setSortDesc] = useState("");

  // Specs State
  const [specs, setSpecs] = useState<ProductSpecsFormState>(
    INITIAL_PRODUCT_SPECS
  );

  // Variants State
  const [variants, setVariants] = useState<VariantFormRow[]>(() =>
    mode === "create" ? [createEmptyVariantRow()] : []
  );

  // Images State
  const [keptUrls, setKeptUrls] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<NewImagePreview[]>([]);
  const newImagesRef = useRef<NewImagePreview[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Field validation errors
  const [errors, setErrors] = useState<{
    tenSanPham?: string;
    thuongHieuId?: string;
    variants?: string;
    images?: string;
  }>({});

  // Sync ref for cleanup on unmount
  useEffect(() => {
    newImagesRef.current = newImages;
  }, [newImages]);

  useEffect(() => {
    return () => {
      newImagesRef.current.forEach((img) =>
        URL.revokeObjectURL(img.previewUrl)
      );
    };
  }, []);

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

    async function loadFormData() {
      setIsInitialLoading(true);
      setLoadError(null);

      const lookupsPromise = getAdminProductLookupsApi();
      const detailPromise =
        mode === "edit" && productId !== null
          ? getAdminProductDetailApi(productId)
          : Promise.resolve(null);

      const [lookupData, detailRes] = await Promise.all([
        lookupsPromise,
        detailPromise,
      ]);

      if (cancelled) return;
      setLookups(lookupData);

      if (mode === "edit") {
        if (!detailRes || !detailRes.ok) {
          setLoadError(
            detailRes?.error || "Không thể nạp thông tin sản phẩm cần sửa."
          );
          setIsInitialLoading(false);
          return;
        }

        const p = detailRes.data;
        setTenSanPham(p.name ?? "");
        setAlias(p.slug ?? "");
        setThuongHieuId(p.thuongHieuId != null ? String(p.thuongHieuId) : "");
        setXuatXuId(p.xuatXuId != null ? String(p.xuatXuId) : "");
        setKhuVucKhoId(p.khuVucKhoId != null ? String(p.khuVucKhoId) : "");
        setStatus(p.status === 0 ? "0" : "1");
        setSortDesc(p.sortDesc ?? "");

        const knownKeys = new Set<string>(COLLECTIONS.map((c) => c.key));
        const pCols = p.collections ?? [];
        setSelectedCollections(pCols.filter((c) => knownKeys.has(c)));
        setCustomCollections(
          pCols.filter((c) => !knownKeys.has(c)).join(", ")
        );

        setSpecs(mapProductToSpecsState(p));
        setVariants(mapProductToVariantRows(p));
        setKeptUrls(parseProductImages(p.hinhAnh, p.image));
      }

      setIsInitialLoading(false);
    }

    void loadFormData();

    return () => {
      cancelled = true;
    };
  }, [mode, productId]);

  const totalImagesCount = keptUrls.length + newImages.length;

  const handleToggleCollection = (key: string) => {
    setSelectedCollections((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleFilesSelected = (filesList: FileList | null) => {
    if (!filesList || filesList.length === 0) return;

    const remainingSlots = MAX_IMAGES - totalImagesCount;
    if (remainingSlots <= 0) {
      setErrors((prev) => ({
        ...prev,
        images: `Chỉ được lưu tối đa ${MAX_IMAGES} ảnh sản phẩm.`,
      }));
      return;
    }

    const incoming = Array.from(filesList);
    if (incoming.length > remainingSlots) {
      setErrors((prev) => ({
        ...prev,
        images: `Bạn chỉ có thể chọn thêm tối đa ${remainingSlots} ảnh (giới hạn ${MAX_IMAGES} ảnh).`,
      }));
    } else {
      setErrors((prev) => ({ ...prev, images: undefined }));
    }

    const validIncoming: NewImagePreview[] = [];
    for (const file of incoming.slice(0, remainingSlots)) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
        setErrors((prev) => ({
          ...prev,
          images: `File "${file.name}" không hợp lệ. Chỉ nhận JPG, JPEG, PNG, WEBP hoặc GIF.`,
        }));
        continue;
      }
      validIncoming.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (validIncoming.length > 0) {
      setNewImages((prev) => [...prev, ...validIncoming]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemoveKeptUrl = (urlToRemove: string) => {
    setKeptUrls((prev) => prev.filter((url) => url !== urlToRemove));
    setErrors((prev) => ({ ...prev, images: undefined }));
  };

  const handleRemoveNewImage = (id: string) => {
    setNewImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
    setErrors((prev) => ({ ...prev, images: undefined }));
  };

  const validateAndBuildPayload = (): ProductRequestPayload | null => {
    const nextErrors: typeof errors = {};
    let firstInvalidTab: FormSectionTab | null = null;

    if (!tenSanPham.trim()) {
      nextErrors.tenSanPham = "Tên sản phẩm không được để trống.";
      firstInvalidTab = "basic";
    }

    if (mode === "create" && !thuongHieuId.trim()) {
      nextErrors.thuongHieuId = "Vui lòng chọn hoặc nhập mã thương hiệu.";
      firstInvalidTab = firstInvalidTab ?? "basic";
    }

    if (mode === "create" && variants.length === 0) {
      nextErrors.variants = "Sản phẩm phải có ít nhất 1 phiên bản.";
      firstInvalidTab = firstInvalidTab ?? "variants";
    }

    const seenCombos = new Set<string>();
    const variantPayloads: ProductVariantRequestPayload[] = [];

    for (let i = 0; i < variants.length; i++) {
      const row = variants[i];
      const giaXuat = toOptInt(row.giaXuat);
      const giaNhap = toOptInt(row.giaNhap) ?? 0;
      const pctNum = Number(row.salePercent || 0);
      const priceSaleNum = toOptInt(row.priceSale);

      if (giaXuat === null || giaXuat <= 0) {
        nextErrors.variants = `Phiên bản #${i + 1}: Giá xuất phải lớn hơn 0.`;
        firstInvalidTab = firstInvalidTab ?? "variants";
        break;
      }
      if (giaNhap < 0) {
        nextErrors.variants = `Phiên bản #${i + 1}: Giá nhập không được âm.`;
        firstInvalidTab = firstInvalidTab ?? "variants";
        break;
      }
      if (Number.isNaN(pctNum) || pctNum < 0 || pctNum > 100) {
        nextErrors.variants = `Phiên bản #${i + 1}: Giảm giá phải từ 0% đến 100%.`;
        firstInvalidTab = firstInvalidTab ?? "variants";
        break;
      }
      if (
        priceSaleNum !== null &&
        (priceSaleNum < 0 || priceSaleNum > giaXuat)
      ) {
        nextErrors.variants = `Phiên bản #${i + 1}: Giá bán phải từ 0 đến giá xuất.`;
        firstInvalidTab = firstInvalidTab ?? "variants";
        break;
      }

      const ramId = toOptInt(row.ramId);
      const romId = toOptInt(row.romId);
      const mausacId = toOptInt(row.mausacId);
      const comboKey = `${ramId ?? "-"}|${romId ?? "-"}|${mausacId ?? "-"}`;
      if (seenCombos.has(comboKey)) {
        nextErrors.variants =
          "Có 2 phiên bản bị trùng cấu hình RAM / ROM / Màu sắc.";
        firstInvalidTab = firstInvalidTab ?? "variants";
        break;
      }
      seenCombos.add(comboKey);

      const saleRatio = Math.round((pctNum / 100) * 10000) / 10000;
      variantPayloads.push({
        ...(row.maPhienBanSP ? { maPhienBanSP: row.maPhienBanSP } : {}),
        ramId,
        romId,
        mausacId,
        giaNhap,
        giaXuat,
        sale: saleRatio,
        ...(priceSaleNum !== null ? { priceSale: priceSaleNum } : {}),
      });
    }

    if (totalImagesCount === 0) {
      nextErrors.images = "Vui lòng chọn ít nhất 1 ảnh sản phẩm.";
      firstInvalidTab = firstInvalidTab ?? "images";
    } else if (totalImagesCount > MAX_IMAGES) {
      nextErrors.images = `Tổng số ảnh tối đa là ${MAX_IMAGES} ảnh.`;
      firstInvalidTab = firstInvalidTab ?? "images";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (firstInvalidTab) setActiveTab(firstInvalidTab);
      return null;
    }

    const customList = customCollections
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedCollections = Array.from(
      new Set([...selectedCollections, ...customList])
    );

    const extraSpecsMap: Record<string, unknown> = {};
    specs.extraSpecs.forEach((pair) => {
      const k = pair.key.trim();
      if (k) {
        extraSpecsMap[k] = pair.value.trim();
      }
    });

    const payload: ProductRequestPayload = {
      ...(mode === "edit" && productId !== null ? { id: productId } : {}),
      tenSanPham: tenSanPham.trim(),
      ...(alias.trim() ? { alias: alias.trim() } : {}),
      ...(mode === "edit" ? { hinhAnh: keptUrls.join(",") } : {}),
      thuongHieuId: toOptInt(thuongHieuId),
      xuatXuId: toOptInt(xuatXuId),
      khuVucKhoId: toOptInt(khuVucKhoId),
      status: Number(status),
      sortDesc: sortDesc.trim(),
      collection: mergedCollections.join(","),
      os: specs.os.trim() || undefined,
      releaseYear: toOptInt(specs.releaseYear),
      chipset: specs.chipset.trim() || undefined,
      expandableStorage: specs.expandableStorage,
      batteryMah: toOptInt(specs.batteryMah),
      chargeW: toOptNumber(specs.chargeW),
      screenInch: toOptNumber(specs.screenInch),
      resolutionW: toOptInt(specs.resolutionW),
      resolutionH: toOptInt(specs.resolutionH),
      panel: specs.panel.trim() || undefined,
      refreshHz: toOptInt(specs.refreshHz),
      brightnessNitsPeak: toOptInt(specs.brightnessNitsPeak),
      rearMainMp: toOptNumber(specs.rearMainMp),
      ois: specs.ois,
      weightG: toOptNumber(specs.weightG),
      ipRating: specs.ipRating.trim() || undefined,
      nfc: specs.nfc,
      has5g: specs.has5g,
      wifiGen: specs.wifiGen.trim() || undefined,
      stereoSpeaker: specs.stereoSpeaker,
      headphoneJack: specs.headphoneJack,
      ...(Object.keys(extraSpecsMap).length > 0
        ? { specs: extraSpecsMap }
        : {}),
      variants: variantPayloads,
    };

    return payload;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setServerError(null);
    const payload = validateAndBuildPayload();
    if (!payload) return;

    const files = newImages.map((item) => item.file);

    setIsSubmitting(true);
    const res =
      mode === "create"
        ? await createAdminProductApi(payload, files)
        : await updateAdminProductApi(productId!, payload, files);
    setIsSubmitting(false);

    if (!res.ok) {
      setServerError(res.error);
      return;
    }

    onSuccess(res.data, mode);
  };

  const tabs: { id: FormSectionTab; label: string; badge?: string }[] = [
    { id: "basic", label: "Thông tin cơ bản" },
    { id: "specs", label: "Thông số kỹ thuật" },
    {
      id: "variants",
      label: "Phiên bản",
      badge: String(variants.length),
    },
    {
      id: "images",
      label: "Hình ảnh",
      badge: `${totalImagesCount}/${MAX_IMAGES}`,
    },
  ];

  const inputClass =
    "h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-product-form-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-ink/45 p-3 backdrop-blur-xs sm:p-5"
    >
      <div
        className="absolute inset-0"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-brand">
              <Icon
                icon={mode === "create" ? PlusCircle : Edit3}
                size={20}
              />
            </div>
            <div>
              <h2
                id="admin-product-form-title"
                className="text-base font-bold text-ink sm:text-lg"
              >
                {mode === "create"
                  ? "Thêm sản phẩm mới"
                  : `Chỉnh sửa sản phẩm #${productId}`}
              </h2>
              <p className="text-xs text-ink-2">
                {mode === "create"
                  ? "Điền thông tin sản phẩm, thông số kỹ thuật, phiên bản và tải lên tối đa 3 ảnh."
                  : "Cập nhật thông tin, giữ/thêm ảnh (tối đa 3 ảnh) và đồng bộ danh sách phiên bản."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng biểu mẫu sản phẩm"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-subtle text-ink-2 transition-colors hover:bg-surface hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <Icon icon={X} size={16} />
          </button>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Các nhóm thông tin sản phẩm"
          className="flex items-center gap-1.5 overflow-x-auto border-b border-line bg-canvas px-5 py-2.5 sm:px-6"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                  isActive
                    ? "bg-brand text-ink-inverse shadow-xs"
                    : "text-ink-2 hover:bg-surface-subtle hover:text-ink"
                )}
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px]",
                      isActive
                        ? "bg-ink-inverse/20 text-ink-inverse"
                        : "bg-surface-subtle text-ink-2"
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form
          id="admin-product-form"
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
            {isInitialLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : loadError ? (
              <Alert variant="danger" title="Không thể nạp dữ liệu sản phẩm">
                {loadError}
              </Alert>
            ) : (
              <>
                {serverError && (
                  <Alert variant="danger" title="Lưu sản phẩm thất bại">
                    {serverError}
                  </Alert>
                )}

                {lookups.failedSources.length > 0 && (
                  <Alert
                    variant="info"
                    title="Một số danh mục chưa sẵn sàng từ API"
                  >
                    <p className="text-xs">
                      Chưa tải được danh sách:{" "}
                      <strong>{lookups.failedSources.join(", ")}</strong>. Bạn
                      vẫn có thể nhập mã ID trực tiếp hoặc bổ sung endpoint
                      tương ứng sau.
                    </p>
                  </Alert>
                )}

                {/* TAB 1: BASIC INFO */}
                {activeTab === "basic" && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="prod-name"
                          className="mb-1 block text-xs font-semibold text-ink-2"
                        >
                          Tên sản phẩm <span className="text-danger">*</span>
                        </label>
                        <input
                          id="prod-name"
                          type="text"
                          value={tenSanPham}
                          onChange={(e) => {
                            setTenSanPham(e.target.value);
                            setErrors((p) => ({
                              ...p,
                              tenSanPham: undefined,
                            }));
                          }}
                          placeholder="VD: iPhone 16 Pro Max 256GB"
                          className={cn(
                            inputClass,
                            errors.tenSanPham && "border-danger"
                          )}
                        />
                        {errors.tenSanPham && (
                          <p className="mt-1 text-xs text-danger" role="alert">
                            {errors.tenSanPham}
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <label
                            htmlFor="prod-alias"
                            className="text-xs font-semibold text-ink-2"
                          >
                            Alias / Đường dẫn (slug)
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setAlias(slugifyVietnamese(tenSanPham))
                            }
                            className="text-[11px] font-semibold text-info hover:underline cursor-pointer"
                          >
                            Tạo từ tên
                          </button>
                        </div>
                        <input
                          id="prod-alias"
                          type="text"
                          value={alias}
                          onChange={(e) => setAlias(e.target.value)}
                          placeholder="Để trống để tự tạo từ tên sản phẩm"
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      {/* Thương hiệu */}
                      <div>
                        <label
                          htmlFor="prod-brand"
                          className="mb-1 block text-xs font-semibold text-ink-2"
                        >
                          Thương hiệu{" "}
                          {mode === "create" && (
                            <span className="text-danger">*</span>
                          )}
                        </label>
                        {lookups.brands.length > 0 ? (
                          <select
                            id="prod-brand"
                            value={thuongHieuId}
                            onChange={(e) => {
                              setThuongHieuId(e.target.value);
                              setErrors((p) => ({
                                ...p,
                                thuongHieuId: undefined,
                              }));
                            }}
                            className={cn(
                              `${inputClass} cursor-pointer`,
                              errors.thuongHieuId && "border-danger"
                            )}
                          >
                            <option value="">-- Chọn thương hiệu --</option>
                            {lookups.brands.map((b) => (
                              <option
                                key={b.maThuongHieu}
                                value={b.maThuongHieu}
                              >
                                {b.tenThuongHieu}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id="prod-brand"
                            type="number"
                            min={1}
                            value={thuongHieuId}
                            onChange={(e) => {
                              setThuongHieuId(e.target.value);
                              setErrors((p) => ({
                                ...p,
                                thuongHieuId: undefined,
                              }));
                            }}
                            placeholder="Nhập thuongHieuId (VD: 1)"
                            className={cn(
                              inputClass,
                              errors.thuongHieuId && "border-danger"
                            )}
                          />
                        )}
                        {errors.thuongHieuId && (
                          <p className="mt-1 text-xs text-danger" role="alert">
                            {errors.thuongHieuId}
                          </p>
                        )}
                      </div>

                      {/* Xuất xứ */}
                      <div>
                        <label
                          htmlFor="prod-origin"
                          className="mb-1 block text-xs font-semibold text-ink-2"
                        >
                          Xuất xứ
                        </label>
                        {lookups.origins.length > 0 ? (
                          <select
                            id="prod-origin"
                            value={xuatXuId}
                            onChange={(e) => setXuatXuId(e.target.value)}
                            className={`${inputClass} cursor-pointer`}
                          >
                            <option value="">-- Chọn xuất xứ --</option>
                            {lookups.origins.map((o) => (
                              <option key={o.maXuatXu} value={o.maXuatXu}>
                                {o.tenXuatXu}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id="prod-origin"
                            type="number"
                            min={1}
                            value={xuatXuId}
                            onChange={(e) => setXuatXuId(e.target.value)}
                            placeholder="Nhập xuatXuId (tuỳ chọn)"
                            className={inputClass}
                          />
                        )}
                      </div>

                      {/* Khu vực kho */}
                      <div>
                        <label
                          htmlFor="prod-warehouse"
                          className="mb-1 block text-xs font-semibold text-ink-2"
                        >
                          Khu vực kho
                        </label>
                        {lookups.warehouses.length > 0 ? (
                          <select
                            id="prod-warehouse"
                            value={khuVucKhoId}
                            onChange={(e) => setKhuVucKhoId(e.target.value)}
                            className={`${inputClass} cursor-pointer`}
                          >
                            <option value="">-- Chọn khu vực kho --</option>
                            {lookups.warehouses.map((w) => (
                              <option key={w.maKhuVuc} value={w.maKhuVuc}>
                                {w.tenKhuVuc}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id="prod-warehouse"
                            type="number"
                            min={1}
                            value={khuVucKhoId}
                            onChange={(e) => setKhuVucKhoId(e.target.value)}
                            placeholder="Nhập khuVucKhoId (tuỳ chọn)"
                            className={inputClass}
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {/* Trạng thái bán */}
                      <div>
                        <label
                          htmlFor="prod-status"
                          className="mb-1 block text-xs font-semibold text-ink-2"
                        >
                          Trạng thái kinh doanh
                        </label>
                        <select
                          id="prod-status"
                          value={status}
                          onChange={(e) =>
                            setStatus(e.target.value === "0" ? "0" : "1")
                          }
                          className={`${inputClass} cursor-pointer`}
                        >
                          <option value="1">Đang bán (1)</option>
                          <option value="0">Ngừng bán (0)</option>
                        </select>
                      </div>
                    </div>

                    {/* Standard Collections checkboxes */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-ink-2">
                        Bộ sưu tập chuẩn (`collection`)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {COLLECTIONS.map((col) => {
                          const checked = selectedCollections.includes(col.key);
                          return (
                            <button
                              key={col.key}
                              type="button"
                              onClick={() => handleToggleCollection(col.key)}
                              aria-pressed={checked}
                              className={cn(
                                "inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                                checked
                                  ? "border-brand bg-brand text-ink-inverse"
                                  : "border-line bg-canvas text-ink-2 hover:bg-surface-subtle hover:text-ink"
                              )}
                            >
                              <span>{col.label}</span>
                              <span className="font-mono text-[10px] opacity-75">
                                ({col.key})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mô tả ngắn (sortDesc) */}
                    <div>
                      <label
                        htmlFor="prod-sortdesc"
                        className="mb-1 block text-xs font-semibold text-ink-2"
                      >
                        Mô tả ngắn (`sortDesc`)
                      </label>
                      <textarea
                        id="prod-sortdesc"
                        rows={3}
                        value={sortDesc}
                        onChange={(e) => setSortDesc(e.target.value)}
                        placeholder="Tóm tắt điểm nổi bật của sản phẩm..."
                        className="w-full rounded-lg border border-line bg-canvas p-3 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand"
                      />
                    </div>
                  </div>
                )}

                {/* TAB 2: TECHNICAL SPECS */}
                {activeTab === "specs" && (
                  <AdminProductSpecsSection specs={specs} onChange={setSpecs} />
                )}

                {/* TAB 3: VARIANTS */}
                {activeTab === "variants" && (
                  <AdminProductVariantsEditor
                    mode={mode}
                    variants={variants}
                    lookups={lookups}
                    error={errors.variants}
                    onChange={(next) => {
                      setVariants(next);
                      setErrors((p) => ({ ...p, variants: undefined }));
                    }}
                  />
                )}

                {/* TAB 4: IMAGES */}
                {activeTab === "images" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-ink">
                          Hình ảnh sản phẩm ({totalImagesCount}/{MAX_IMAGES})
                        </h4>
                        <p className="text-xs text-ink-2">
                          Hỗ trợ JPG, JPEG, PNG, WEBP, GIF. Tối thiểu 1 ảnh và
                          tối đa {MAX_IMAGES} ảnh.
                        </p>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                        multiple
                        onChange={(e) => handleFilesSelected(e.target.files)}
                        className="hidden"
                      />

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={totalImagesCount >= MAX_IMAGES}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Icon icon={ImagePlus} size={15} />
                        <span>Chọn ảnh từ máy</span>
                      </Button>
                    </div>

                    {errors.images && (
                      <Alert variant="danger" title="Lỗi hình ảnh">
                        {errors.images}
                      </Alert>
                    )}

                    {totalImagesCount === 0 ? (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-canvas p-10 text-center transition-colors hover:border-brand/50 hover:bg-surface-subtle/40 cursor-pointer"
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-subtle text-ink-2">
                          <Icon icon={ImagePlus} size={24} />
                        </div>
                        <p className="text-sm font-semibold text-ink">
                          Nhấn để tải ảnh sản phẩm lên
                        </p>
                        <p className="text-xs text-ink-3">
                          Có thể chọn tối đa {MAX_IMAGES} ảnh cùng lúc
                        </p>
                      </button>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-3">
                        {/* Existing Kept Images (Edit mode) */}
                        {keptUrls.map((url, idx) => (
                          <div
                            key={`${url}-${idx}`}
                            className="relative overflow-hidden rounded-xl border border-line bg-canvas p-3"
                          >
                            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-surface">
                              <Image
                                src={url}
                                alt={`Ảnh hiện có ${idx + 1}`}
                                fill
                                sizes="220px"
                                unoptimized
                                className="object-contain p-2"
                              />
                            </div>
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <Badge variant="default" size="sm">
                                Ảnh hiện có
                              </Badge>
                              <button
                                type="button"
                                onClick={() => handleRemoveKeptUrl(url)}
                                aria-label={`Bỏ ảnh hiện có ${idx + 1}`}
                                className="inline-flex h-7 items-center gap-1 rounded-md border border-danger/25 bg-danger-soft/50 px-2 text-[11px] font-semibold text-danger hover:bg-danger-soft cursor-pointer"
                              >
                                <Icon icon={Trash2} size={12} />
                                <span>Bỏ</span>
                              </button>
                            </div>
                          </div>
                        ))}

                        {/* Newly Selected Local Files */}
                        {newImages.map((item, idx) => (
                          <div
                            key={item.id}
                            className="relative overflow-hidden rounded-xl border border-info/35 bg-canvas p-3"
                          >
                            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-surface">
                              <Image
                                src={item.previewUrl}
                                alt={`Ảnh mới ${item.file.name}`}
                                fill
                                sizes="220px"
                                unoptimized
                                className="object-contain p-2"
                              />
                            </div>
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <Badge variant="info" size="sm">
                                Ảnh mới #{idx + 1}
                              </Badge>
                              <button
                                type="button"
                                onClick={() => handleRemoveNewImage(item.id)}
                                aria-label={`Xóa ảnh mới ${item.file.name}`}
                                className="inline-flex h-7 items-center gap-1 rounded-md border border-danger/25 bg-danger-soft/50 px-2 text-[11px] font-semibold text-danger hover:bg-danger-soft cursor-pointer"
                              >
                                <Icon icon={Trash2} size={12} />
                                <span>Xóa</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Modal Footer */}
          <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-line bg-surface px-5 py-4 sm:flex-row sm:px-6">
            <p className="text-xs text-ink-3">
              {activeTab !== "images"
                ? "Kiểm tra đủ Thông tin cơ bản, Phiên bản và Hình ảnh trước khi lưu."
                : "Ảnh tải lên sẽ được đồng bộ lên Cloudinary."}
            </p>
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
                disabled={isInitialLoading || Boolean(loadError)}
                className="w-full sm:w-auto sm:min-w-[150px]"
              >
                {isSubmitting ? (
                  <span>Đang lưu...</span>
                ) : (
                  <>
                    <Icon
                      icon={mode === "create" ? PlusCircle : Edit3}
                      size={16}
                    />
                    <span>
                      {mode === "create" ? "Tạo sản phẩm" : "Lưu thay đổi"}
                    </span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
