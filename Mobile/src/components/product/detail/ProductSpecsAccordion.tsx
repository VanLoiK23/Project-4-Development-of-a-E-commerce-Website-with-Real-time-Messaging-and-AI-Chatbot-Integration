import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import {
  BatteryCharging,
  Camera,
  ChevronDown,
  ChevronUp,
  Cpu,
  Smartphone,
  Wifi,
  Wrench,
  type LucideIcon,
} from "lucide-react-native";
import {
  ProductDetailData,
  ProductVariantDetail,
} from "@/types/product-detail";
import { cn } from "@/lib/utils";

interface ProductSpecsAccordionProps {
  product: ProductDetailData;
  selectedVariant?: ProductVariantDetail;
  className?: string;
}

interface SpecRow {
  label: string;
  value: string;
  emphasized?: boolean;
}

interface SpecSection {
  key: string;
  title: string;
  icon: LucideIcon;
  rows: SpecRow[];
}

function specString(product: ProductDetailData, key: string): string | undefined {
  const value = product.specs?.[key];
  return typeof value === "string" ? value : undefined;
}

function specNumber(product: ProductDetailData, key: string): number | undefined {
  const value = product.specs?.[key];
  return typeof value === "number" ? value : undefined;
}

function specBoolean(product: ProductDetailData, key: string): boolean | undefined {
  const value = product.specs?.[key];
  return typeof value === "boolean" ? value : undefined;
}

function specText(value: string | number | undefined, fallback: string): string {
  return value === undefined || value === "" ? fallback : String(value);
}

function buildSections(
  product: ProductDetailData,
  selectedVariant?: ProductVariantDetail,
): SpecSection[] {
  const ram = selectedVariant?.ramLabel ||
    (product.specsFilter.ramGb ? `${product.specsFilter.ramGb} GB` : "8 GB");
  const rom = selectedVariant?.romLabel ||
    (product.specsFilter.storageGb ? `${product.specsFilter.storageGb} GB` : "256 GB");
  const expandableStorage =
    product.expandableStorage ?? specBoolean(product, "expandable_storage");
  const has5g = product.has5g ?? specBoolean(product, "has_5g");
  const nfc = product.nfc ?? specBoolean(product, "nfc");
  const stereoSpeaker =
    product.stereoSpeaker ?? specBoolean(product, "stereo_speaker");
  const headphoneJack =
    product.headphoneJack ?? specBoolean(product, "headphone_jack");
  const cameraHighlights = (product.highlights ?? []).filter((highlight) =>
    /camera|chụp|zoom/i.test(highlight),
  );
  const specialFeatures = product.specialFeatures?.length
    ? product.specialFeatures.join(" • ")
    : "Bút S-Pen tích hợp, Samsung DeX, AI Live Translate, Tản nhiệt buồng hơi";
  const dimensions = product.dimensions || "Dài 163.4 mm - Ngang 78.1 mm - Dày 8.9 mm";
  const weight = product.weightG ? ` - Nặng ${product.weightG} g` : " - Nặng 233 g";
  const specsFilter = product.specsFilter;

  return [
    {
      key: "config",
      title: "Cấu hình & Bộ nhớ",
      icon: Cpu,
      rows: [
        { label: "Hệ điều hành:", value: product.os || specsFilter.os || specString(product, "os") || "Android" },
        { label: "Chip xử lý (CPU):", value: product.chipset || specString(product, "chipset") || "Hiệu năng cao 8 nhân" },
        { label: "Tốc độ CPU:", value: product.cpuSpeed || specString(product, "cpu_speed") || "4 nhân 2.8 GHz & 4 nhân 1.9 GHz" },
        { label: "Chip đồ họa (GPU):", value: product.gpu || specString(product, "gpu") || "Adreno / Mali thế hệ mới" },
        { label: "RAM:", value: ram, emphasized: true },
        { label: "Dung lượng lưu trữ:", value: rom, emphasized: true },
        {
          label: "Dung lượng còn lại (khả dụng) khoảng:",
          value: (() => {
            const raw = specText(
              product.availableStorage ??
                specString(product, "available_storage") ??
                specNumber(product, "available_storage"),
              "Khoảng 222"
            );
            return raw.toUpperCase().includes("GB") ? raw : `${raw} GB`;
          })(),
        },
        {
          label: "Thẻ nhớ:",
          value: expandableStorage === true
            ? "MicroSD, hỗ trợ tối đa 2 TB"
            : expandableStorage === false
              ? "Không hỗ trợ"
              : "Hỗ trợ thẻ nhớ ngoài",
        },
        { label: "Danh bạ:", value: "Không giới hạn" },
      ],
    },
    {
      key: "displayCamera",
      title: "Camera & Màn hình",
      icon: Camera,
      rows: [
        { label: "Công nghệ màn hình:", value: product.panel || specString(product, "panel") || "Dynamic AMOLED 2X" },
        { label: "Kích thước màn hình:", value: `${product.screenInch || specNumber(product, "screen_inch") || 6.8} inch` },
        {
          label: "Độ phân giải:",
          value: product.resolutionW && product.resolutionH
            ? `${product.resolutionW} x ${product.resolutionH} Pixels${specsFilter.resolution ? ` (${specsFilter.resolution})` : ""}`
            : "1440 x 3088 Pixels (Quad HD+)",
        },
        { label: "Tần số quét:", value: `${product.refreshHz || specNumber(product, "refresh_hz") || specsFilter.refreshHz || 120} Hz` },
        { label: "Độ sáng tối đa:", value: `${product.brightnessNitsPeak || specNumber(product, "brightness_nits_peak") || 1750} nits` },
        {
          label: "Camera sau:",
          value: product.rearMainMp || specNumber(product, "rear_main_mp")
            ? `Chính ${product.rearMainMp || specNumber(product, "rear_main_mp")} MP & Phụ 12 MP, 10 MP, 10 MP`
            : "Chính 200 MP, chụp góc siêu rộng 12 MP, tele 10 MP",
        },
        {
          label: "Chống rung quang học (OIS):",
          value: (product.ois ?? specBoolean(product, "ois")) !== false ? "Có (OIS)" : "Không",
        },
        { label: "Camera trước:", value: `${product.frontCameraMp || specNumber(product, "front_camera_mp") || 12} MP` },
        {
          label: "Tính năng camera:",
          value: cameraHighlights.length
            ? cameraHighlights.join(" • ")
            : "Zoom quang học 10x, Zoom kỹ thuật số 100x, Chụp đêm Nightography, AI Enhancer",
        },
      ],
    },
    {
      key: "battery",
      title: "Pin & Sạc",
      icon: BatteryCharging,
      rows: [
        { label: "Dung lượng pin:", value: `${product.batteryMah || specNumber(product, "battery_mah") || 5000} mAh` },
        { label: "Hỗ trợ sạc tối đa:", value: `${product.chargeW || specNumber(product, "charge_w") || 45} W` },
        {
          label: "Công nghệ sạc:",
          value: product.chargingTech || specString(product, "charging_tech") || "Sạc siêu nhanh (từ 45W), Sạc không dây, Sạc ngược không dây cho thiết bị khác",
        },
      ],
    },
    {
      key: "utilities",
      title: "Tiện ích",
      icon: Wrench,
      rows: [
        { label: "Bảo mật nâng cao:", value: "Mở khoá vân tay dưới màn hình, Mở khoá khuôn mặt AI" },
        { label: "Kháng nước, bụi:", value: product.ipRating || specString(product, "ip_rating") || "IP68 (Kháng nước ở độ sâu 1.5m trong 30 phút)" },
        { label: "Loa kép (Stereo):", value: stereoSpeaker !== false ? "Có loa kép Stereo (Dolby Atmos)" : "Không" },
        { label: "Jack cắm tai nghe 3.5mm:", value: headphoneJack ? "Có jack 3.5mm" : "Không (qua cổng Type-C)" },
        { label: "Tính năng đặc biệt:", value: specialFeatures },
      ],
    },
    {
      key: "connectivity",
      title: "Kết nối",
      icon: Wifi,
      rows: [
        { label: "Mạng di động:", value: has5g !== false ? "Hỗ trợ 5G đa băng tần" : "Hỗ trợ 4G" },
        { label: "SIM:", value: product.sim || specString(product, "sim") || "2 Nano SIM hoặc 1 Nano SIM + 1 eSIM" },
        {
          label: "Wifi:",
          value: product.wifiGen || specString(product, "wifi_gen")
            ? `Wi-Fi ${product.wifiGen || specString(product, "wifi_gen")} • Wi-Fi MIMO • Dual-band`
            : "Wi-Fi 6E, Wi-Fi Direct, Wi-Fi hotspot",
        },
        { label: "GPS & Định vị:", value: "GPS, GLONASS, BEIDOU, GALILEO, QZSS" },
        { label: "Cổng sạc & kết nối:", value: "Type-C (USB 3.2 Gen 1)" },
        { label: "Hỗ trợ NFC:", value: nfc !== false ? "Có hỗ trợ NFC" : "Không" },
      ],
    },
    {
      key: "design",
      title: "Thiết kế & Chất liệu",
      icon: Smartphone,
      rows: [
        { label: "Chất liệu khung viền:", value: product.frameMaterial || specString(product, "frame_material") || "Khung nhôm Armor Aluminum cao cấp" },
        { label: "Chất liệu mặt lưng:", value: product.backMaterial || specString(product, "back_material") || "Kính cường lực Corning Gorilla Glass Victus 2" },
        { label: "Kích thước & Khối lượng:", value: `${dimensions}${weight}` },
        { label: "Thời điểm ra mắt:", value: product.releaseYear ? `Năm ${product.releaseYear}` : "Đầu năm 2023" },
      ],
    },
  ];
}

export function ProductSpecsAccordion({
  product,
  selectedVariant,
  className,
}: ProductSpecsAccordionProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    config: true,
  });
  const sections = buildSections(product, selectedVariant);

  const toggleSection = (key: string) => {
    setOpenSections((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  return (
    <View className={cn("gap-4", className)}>
      <View className="flex-row items-start justify-between gap-3 pb-1">
        <Text className="text-xl font-bold text-ink">
          Bảng thông số kỹ thuật
        </Text>
        <Text className="flex-1 text-right text-xs text-ink-3">
          Tự động đồng bộ theo cấu hình đang chọn
        </Text>
      </View>

      <View className="gap-3">
        {sections.map((section) => {
          const isOpen = Boolean(openSections[section.key]);
          const SectionIcon = section.icon;
          return (
            <View
              key={section.key}
              className="overflow-hidden rounded-2xl border border-line bg-surface"
            >
              <TouchableOpacity
                onPress={() => toggleSection(section.key)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                className={cn(
                  "flex-row items-center justify-between p-4",
                  isOpen
                    ? "border-b border-line bg-surface-subtle/70"
                    : "bg-surface",
                )}
              >
                <View className="flex-row items-center gap-2.5">
                  <View
                    className={cn(
                      "h-8 w-8 items-center justify-center rounded-lg",
                      isOpen ? "bg-brand" : "bg-surface-subtle",
                    )}
                  >
                    <SectionIcon
                      size={16}
                      color={isOpen ? "#FFFFFF" : "#5A5D68"}
                    />
                  </View>
                  <Text className="text-sm font-bold tracking-tight text-ink">
                    {section.title}
                  </Text>
                </View>
                {isOpen ? (
                  <ChevronUp size={18} color="#5A5D68" />
                ) : (
                  <ChevronDown size={18} color="#5A5D68" />
                )}
              </TouchableOpacity>

              {isOpen &&
                section.rows.map((row, index) => (
                  <View
                    key={row.label}
                    className={cn(
                      "flex-row px-4 py-3.5",
                      index < section.rows.length - 1 && "border-b border-line/60",
                    )}
                  >
                    <Text className="flex-[2] pr-3 text-xs text-ink-2">
                      {row.label}
                    </Text>
                    <Text
                      className={cn(
                        "flex-[3] text-right text-xs font-medium text-ink",
                        row.emphasized && "font-bold text-brand",
                      )}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
            </View>
          );
        })}
      </View>
    </View>
  );
}
