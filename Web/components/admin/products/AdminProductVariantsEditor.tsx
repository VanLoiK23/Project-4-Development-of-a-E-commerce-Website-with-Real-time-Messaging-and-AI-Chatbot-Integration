"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatVND } from "@/lib/formatters";
import type { AdminProductLookupData } from "@/types/admin-product";

export interface VariantFormRow {
  localKey: string;
  maPhienBanSP?: number;
  ramId: string;
  romId: string;
  mausacId: string;
  giaNhap: string;
  giaXuat: string;
  salePercent: string;
  priceSale: string;
  soLuongTon?: number | null;
}

export function createEmptyVariantRow(): VariantFormRow {
  return {
    localKey: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ramId: "",
    romId: "",
    mausacId: "",
    giaNhap: "0",
    giaXuat: "",
    salePercent: "0",
    priceSale: "",
  };
}

export interface AdminProductVariantsEditorProps {
  mode: "create" | "edit";
  variants: VariantFormRow[];
  lookups: AdminProductLookupData;
  error?: string | null;
  onChange: (next: VariantFormRow[]) => void;
}

const fieldClass =
  "h-10 w-full rounded-lg border border-line bg-canvas px-2.5 text-xs text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand";

export function AdminProductVariantsEditor({
  mode,
  variants,
  lookups,
  error,
  onChange,
}: AdminProductVariantsEditorProps) {
  const handleAddRow = () => {
    onChange([...variants, createEmptyVariantRow()]);
  };

  const handleRemoveRow = (localKey: string) => {
    onChange(variants.filter((v) => v.localKey !== localKey));
  };

  const updateRow = (localKey: string, patch: Partial<VariantFormRow>) => {
    onChange(
      variants.map((v) => (v.localKey === localKey ? { ...v, ...patch } : v))
    );
  };

  const handleGiaXuatChange = (row: VariantFormRow, rawGiaXuat: string) => {
    const giaXuatNum = Number(rawGiaXuat);
    const pctNum = Number(row.salePercent);
    if (
      rawGiaXuat !== "" &&
      !Number.isNaN(giaXuatNum) &&
      giaXuatNum > 0 &&
      !Number.isNaN(pctNum) &&
      pctNum >= 0 &&
      pctNum <= 100
    ) {
      const nextPriceSale = Math.round(giaXuatNum * (1 - pctNum / 100));
      updateRow(row.localKey, {
        giaXuat: rawGiaXuat,
        priceSale: String(nextPriceSale),
      });
    } else {
      updateRow(row.localKey, { giaXuat: rawGiaXuat });
    }
  };

  const handleSalePercentChange = (row: VariantFormRow, rawPct: string) => {
    const giaXuatNum = Number(row.giaXuat);
    const pctNum = Number(rawPct);
    if (
      row.giaXuat !== "" &&
      !Number.isNaN(giaXuatNum) &&
      giaXuatNum > 0 &&
      rawPct !== "" &&
      !Number.isNaN(pctNum) &&
      pctNum >= 0 &&
      pctNum <= 100
    ) {
      const nextPriceSale = Math.round(giaXuatNum * (1 - pctNum / 100));
      updateRow(row.localKey, {
        salePercent: rawPct,
        priceSale: String(nextPriceSale),
      });
    } else {
      updateRow(row.localKey, { salePercent: rawPct });
    }
  };

  const handlePriceSaleChange = (row: VariantFormRow, rawPriceSale: string) => {
    const giaXuatNum = Number(row.giaXuat);
    const priceSaleNum = Number(rawPriceSale);
    if (
      row.giaXuat !== "" &&
      !Number.isNaN(giaXuatNum) &&
      giaXuatNum > 0 &&
      rawPriceSale !== "" &&
      !Number.isNaN(priceSaleNum) &&
      priceSaleNum >= 0 &&
      priceSaleNum <= giaXuatNum
    ) {
      const pct =
        Math.round(((giaXuatNum - priceSaleNum) / giaXuatNum) * 10000) / 100;
      updateRow(row.localKey, {
        priceSale: rawPriceSale,
        salePercent: String(pct),
      });
    } else {
      updateRow(row.localKey, { priceSale: rawPriceSale });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-ink">
            Danh sách phiên bản ({variants.length})
          </h4>
          <p className="text-xs text-ink-2">
            Mỗi phiên bản là một tổ hợp RAM / ROM / Màu sắc duy nhất.{" "}
            {mode === "edit" &&
              "Phiên bản đã tồn tại giữ mã để cập nhật; có thể thêm phiên bản mới."}
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleAddRow}
        >
          <Icon icon={Plus} size={15} />
          <span>Thêm phiên bản</span>
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}

      <div className="space-y-3">
        {variants.map((row, index) => {
          const isExisting = Boolean(row.maPhienBanSP);
          const canDelete =
            !isExisting && (mode === "edit" || variants.length > 1);
          const previewPriceSale = Number(row.priceSale || row.giaXuat || 0);

          return (
            <div
              key={row.localKey}
              className="space-y-3 rounded-xl border border-line bg-surface p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-ink">
                    Phiên bản #{index + 1}
                  </span>
                  {row.maPhienBanSP ? (
                    <Badge variant="info" size="sm">
                      ID #{row.maPhienBanSP}
                    </Badge>
                  ) : (
                    <Badge variant="success" size="sm">
                      Mới
                    </Badge>
                  )}
                  {row.soLuongTon !== undefined && row.soLuongTon !== null && (
                    <Badge variant="default" size="sm">
                      Tồn kho: {row.soLuongTon}
                    </Badge>
                  )}
                </div>

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(row.localKey)}
                    aria-label={`Xóa phiên bản ${index + 1}`}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-danger/25 bg-danger-soft/50 px-2 text-[11px] font-semibold text-danger hover:bg-danger-soft cursor-pointer"
                  >
                    <Icon icon={Trash2} size={13} />
                    <span>Xóa dòng</span>
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {/* RAM */}
                <div>
                  <label
                    htmlFor={`var-ram-${row.localKey}`}
                    className="mb-1 block text-[11px] font-semibold text-ink-2"
                  >
                    RAM
                  </label>
                  {lookups.rams.length > 0 ? (
                    <select
                      id={`var-ram-${row.localKey}`}
                      value={row.ramId}
                      onChange={(e) =>
                        updateRow(row.localKey, { ramId: e.target.value })
                      }
                      className={`${fieldClass} cursor-pointer`}
                    >
                      <option value="">-- Không chọn --</option>
                      {lookups.rams.map((r) => (
                        <option key={r.maDungLuongRam} value={r.maDungLuongRam}>
                          {r.kichThuocRam} GB
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`var-ram-${row.localKey}`}
                      type="number"
                      min={1}
                      value={row.ramId}
                      onChange={(e) =>
                        updateRow(row.localKey, { ramId: e.target.value })
                      }
                      placeholder="Nhập ramId (tuỳ chọn)"
                      className={fieldClass}
                    />
                  )}
                </div>

                {/* ROM */}
                <div>
                  <label
                    htmlFor={`var-rom-${row.localKey}`}
                    className="mb-1 block text-[11px] font-semibold text-ink-2"
                  >
                    ROM (Bộ nhớ trong)
                  </label>
                  {lookups.roms.length > 0 ? (
                    <select
                      id={`var-rom-${row.localKey}`}
                      value={row.romId}
                      onChange={(e) =>
                        updateRow(row.localKey, { romId: e.target.value })
                      }
                      className={`${fieldClass} cursor-pointer`}
                    >
                      <option value="">-- Không chọn --</option>
                      {lookups.roms.map((r) => (
                        <option key={r.maDungLuongRom} value={r.maDungLuongRom}>
                          {r.kichThuocRom >= 1024
                            ? `${r.kichThuocRom / 1024} TB`
                            : `${r.kichThuocRom} GB`}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`var-rom-${row.localKey}`}
                      type="number"
                      min={1}
                      value={row.romId}
                      onChange={(e) =>
                        updateRow(row.localKey, { romId: e.target.value })
                      }
                      placeholder="Nhập romId (tuỳ chọn)"
                      className={fieldClass}
                    />
                  )}
                </div>

                {/* Color */}
                <div>
                  <label
                    htmlFor={`var-color-${row.localKey}`}
                    className="mb-1 block text-[11px] font-semibold text-ink-2"
                  >
                    Màu sắc
                  </label>
                  {lookups.colors.length > 0 ? (
                    <select
                      id={`var-color-${row.localKey}`}
                      value={row.mausacId}
                      onChange={(e) =>
                        updateRow(row.localKey, { mausacId: e.target.value })
                      }
                      className={`${fieldClass} cursor-pointer`}
                    >
                      <option value="">-- Không chọn --</option>
                      {lookups.colors.map((c) => (
                        <option key={c.maMauSac} value={c.maMauSac}>
                          {c.tenMauSac}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`var-color-${row.localKey}`}
                      type="number"
                      min={1}
                      value={row.mausacId}
                      onChange={(e) =>
                        updateRow(row.localKey, { mausacId: e.target.value })
                      }
                      placeholder="Nhập mausacId (tuỳ chọn)"
                      className={fieldClass}
                    />
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label
                    htmlFor={`var-gianhap-${row.localKey}`}
                    className="mb-1 block text-[11px] font-semibold text-ink-2"
                  >
                    Giá nhập (₫)
                  </label>
                  <input
                    id={`var-gianhap-${row.localKey}`}
                    type="number"
                    min={0}
                    value={row.giaNhap}
                    onChange={(e) =>
                      updateRow(row.localKey, { giaNhap: e.target.value })
                    }
                    placeholder="0"
                    className={fieldClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`var-giaxuat-${row.localKey}`}
                    className="mb-1 block text-[11px] font-semibold text-ink-2"
                  >
                    Giá xuất (₫) <span className="text-danger">*</span>
                  </label>
                  <input
                    id={`var-giaxuat-${row.localKey}`}
                    type="number"
                    min={0}
                    value={row.giaXuat}
                    onChange={(e) => handleGiaXuatChange(row, e.target.value)}
                    placeholder="VD: 29990000"
                    className={fieldClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`var-sale-${row.localKey}`}
                    className="mb-1 block text-[11px] font-semibold text-ink-2"
                  >
                    Giảm giá (%)
                  </label>
                  <input
                    id={`var-sale-${row.localKey}`}
                    type="number"
                    min={0}
                    max={100}
                    value={row.salePercent}
                    onChange={(e) =>
                      handleSalePercentChange(row, e.target.value)
                    }
                    placeholder="0 - 100"
                    className={fieldClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`var-pricesale-${row.localKey}`}
                    className="mb-1 block text-[11px] font-semibold text-ink-2"
                  >
                    Giá bán thực tế (₫)
                  </label>
                  <input
                    id={`var-pricesale-${row.localKey}`}
                    type="number"
                    min={0}
                    value={row.priceSale}
                    onChange={(e) => handlePriceSaleChange(row, e.target.value)}
                    placeholder="Tự tính theo %"
                    className={fieldClass}
                  />
                </div>
              </div>

              {previewPriceSale > 0 && (
                <p className="text-[11px] text-ink-3">
                  Hiển thị giá bán:{" "}
                  <span className="font-semibold text-ink">
                    {formatVND(previewPriceSale)}
                  </span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
