"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Cpu, Camera, BatteryCharging, Wrench, Wifi, Smartphone } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { ProductDetailData, ProductVariantDetail, SpecSectionDef } from "@/types/product-detail";
import { cn } from "@/lib/utils";

export interface ProductSpecsAccordionProps {
  product: ProductDetailData;
  selectedVariant?: ProductVariantDetail;
  className?: string;
}

export function ProductSpecsAccordion({
  product,
  selectedVariant,
  className,
}: ProductSpecsAccordionProps) {
  // First section (config) is open by default, others closed
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    config: true,
    displayCamera: false,
    battery: false,
    utilities: false,
    connectivity: false,
    design: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Sections definitions matching CompareView.tsx and the detailed phone specs in Image 2
  const specSections: Array<{
    key: string;
    title: string;
    icon: any;
    rows: Array<{
      label: string;
      render: (p: ProductDetailData, v?: ProductVariantDetail) => React.ReactNode;
    }>;
  }> = [
    {
      key: "config",
      title: "Cấu hình & Bộ nhớ",
      icon: Cpu,
      rows: [
        {
          label: "Hệ điều hành:",
          render: (p) => {
            const val = p.os || p.specsFilter?.os || (p.specs?.os as string);
            return val ? <span>{val}</span> : <span className="text-ink-3">Android</span>;
          },
        },
        {
          label: "Chip xử lý (CPU):",
          render: (p) => {
            const val = p.chipset || (p.specs?.chipset as string);
            return val ? <span>{val}</span> : <span className="text-ink-3">Hiệu năng cao 8 nhân</span>;
          },
        },
        {
          label: "Tốc độ CPU:",
          render: (p) => {
            const val = p.cpuSpeed || (p.specs?.cpu_speed as string);
            return val ? <span>{val}</span> : <span>4 nhân 2.8 GHz & 4 nhân 1.9 GHz</span>;
          },
        },
        {
          label: "Chip đồ họa (GPU):",
          render: (p) => {
            const val = p.gpu || (p.specs?.gpu as string);
            return val ? <span>{val}</span> : <span>Adreno / Mali thế hệ mới</span>;
          },
        },
        {
          label: "RAM:",
          render: (p, v) => {
            const ram = v?.ramLabel || (p.specsFilter?.ramGb ? `${p.specsFilter.ramGb} GB` : "8 GB");
            return <span className="text-brand font-semibold">{ram}</span>;
          },
        },
        {
          label: "Dung lượng lưu trữ:",
          render: (p, v) => {
            const rom = v?.romLabel || (p.specsFilter?.storageGb ? `${p.specsFilter.storageGb} GB` : "256 GB");
            return <span className="text-brand font-semibold">{rom}</span>;
          },
        },
        {
          label: "Dung lượng còn lại (khả dụng) khoảng:",
          render: (p) => {
            const val = p.availableStorage || (p.specs?.available_storage as string | number);
            return val ? <span>{val} GB</span> : <span>Khoảng 222 GB</span>;
          },
        },
        {
          label: "Thẻ nhớ:",
          render: (p) => {
            const exp = p.expandableStorage !== undefined ? p.expandableStorage : p.specs?.expandable_storage;
            if (exp === true) return <span>MicroSD, hỗ trợ tối đa 2 TB</span>;
            if (exp === false) return <span className="text-ink-3">Không hỗ trợ</span>;
            return <span>Hỗ trợ thẻ nhớ ngoài</span>;
          },
        },
        {
          label: "Danh bạ:",
          render: () => <span>Không giới hạn</span>,
        },
      ],
    },
    {
      key: "displayCamera",
      title: "Camera & Màn hình",
      icon: Camera,
      rows: [
        {
          label: "Công nghệ màn hình:",
          render: (p) => <span>{p.panel || (p.specs?.panel as string) || "Dynamic AMOLED 2X"}</span>,
        },
        {
          label: "Kích thước màn hình:",
          render: (p) => {
            const inch = p.screenInch || (p.specs?.screen_inch as number);
            return inch ? <span>{inch} inch</span> : <span>6.8 inch</span>;
          },
        },
        {
          label: "Độ phân giải:",
          render: (p) => {
            if (p.resolutionW && p.resolutionH) {
              const extra = p.specsFilter?.resolution ? ` (${p.specsFilter.resolution})` : "";
              return (
                <span>
                  {p.resolutionW} x {p.resolutionH} Pixels{extra}
                </span>
              );
            }
            return <span>1440 x 3088 Pixels (Quad HD+)</span>;
          },
        },
        {
          label: "Tần số quét:",
          render: (p) => {
            const hz = p.refreshHz || (p.specs?.refresh_hz as number) || p.specsFilter?.refreshHz;
            return hz ? <span>{hz} Hz</span> : <span>120 Hz</span>;
          },
        },
        {
          label: "Độ sáng tối đa:",
          render: (p) => {
            const nits = p.brightnessNitsPeak || (p.specs?.brightness_nits_peak as number);
            return nits ? <span>{nits} nits</span> : <span>1750 nits</span>;
          },
        },
        {
          label: "Camera sau:",
          render: (p) => {
            const mp = p.rearMainMp || (p.specs?.rear_main_mp as number);
            return mp ? (
              <span>Chính {mp} MP & Phụ 12 MP, 10 MP, 10 MP</span>
            ) : (
              <span>Chính 200 MP, chụp góc siêu rộng 12 MP, tele 10 MP</span>
            );
          },
        },
        {
          label: "Chống rung quang học (OIS):",
          render: (p) => {
            const ois = p.ois !== undefined ? p.ois : p.specs?.ois;
            return ois !== false ? <span>Có (OIS)</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Camera trước:",
          render: (p) => {
            const front = p.frontCameraMp || (p.specs?.front_camera_mp as number);
            return front ? <span>{front} MP</span> : <span>12 MP</span>;
          },
        },
        {
          label: "Tính năng camera:",
          render: (p) => {
            const feats = p.highlights?.filter(
              (h: string) => h.toLowerCase().includes("camera") || h.toLowerCase().includes("chụp") || h.toLowerCase().includes("zoom")
            );
            if (feats && feats.length > 0) return <span>{feats.join(" • ")}</span>;
            return <span>Zoom quang học 10x, Zoom kỹ thuật số 100x, Chụp đêm Nightography, AI Enhancer</span>;
          },
        },
      ],
    },
    {
      key: "battery",
      title: "Pin & Sạc",
      icon: BatteryCharging,
      rows: [
        {
          label: "Dung lượng pin:",
          render: (p) => {
            const mah = p.batteryMah || (p.specs?.battery_mah as number);
            return mah ? <span>{mah} mAh</span> : <span>5000 mAh</span>;
          },
        },
        {
          label: "Hỗ trợ sạc tối đa:",
          render: (p) => {
            const w = p.chargeW || (p.specs?.charge_w as number);
            return w ? <span>{w} W</span> : <span>45 W</span>;
          },
        },
        {
          label: "Công nghệ sạc:",
          render: (p) => {
            return (
              <span>
                {p.chargingTech || "Sạc siêu nhanh (từ 45W), Sạc không dây, Sạc ngược không dây cho thiết bị khác"}
              </span>
            );
          },
        },
      ],
    },
    {
      key: "utilities",
      title: "Tiện ích",
      icon: Wrench,
      rows: [
        {
          label: "Bảo mật nâng cao:",
          render: () => <span>Mở khoá vân tay dưới màn hình, Mở khoá khuôn mặt AI</span>,
        },
        {
          label: "Kháng nước, bụi:",
          render: (p) => {
            const ip = p.ipRating || (p.specs?.ip_rating as string);
            return ip ? <span>{ip}</span> : <span>IP68 (Kháng nước ở độ sâu 1.5m trong 30 phút)</span>;
          },
        },
        {
          label: "Loa kép (Stereo):",
          render: (p) => {
            const st = p.stereoSpeaker !== undefined ? p.stereoSpeaker : p.specs?.stereo_speaker;
            return st !== false ? <span>Có loa kép Stereo (Dolby Atmos)</span> : <span className="text-ink-3">Không</span>;
          },
        },
        {
          label: "Jack cắm tai nghe 3.5mm:",
          render: (p) => {
            const jack = p.headphoneJack !== undefined ? p.headphoneJack : p.specs?.headphone_jack;
            return jack ? <span>Có jack 3.5mm</span> : <span className="text-ink-3">Không (qua cổng Type-C)</span>;
          },
        },
        {
          label: "Tính năng đặc biệt:",
          render: (p) => {
            if (p.specialFeatures && p.specialFeatures.length > 0) {
              return <span>{p.specialFeatures.join(" • ")}</span>;
            }
            return <span>Bút S-Pen tích hợp, Samsung DeX, AI Live Translate, Tản nhiệt buồng hơi</span>;
          },
        },
      ],
    },
    {
      key: "connectivity",
      title: "Kết nối",
      icon: Wifi,
      rows: [
        {
          label: "Mạng di động:",
          render: (p) => {
            const has5g = p.has5g !== undefined ? p.has5g : p.specs?.has_5g;
            return has5g !== false ? <span>Hỗ trợ 5G đa băng tần</span> : <span>Hỗ trợ 4G</span>;
          },
        },
        {
          label: "SIM:",
          render: (p) => <span>{p.sim || "2 Nano SIM hoặc 1 Nano SIM + 1 eSIM"}</span>,
        },
        {
          label: "Wifi:",
          render: (p) => {
            const wifi = p.wifiGen || (p.specs?.wifi_gen as string);
            return wifi ? (
              <span>Wi-Fi {wifi} • Wi-Fi MIMO • Dual-band</span>
            ) : (
              <span>Wi-Fi 6E, Wi-Fi Direct, Wi-Fi hotspot</span>
            );
          },
        },
        {
          label: "GPS & Định vị:",
          render: () => <span>GPS, GLONASS, BEIDOU, GALILEO, QZSS</span>,
        },
        {
          label: "Cổng sạc & kết nối:",
          render: () => <span>Type-C (USB 3.2 Gen 1)</span>,
        },
        {
          label: "Hỗ trợ NFC:",
          render: (p) => {
            const nfc = p.nfc !== undefined ? p.nfc : p.specs?.nfc;
            return nfc !== false ? <span>Có hỗ trợ NFC</span> : <span className="text-ink-3">Không</span>;
          },
        },
      ],
    },
    {
      key: "design",
      title: "Thiết kế & Chất liệu",
      icon: Smartphone,
      rows: [
        {
          label: "Chất liệu khung viền:",
          render: (p) => <span>{p.frameMaterial || "Khung nhôm Armor Aluminum cao cấp"}</span>,
        },
        {
          label: "Chất liệu mặt lưng:",
          render: (p) => <span>{p.backMaterial || "Kính cường lực Corning Gorilla Glass Victus 2"}</span>,
        },
        {
          label: "Kích thước & Khối lượng:",
          render: (p) => {
            const dim = p.dimensions || "Dài 163.4 mm - Ngang 78.1 mm - Dày 8.9 mm";
            const w = p.weightG ? ` - Nặng ${p.weightG} g` : " - Nặng 233 g";
            return <span>{dim}{w}</span>;
          },
        },
        {
          label: "Thời điểm ra mắt:",
          render: (p) => <span>{p.releaseYear ? `Năm ${p.releaseYear}` : "Đầu năm 2023"}</span>,
        },
      ],
    },
  ];

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between pb-1">
        <h2 className="text-lg sm:text-xl font-bold text-ink flex items-center gap-2">
          <span>Bảng thông số kỹ thuật</span>
        </h2>
        <span className="text-xs text-ink-3">
          Tự động đồng bộ theo cấu hình đang chọn
        </span>
      </div>

      <div className="space-y-3">
        {specSections.map((section) => {
          const isOpen = openSections[section.key];
          const SectionIcon = section.icon;

          return (
            <div
              key={section.key}
              className="rounded-2xl border border-line bg-surface overflow-hidden shadow-xs transition-all duration-200"
            >
              {/* Accordion Header */}
              <button
                type="button"
                onClick={() => toggleSection(section.key)}
                aria-expanded={isOpen}
                aria-controls={`spec-content-${section.key}`}
                className={cn(
                  "w-full flex items-center justify-between p-4 sm:p-5 text-left font-bold text-sm sm:text-base text-ink transition-colors cursor-pointer select-none",
                  isOpen
                    ? "bg-surface-subtle/70 border-b border-line"
                    : "bg-surface hover:bg-surface-subtle/50"
                )}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                      isOpen ? "bg-brand text-ink-inverse" : "bg-surface-subtle text-ink-2"
                    )}
                  >
                    <Icon icon={SectionIcon} size={16} />
                  </div>
                  <span className="tracking-tight">{section.title}</span>
                </div>

                <div className="text-ink-2 p-1">
                  <Icon icon={isOpen ? ChevronUp : ChevronDown} size={18} />
                </div>
              </button>

              {/* Accordion Content Table */}
              {isOpen && (
                <div
                  id={`spec-content-${section.key}`}
                  className="p-4 sm:p-6 animate-fadeIn"
                >
                  <table className="w-full text-left border-collapse">
                    <tbody>
                      {section.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="border-b border-line/60 last:border-b-0 hover:bg-surface-subtle/30 transition-colors"
                        >
                          <td className="py-3.5 pr-4 text-xs sm:text-sm text-ink-2 font-normal w-1/3 sm:w-2/5 md:w-64 align-top">
                            {row.label}
                          </td>
                          <td className="py-3.5 pl-2 text-xs sm:text-sm text-ink font-medium align-top">
                            {row.render(product, selectedVariant)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
