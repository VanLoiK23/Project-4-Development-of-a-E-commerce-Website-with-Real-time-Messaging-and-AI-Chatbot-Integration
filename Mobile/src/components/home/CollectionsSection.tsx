import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Product } from "@/types/product";

export interface CollectionsSectionProps {
  collections: {
    flagship: Product[];
    upperMid: Product[];
    mid: Product[];
    gaming: Product[];
  };
  className?: string;
}

type TabKey = "flagship" | "upperMid" | "mid" | "gaming";

const TABS: Array<{ key: TabKey; label: string; description: string }> = [
  {
    key: "flagship",
    label: "Flagship cao cấp",
    description: "Công nghệ tiên phong và hoàn thiện tinh tế nhất",
  },
  {
    key: "upperMid",
    label: "Cận cao cấp",
    description: "Trải nghiệm tiệm cận flagship với mức giá tối ưu",
  },
  {
    key: "mid",
    label: "Tầm trung thực dụng",
    description: "Pin bền, hiệu năng đủ đầy và camera xuất sắc",
  },
  {
    key: "gaming",
    label: "Gaming chuyên sâu",
    description: "Tần số quét cao và tản nhiệt buồng hơi vượt trội",
  },
];

export function CollectionsSection({
  collections,
  className = "",
}: CollectionsSectionProps) {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<TabKey>("flagship");

  const currentProducts = collections[activeTab]?.slice(0, 4) || [];
  const currentTabMeta = TABS.find((t) => t.key === activeTab)!;

  const cardWidth = Math.floor((screenWidth - 32 - 24 - 10) / 2);

  return (
    <View className={`px-4 py-2 ${className}`}>
      <View className="bg-surface rounded-2xl border border-line/70 p-3 gap-3">
        {/* Heading */}
        <View className="pb-2 border-b border-line gap-1">
          <Text className="text-lg font-bold tracking-tight text-ink">
            Bộ sưu tập nổi bật
          </Text>
          <Text className="text-xs text-ink-2">
            {currentTabMeta.description}
          </Text>
        </View>

        {/* Horizontal Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                className={`px-3.5 py-2 rounded-lg border ${
                  active
                    ? "bg-brand border-brand"
                    : "bg-surface border-line active:bg-surface-subtle"
                }`}
              >
                <Text
                  className={`text-xs ${
                    active
                      ? "text-ink-inverse font-semibold"
                      : "text-ink-2 font-medium"
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 2-Column Product Grid */}
        {currentProducts.length > 0 ? (
          <View className="flex-row flex-wrap gap-2.5">
            {currentProducts.map((product) => (
              <View key={product.id} style={{ width: cardWidth }}>
                <ProductCard product={product} className="flex-1" />
              </View>
            ))}
          </View>
        ) : (
          <EmptyState
            title="Chưa có sản phẩm trong bộ sưu tập này"
            description="Hãy khám phá các bộ sưu tập khác hoặc xem toàn bộ danh mục."
          />
        )}

        {/* View More */}
        <View className="items-center pt-1">
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/products" as any,
                params: { collection: activeTab },
              })
            }
            accessibilityRole="button"
            className="flex-row items-center gap-2 px-4 py-2.5 rounded-xl border border-line bg-surface active:bg-surface-subtle"
          >
            <Text className="text-xs font-semibold text-ink">
              Xem thêm điện thoại trong mục {currentTabMeta.label}
            </Text>
            <ArrowRight size={15} color="#1E1E24" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
