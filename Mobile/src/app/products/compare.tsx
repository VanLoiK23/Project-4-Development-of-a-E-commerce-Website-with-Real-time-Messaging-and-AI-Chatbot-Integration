import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Smartphone,
  Sparkles,
  Star,
  X,
} from "lucide-react-native";
import {
  CompareProductItem,
  getCompareProducts,
} from "@/api/compare";
import { ErrorState } from "@/components/ui/ErrorState";
import { useCompare, type CompareItem } from "@/context/CompareContext";
import { formatSoldCount, formatVND } from "@/lib/formatters";
import { resolveMediaUrl } from "@/lib/media";

interface SpecRowDef {
  label: string;
  renderValue: (p: CompareProductItem) => string;
}

interface SpecSectionDef {
  key: string;
  title: string;
  rows: SpecRowDef[];
}

const SPEC_SECTIONS: SpecSectionDef[] = [
  {
    key: "config",
    title: "CẤU HÌNH & BỘ NHỚ",
    rows: [
      {
        label: "Hệ điều hành",
        renderValue: (p) => {
          const val =
            p.os ?? (p.specs?.os as string | undefined) ?? p.specsFilter?.os;
          if (!val) return "Không";
          return val.charAt(0).toUpperCase() + val.slice(1);
        },
      },
      {
        label: "Chip xử lý (CPU)",
        renderValue: (p) =>
          p.chipset ?? (p.specs?.chipset as string | undefined) ?? "Không",
      },
      {
        label: "RAM",
        renderValue: (p) => {
          const firstV = p.variants?.[0];
          if (firstV?.ramLabel) {
            return firstV.ramLabel.includes("GB")
              ? firstV.ramLabel
              : `${firstV.ramLabel} GB`;
          }
          if (p.specsFilter?.ramGb) return `${p.specsFilter.ramGb} GB`;
          if (p.specs?.ram_gb) return `${String(p.specs.ram_gb)} GB`;
          return "Không";
        },
      },
      {
        label: "Dung lượng lưu trữ",
        renderValue: (p) => {
          const firstV = p.variants?.[0];
          return (
            firstV?.romLabel ||
            (p.specsFilter?.storageGb ? `${p.specsFilter.storageGb} GB` : "") ||
            (p.specs?.storage_gb ? `${String(p.specs.storage_gb)} GB` : "") ||
            "Không"
          );
        },
      },
      {
        label: "Thẻ nhớ ngoài",
        renderValue: (p) => {
          const exp =
            p.expandableStorage !== undefined
              ? p.expandableStorage
              : p.specs?.expandable_storage;
          if (exp === undefined) return "-";
          return exp ? "Hỗ trợ thẻ nhớ" : "Không hỗ trợ";
        },
      },
    ],
  },
  {
    key: "display",
    title: "MÀN HÌNH",
    rows: [
      {
        label: "Công nghệ màn hình",
        renderValue: (p) =>
          p.panel ?? (p.specs?.panel as string | undefined) ?? "AMOLED",
      },
      {
        label: "Kích thước màn hình",
        renderValue: (p) => {
          const inch =
            p.screenInch ?? (p.specs?.screen_inch as number | undefined);
          return inch ? `${inch}"` : "Không";
        },
      },
      {
        label: "Độ phân giải",
        renderValue: (p) => {
          if (p.resolutionW && p.resolutionH) {
            const extra = p.specsFilter?.resolution
              ? ` (${p.specsFilter.resolution})`
              : "";
            return `${p.resolutionW} x ${p.resolutionH} Pixels${extra}`;
          }
          if (p.specsFilter?.resolution) return p.specsFilter.resolution;
          return "Không";
        },
      },
      {
        label: "Tần số quét",
        renderValue: (p) => {
          const hz =
            p.refreshHz ??
            (p.specs?.refresh_hz as number | undefined) ??
            p.specsFilter?.refreshHz;
          return hz ? `${hz} Hz` : "60 Hz";
        },
      },
      {
        label: "Độ sáng tối đa",
        renderValue: (p) => {
          const nits =
            p.brightnessNitsPeak ??
            (p.specs?.brightness_nits_peak as number | undefined);
          return nits ? `${nits} nits` : "-";
        },
      },
    ],
  },
  {
    key: "camera",
    title: "CAMERA",
    rows: [
      {
        label: "Camera sau",
        renderValue: (p) => {
          const mp =
            p.rearMainMp ?? (p.specs?.rear_main_mp as number | undefined);
          return mp ? `${mp} MP` : "Không";
        },
      },
      {
        label: "Chống rung (OIS)",
        renderValue: (p) => {
          const ois = p.ois !== undefined ? p.ois : p.specs?.ois;
          if (ois === undefined) return "-";
          return ois ? "Có (OIS)" : "Không";
        },
      },
    ],
  },
  {
    key: "battery",
    title: "PIN & SẠC",
    rows: [
      {
        label: "Dung lượng pin",
        renderValue: (p) => {
          const mah =
            p.batteryMah ?? (p.specs?.battery_mah as number | undefined);
          return mah ? `${mah} mAh` : "Không";
        },
      },
      {
        label: "Sạc tối đa",
        renderValue: (p) => {
          const w = p.chargeW ?? (p.specs?.charge_w as number | undefined);
          return w ? `${w} W` : "Không";
        },
      },
      {
        label: "Công nghệ sạc",
        renderValue: (p) => {
          const tier = p.specsFilter?.chargingTier;
          if (tier === "FAST_20W") return "Sạc nhanh (từ 20W)";
          if (tier === "SUPER_FAST_60W") return "Sạc siêu nhanh (từ 60W)";
          return tier || "-";
        },
      },
    ],
  },
  {
    key: "utilities",
    title: "TIỆN ÍCH",
    rows: [
      {
        label: "Kháng nước, bụi",
        renderValue: (p) =>
          p.ipRating ?? (p.specs?.ip_rating as string | undefined) ?? "Không",
      },
      {
        label: "Hỗ trợ NFC",
        renderValue: (p) => {
          const nfc = p.nfc !== undefined ? p.nfc : p.specs?.nfc;
          if (nfc === undefined) return "-";
          return nfc ? "Có hỗ trợ NFC" : "Không";
        },
      },
      {
        label: "Loa kép (Stereo)",
        renderValue: (p) => {
          const st =
            p.stereoSpeaker !== undefined
              ? p.stereoSpeaker
              : p.specs?.stereo_speaker;
          if (st === undefined) return "-";
          return st ? "Có loa kép Stereo" : "Không";
        },
      },
      {
        label: "Jack tai nghe 3.5mm",
        renderValue: (p) => {
          const jack =
            p.headphoneJack !== undefined
              ? p.headphoneJack
              : p.specs?.headphone_jack;
          if (jack === undefined) return "-";
          return jack ? "Có jack 3.5mm" : "Không";
        },
      },
    ],
  },
  {
    key: "connectivity",
    title: "KẾT NỐI",
    rows: [
      {
        label: "Mạng di động",
        renderValue: (p) => {
          const has5g = p.has5g !== undefined ? p.has5g : p.specs?.has_5g;
          return has5g ? "Hỗ trợ 5G" : "Hỗ trợ 4G";
        },
      },
      {
        label: "SIM",
        renderValue: (p) => {
          const sim = p.specs?.sim as string | undefined;
          if (sim) return sim;
          if (p.brand?.toLowerCase() === "apple") {
            return "2 eSIM (hoạt động cùng lúc)";
          }
          return "2 Nano SIM hoặc 1 Nano SIM + 1 eSIM";
        },
      },
      {
        label: "Wi-Fi",
        renderValue: (p) => {
          const wifi = p.wifiGen ?? (p.specs?.wifi_gen as string | undefined);
          return wifi ? `Wi-Fi ${wifi}` : "Wi-Fi 6 • Wi-Fi MIMO";
        },
      },
    ],
  },
  {
    key: "design",
    title: "THIẾT KẾ & TỔNG QUAN",
    rows: [
      {
        label: "Trọng lượng",
        renderValue: (p) => {
          const w = p.weightG ?? (p.specs?.weight_g as number | undefined);
          return w ? `${w} g` : "Không";
        },
      },
      {
        label: "Năm ra mắt",
        renderValue: (p) => {
          const y =
            p.releaseYear ?? (p.specs?.release_year as number | undefined);
          return y ? String(y) : "-";
        },
      },
      {
        label: "Xuất xứ",
        renderValue: (p) => p.tenXuatXu || "Chính hãng / Quốc tế",
      },
      {
        label: "Thương hiệu",
        renderValue: (p) => p.brand || "Không",
      },
    ],
  },
];

function CompareProductThumb({ product }: { product: CompareProductItem }) {
  const [imgError, setImgError] = useState(false);
  const uri = resolveMediaUrl(product.image || product.hinhAnh, "/images/phones");

  if (uri && !imgError) {
    return (
      <Image
        source={{ uri }}
        resizeMode="contain"
        className="w-full h-full rounded-lg"
        onError={() => setImgError(true)}
      />
    );
  }
  return <Smartphone size={28} color="#8E9099" strokeWidth={1.6} />;
}

export default function CompareScreen() {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const params = useLocalSearchParams<{
    slugs?: string;
    variants?: string;
    ids?: string;
  }>();
  const { items: contextItems, setCompareList } = useCompare();

  const initialSlugs = useMemo(() => {
    if (typeof params.slugs === "string" && params.slugs.trim().length > 0) {
      return params.slugs.trim();
    }
    return contextItems.map((i) => i.slug).join("-vs-");
  }, [params.slugs, contextItems]);

  const initialVariants = useMemo(() => {
    if (typeof params.variants === "string") {
      return params.variants;
    }
    return contextItems.map((i) => i.variantId ?? "").join(",");
  }, [params.variants, contextItems]);

  const [activeSlugs, setActiveSlugs] = useState<string>(initialSlugs);
  const [activeVariants, setActiveVariants] =
    useState<string>(initialVariants);

  const [products, setProducts] = useState<CompareProductItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    if (initialSlugs) {
      setActiveSlugs(initialSlugs);
      setActiveVariants(initialVariants);
    }
  }, [initialSlugs, initialVariants]);

  const loadComparison = useCallback(
    async (isRefresh = false) => {
      if (!activeSlugs || !activeSlugs.includes("-vs-")) {
        setError("Vui lòng chọn ít nhất 2 sản phẩm để bắt đầu so sánh.");
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const res = await getCompareProducts(activeSlugs, activeVariants);
      if (res.ok) {
        setProducts(res.data);

        const synced: CompareItem[] = res.data.map((p) => {
          const firstVariant = p.variants?.[0];
          return {
            productId: String(p.id),
            slug: p.slug,
            name: p.name,
            brand: p.brand || "",
            image: p.image || p.hinhAnh || "",
            price: firstVariant?.price || p.price,
            storageLabel: firstVariant?.romLabel || "256 GB",
            colorName: firstVariant?.colorName || "Tiêu chuẩn",
            variantId: firstVariant?.maPhienBanSP,
            absaOverall: {
              score: p.absaOverall?.score || 5,
              sentiment: p.absaOverall?.sentiment || "POSITIVE",
            },
          };
        });
        if (synced.length > 0) {
          setCompareList(synced);
        }
      } else {
        setError(res.error);
      }

      setLoading(false);
      setRefreshing(false);
    },
    [activeSlugs, activeVariants, setCompareList]
  );

  useEffect(() => {
    void loadComparison(false);
  }, [loadComparison]);

  const handleRemoveProduct = (indexToRemove: number) => {
    if (products.length <= 2) {
      Alert.alert(
        "Thông báo",
        "So sánh cần tối thiểu 2 sản phẩm. Hãy quay lại danh sách sản phẩm để chọn thêm máy khác."
      );
      return;
    }

    const remainingSlugs = products
      .filter((_, i) => i !== indexToRemove)
      .map((p) => p.slug)
      .join("-vs-");
    const remainingVariants = products
      .filter((_, i) => i !== indexToRemove)
      .map((p) => p.variants?.[0]?.maPhienBanSP ?? "")
      .join(",");

    setActiveSlugs(remainingSlugs);
    setActiveVariants(remainingVariants);
  };

  const handleSwitchVariant = (productIndex: number, variantId: number) => {
    const slugs = products.map((p) => p.slug).join("-vs-");
    const variants = products
      .map((p, i) =>
        i === productIndex ? variantId : (p.variants?.[0]?.maPhienBanSP ?? "")
      )
      .join(",");

    setActiveSlugs(slugs);
    setActiveVariants(variants);
  };

  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const colWidth =
    products.length >= 3
      ? Math.max(150, Math.floor((screenWidth - 110) / 2))
      : Math.max(130, Math.floor((screenWidth - 120) / 2));

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-canvas">
      <View className="h-14 px-4 bg-brand flex-row items-center justify-between border-b border-brand-hover">
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          className="flex-row items-center gap-2 py-1 pr-3 active:opacity-75"
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
          <Text className="text-base font-bold text-ink-inverse">
            So sánh sản phẩm
          </Text>
        </Pressable>

        {products.length > 0 ? (
          <View className="px-2.5 py-1 rounded-full bg-brand-hover">
            <Text className="text-[11px] font-semibold text-ink-inverse">
              {products.length} máy
            </Text>
          </View>
        ) : null}
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center gap-3 px-4">
          <ActivityIndicator size="large" color="#1E1E24" />
          <Text className="text-sm font-medium text-ink-2">
            Đang tải bảng so sánh sản phẩm...
          </Text>
        </View>
      ) : error || products.length === 0 ? (
        <View className="flex-1 px-4 justify-center">
          <ErrorState
            title="Không thể tải thông tin so sánh"
            message={
              error ||
              "Vui lòng chọn ít nhất 2 sản phẩm hợp lệ để bắt đầu so sánh."
            }
            onRetry={() => void loadComparison(false)}
          />
          <Pressable
            onPress={() => router.navigate("/products" as any)}
            className="mt-4 h-11 rounded-xl border border-line bg-surface items-center justify-center active:bg-surface-subtle"
          >
            <Text className="text-xs font-semibold text-ink">
              Xem danh mục điện thoại
            </Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadComparison(true)}
              tintColor="#1E1E24"
              colors={["#1E1E24"]}
            />
          }
          contentContainerStyle={{ paddingBottom: 32 }}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="px-3 pt-3 gap-4">
              <View className="flex-row gap-2">
                <View className="w-[100px] justify-center p-2">
                  <Text className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
                    Sản phẩm
                  </Text>
                </View>

                {products.map((product, index) => {
                  const firstVariant = product.variants?.[0];
                  const price = firstVariant?.price || product.price;
                  const originalPrice =
                    firstVariant?.originalPrice || product.originalPrice;
                  const hasDiscount =
                    Boolean(originalPrice) && originalPrice! > price;
                  const hasAiBadge =
                    (product.absaOverall && product.absaOverall.score >= 4.0) ||
                    product.highlights?.some((h) =>
                      h.toLowerCase().includes("ai")
                    );

                  return (
                    <View
                      key={product.id}
                      style={{ width: colWidth }}
                      className="bg-surface border border-line rounded-xl p-2.5 gap-2 relative"
                    >
                      <View className="flex-row items-center justify-between">
                        {hasAiBadge ? (
                          <View className="flex-row items-center gap-0.5 px-1.5 py-0.5 rounded bg-ai">
                            <Sparkles size={10} color="#1E1E24" />
                            <Text className="text-[10px] font-bold text-ink">
                              AI
                            </Text>
                          </View>
                        ) : (
                          <Text
                            numberOfLines={1}
                            className="text-[10px] text-ink-3"
                          >
                            {product.brand}
                          </Text>
                        )}

                        <Pressable
                          onPress={() => handleRemoveProduct(index)}
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel={`Xóa ${product.name}`}
                          className="w-6 h-6 rounded-full bg-surface-subtle items-center justify-center active:bg-danger-soft"
                        >
                          <X size={12} color="#6B6E78" />
                        </Pressable>
                      </View>

                      <View className="w-full h-24 rounded-lg bg-surface-subtle/50 items-center justify-center p-1 overflow-hidden">
                        <CompareProductThumb product={product} />
                      </View>

                      <Text
                        numberOfLines={2}
                        className="text-xs font-semibold text-ink min-h-[32px]"
                      >
                        {product.name}
                      </Text>

                      <View className="gap-0.5">
                        <Text className="text-xs font-bold text-danger">
                          {formatVND(price)}
                        </Text>
                        {hasDiscount ? (
                          <Text className="text-[10px] text-ink-3 line-through">
                            {formatVND(originalPrice!)}
                          </Text>
                        ) : null}
                      </View>

                      <View className="flex-row items-center gap-1">
                        <Star size={11} color="#F59E0B" fill="#F59E0B" />
                        <Text className="text-[10px] font-semibold text-ink">
                          {product.absaOverall?.score || 5}
                        </Text>
                        {product.soldCount ? (
                          <Text
                            numberOfLines={1}
                            className="text-[10px] text-ink-3 flex-1"
                          >
                            • {formatSoldCount(product.soldCount)}
                          </Text>
                        ) : null}
                      </View>

                      {product.variants && product.variants.length > 1 ? (
                        <View className="flex-row flex-wrap gap-1 pt-1 border-t border-line/50">
                          {product.variants.slice(0, 3).map((v) => {
                            const active =
                              v.maPhienBanSP === firstVariant?.maPhienBanSP;
                            return (
                              <Pressable
                                key={v.maPhienBanSP}
                                onPress={() =>
                                  handleSwitchVariant(index, v.maPhienBanSP)
                                }
                                className={`px-1.5 py-0.5 rounded border ${
                                  active
                                    ? "bg-brand border-brand"
                                    : "bg-surface border-line"
                                }`}
                              >
                                <Text
                                  className={`text-[10px] ${
                                    active
                                      ? "text-ink-inverse font-semibold"
                                      : "text-ink-2"
                                  }`}
                                >
                                  {v.romLabel || "Tiêu chuẩn"}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>

              {/* Spec Sections */}
              {SPEC_SECTIONS.map((section) => {
                const isCollapsed = Boolean(collapsedSections[section.key]);
                return (
                  <View
                    key={section.key}
                    className="bg-surface border border-line rounded-2xl overflow-hidden"
                  >
                    <Pressable
                      onPress={() => toggleSection(section.key)}
                      className="flex-row items-center gap-2 px-3.5 py-3 bg-surface-subtle/60 border-b border-line"
                    >
                      {isCollapsed ? (
                        <ChevronDown size={16} color="#5A5D68" />
                      ) : (
                        <ChevronUp size={16} color="#5A5D68" />
                      )}
                      <Text className="text-xs font-bold text-ink uppercase tracking-wider">
                        {section.title}
                      </Text>
                    </Pressable>

                    {!isCollapsed
                      ? section.rows.map((row, rIdx) => (
                          <View
                            key={rIdx}
                            className={`flex-row gap-2 px-3 py-3 ${
                              rIdx > 0 ? "border-t border-line/50" : ""
                            }`}
                          >
                            <View className="w-[100px] pr-2">
                              <Text className="text-xs font-medium text-ink-2">
                                {row.label}
                              </Text>
                            </View>
                            {products.map((product) => (
                              <View
                                key={`${section.key}-${rIdx}-${product.id}`}
                                style={{ width: colWidth }}
                                className="px-1"
                              >
                                <Text className="text-xs text-ink leading-relaxed">
                                  • {row.renderValue(product)}
                                </Text>
                              </View>
                            ))}
                          </View>
                        ))
                      : null}
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
