"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export interface ProductSpecsFormState {
  os: string;
  releaseYear: string;
  chipset: string;
  expandableStorage: boolean;
  batteryMah: string;
  chargeW: string;
  screenInch: string;
  resolutionW: string;
  resolutionH: string;
  panel: string;
  refreshHz: string;
  brightnessNitsPeak: string;
  rearMainMp: string;
  ois: boolean;
  weightG: string;
  ipRating: string;
  nfc: boolean;
  has5g: boolean;
  wifiGen: string;
  stereoSpeaker: boolean;
  headphoneJack: boolean;
  extraSpecs: { key: string; value: string }[];
}

export const INITIAL_PRODUCT_SPECS: ProductSpecsFormState = {
  os: "",
  releaseYear: "",
  chipset: "",
  expandableStorage: false,
  batteryMah: "",
  chargeW: "",
  screenInch: "",
  resolutionW: "",
  resolutionH: "",
  panel: "",
  refreshHz: "",
  brightnessNitsPeak: "",
  rearMainMp: "",
  ois: false,
  weightG: "",
  ipRating: "",
  nfc: false,
  has5g: false,
  wifiGen: "",
  stereoSpeaker: false,
  headphoneJack: false,
  extraSpecs: [],
};

export interface AdminProductSpecsSectionProps {
  specs: ProductSpecsFormState;
  onChange: (next: ProductSpecsFormState) => void;
}

const inputClassName =
  "h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand";

export function AdminProductSpecsSection({
  specs,
  onChange,
}: AdminProductSpecsSectionProps) {
  const updateField = <K extends keyof ProductSpecsFormState>(
    key: K,
    value: ProductSpecsFormState[K]
  ) => {
    onChange({ ...specs, [key]: value });
  };

  const handleAddExtraSpec = () => {
    onChange({
      ...specs,
      extraSpecs: [...specs.extraSpecs, { key: "", value: "" }],
    });
  };

  const handleUpdateExtraSpec = (
    idx: number,
    field: "key" | "value",
    val: string
  ) => {
    const next = specs.extraSpecs.map((item, i) =>
      i === idx ? { ...item, [field]: val } : item
    );
    updateField("extraSpecs", next);
  };

  const handleRemoveExtraSpec = (idx: number) => {
    updateField(
      "extraSpecs",
      specs.extraSpecs.filter((_, i) => i !== idx)
    );
  };

  const booleanToggles: {
    key:
      | "expandableStorage"
      | "ois"
      | "has5g"
      | "nfc"
      | "stereoSpeaker"
      | "headphoneJack";
    label: string;
  }[] = [
    { key: "has5g", label: "Hỗ trợ 5G" },
    { key: "nfc", label: "Hỗ trợ NFC" },
    { key: "ois", label: "Chống rung quang học (OIS)" },
    { key: "expandableStorage", label: "Hỗ trợ thẻ nhớ ngoài" },
    { key: "stereoSpeaker", label: "Loa kép Stereo" },
    { key: "headphoneJack", label: "Jack tai nghe 3.5mm" },
  ];

  return (
    <div className="space-y-5">
      {/* System & Performance */}
      <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-ink-2">
          Hệ điều hành & Hiệu năng
        </h4>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="spec-os"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Hệ điều hành (os)
            </label>
            <input
              id="spec-os"
              type="text"
              value={specs.os}
              onChange={(e) => updateField("os", e.target.value)}
              placeholder="VD: Android 15 / iOS 18"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-chipset"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Chipset
            </label>
            <input
              id="spec-chipset"
              type="text"
              value={specs.chipset}
              onChange={(e) => updateField("chipset", e.target.value)}
              placeholder="VD: Snapdragon 8 Elite"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-release-year"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Năm ra mắt
            </label>
            <input
              id="spec-release-year"
              type="number"
              min={2010}
              max={2100}
              value={specs.releaseYear}
              onChange={(e) => updateField("releaseYear", e.target.value)}
              placeholder="VD: 2025"
              className={inputClassName}
            />
          </div>
        </div>
      </div>

      {/* Screen */}
      <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-ink-2">
          Màn hình
        </h4>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="spec-screen-inch"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Kích thước (inch)
            </label>
            <input
              id="spec-screen-inch"
              type="number"
              step="0.01"
              min={0}
              value={specs.screenInch}
              onChange={(e) => updateField("screenInch", e.target.value)}
              placeholder="VD: 6.8"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-res-w"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Độ phân giải rộng (px)
            </label>
            <input
              id="spec-res-w"
              type="number"
              min={0}
              value={specs.resolutionW}
              onChange={(e) => updateField("resolutionW", e.target.value)}
              placeholder="VD: 1440"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-res-h"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Độ phân giải cao (px)
            </label>
            <input
              id="spec-res-h"
              type="number"
              min={0}
              value={specs.resolutionH}
              onChange={(e) => updateField("resolutionH", e.target.value)}
              placeholder="VD: 3120"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-panel"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Tấm nền (panel)
            </label>
            <input
              id="spec-panel"
              type="text"
              value={specs.panel}
              onChange={(e) => updateField("panel", e.target.value)}
              placeholder="VD: Dynamic AMOLED 2X"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-refresh-hz"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Tần số quét (Hz)
            </label>
            <input
              id="spec-refresh-hz"
              type="number"
              min={0}
              value={specs.refreshHz}
              onChange={(e) => updateField("refreshHz", e.target.value)}
              placeholder="VD: 120"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-brightness"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Độ sáng đỉnh (nits)
            </label>
            <input
              id="spec-brightness"
              type="number"
              min={0}
              value={specs.brightnessNitsPeak}
              onChange={(e) =>
                updateField("brightnessNitsPeak", e.target.value)
              }
              placeholder="VD: 2600"
              className={inputClassName}
            />
          </div>
        </div>
      </div>

      {/* Battery, Camera, Design & Connectivity */}
      <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-ink-2">
          Pin, Camera, Thiết kế & Kết nối
        </h4>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="spec-battery"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Dung lượng pin (mAh)
            </label>
            <input
              id="spec-battery"
              type="number"
              min={0}
              value={specs.batteryMah}
              onChange={(e) => updateField("batteryMah", e.target.value)}
              placeholder="VD: 5000"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-charge"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Công suất sạc (W)
            </label>
            <input
              id="spec-charge"
              type="number"
              step="0.1"
              min={0}
              value={specs.chargeW}
              onChange={(e) => updateField("chargeW", e.target.value)}
              placeholder="VD: 45"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-rear-mp"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Camera sau chính (MP)
            </label>
            <input
              id="spec-rear-mp"
              type="number"
              step="0.1"
              min={0}
              value={specs.rearMainMp}
              onChange={(e) => updateField("rearMainMp", e.target.value)}
              placeholder="VD: 200"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-weight"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Trọng lượng (g)
            </label>
            <input
              id="spec-weight"
              type="number"
              step="0.1"
              min={0}
              value={specs.weightG}
              onChange={(e) => updateField("weightG", e.target.value)}
              placeholder="VD: 218"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-ip"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Chuẩn kháng nước (ipRating)
            </label>
            <input
              id="spec-ip"
              type="text"
              value={specs.ipRating}
              onChange={(e) => updateField("ipRating", e.target.value)}
              placeholder="VD: IP68"
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="spec-wifi"
              className="mb-1 block text-xs font-medium text-ink-2"
            >
              Chuẩn Wi-Fi (wifiGen)
            </label>
            <input
              id="spec-wifi"
              type="text"
              value={specs.wifiGen}
              onChange={(e) => updateField("wifiGen", e.target.value)}
              placeholder="VD: Wi-Fi 7"
              className={inputClassName}
            />
          </div>
        </div>

        <div className="grid gap-2.5 pt-2 sm:grid-cols-3">
          {booleanToggles.map((toggle) => (
            <label
              key={toggle.key}
              className="flex min-h-[40px] items-center gap-2.5 rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink cursor-pointer hover:bg-surface-subtle/60"
            >
              <input
                type="checkbox"
                checked={specs[toggle.key]}
                onChange={(e) => updateField(toggle.key, e.target.checked)}
                className="h-4 w-4 rounded border-line accent-brand cursor-pointer"
              />
              <span>{toggle.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Extra specs map */}
      <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-2">
              Thông số mở rộng (specs)
            </h4>
            <p className="text-[11px] text-ink-3">
              Tuỳ chọn thêm các cặp key/value khác ngoài bộ thông số chuẩn.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAddExtraSpec}
          >
            <Icon icon={Plus} size={14} />
            <span>Thêm thông số</span>
          </Button>
        </div>

        {specs.extraSpecs.length > 0 && (
          <div className="space-y-2">
            {specs.extraSpecs.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2">
                <input
                  type="text"
                  value={item.key}
                  onChange={(e) =>
                    handleUpdateExtraSpec(idx, "key", e.target.value)
                  }
                  placeholder="Tên key (VD: gpu)"
                  aria-label={`Key thông số mở rộng ${idx + 1}`}
                  className="col-span-5 h-9 rounded-lg border border-line bg-canvas px-2.5 font-mono text-xs text-ink placeholder:text-ink-3"
                />
                <input
                  type="text"
                  value={item.value}
                  onChange={(e) =>
                    handleUpdateExtraSpec(idx, "value", e.target.value)
                  }
                  placeholder="Giá trị (VD: Adreno 830)"
                  aria-label={`Giá trị thông số mở rộng ${idx + 1}`}
                  className="col-span-6 h-9 rounded-lg border border-line bg-canvas px-2.5 text-xs text-ink placeholder:text-ink-3"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveExtraSpec(idx)}
                  aria-label={`Xóa thông số mở rộng ${idx + 1}`}
                  className="col-span-1 flex h-9 items-center justify-center rounded-lg border border-danger/25 bg-danger-soft/50 text-danger hover:bg-danger-soft cursor-pointer"
                >
                  <Icon icon={Trash2} size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
