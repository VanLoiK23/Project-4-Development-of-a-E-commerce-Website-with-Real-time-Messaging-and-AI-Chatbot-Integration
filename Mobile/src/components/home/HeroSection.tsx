import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowRight, Smartphone } from "lucide-react-native";
import { resolveMediaUrl } from "@/lib/media";
import { SlideItem } from "@/types/home";

export type { SlideItem };

interface BannerSlide {
  id: string;
  sortOrder: number;
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkHref: string;
  isActive: boolean;
}

const HERO_SLIDES: BannerSlide[] = [
  {
    id: "banner-1",
    sortOrder: 1,
    title: "iPhone 16 Pro – Chụp ảnh vô đối",
    subtitle: "Camera 48MP, chip A18 Pro siêu mạnh",
    imageUrl: "",
    linkHref: "/products?brand=Apple",
    isActive: true,
  },
  {
    id: "banner-2",
    sortOrder: 2,
    title: "Samsung Galaxy S25 Ultra – Màn hình 2K siêu nét",
    subtitle: "S Pen thế hệ mới, pin 5000mAh suốt ngày",
    imageUrl: "",
    linkHref: "/products?brand=Samsung",
    isActive: true,
  },
  {
    id: "banner-3",
    sortOrder: 3,
    title: "OPPO Find X8 Pro – Hasselblad Camera System",
    subtitle: "Zoom quang học 6x, chống rung OIS tiên tiến",
    imageUrl: "",
    linkHref: "/products?brand=OPPO",
    isActive: true,
  },
  {
    id: "banner-4",
    sortOrder: 4,
    title: "Xiaomi 15 Ultra – Leica Summilux Lens",
    subtitle: "Chip Snapdragon 8 Elite, sạc 90W siêu tốc",
    imageUrl: "",
    linkHref: "/products?brand=Xiaomi",
    isActive: true,
  },
  {
    id: "banner-5",
    sortOrder: 5,
    title: "ASUS ROG Phone 9 – Gaming đỉnh cao",
    subtitle: "165Hz AMOLED, hệ thống tản nhiệt buồng hơi",
    imageUrl: "",
    linkHref: "/products?category=gaming",
    isActive: true,
  },
  {
    id: "banner-6",
    sortOrder: 6,
    title: "Google Pixel 9 Pro – AI Camera thần kỳ",
    subtitle: "Magic Eraser, Best Take, Gemini AI tích hợp",
    imageUrl: "",
    linkHref: "/products?brand=Google",
    isActive: true,
  },
];

const ACTIVE_SLIDES = HERO_SLIDES.filter((s) => s.isActive).sort(
  (a, b) => a.sortOrder - b.sortOrder
);

const PALETTES: [string, string][] = [
  ["#1e3a5f", "#2563eb"],
  ["#1a3344", "#0ea5e9"],
  ["#2d1b4e", "#7c3aed"],
  ["#1f3328", "#16a34a"],
  ["#3b1a1a", "#dc2626"],
  ["#1a1a3b", "#4f46e5"],
];

const SLIDE_INTERVAL_MS = 4000;
const HORIZONTAL_PADDING = 16;

function parseLinkHref(href: string): {
  pathname: string;
  params: Record<string, string>;
} {
  const [rawPath, rawQuery] = href.split("?");
  const params: Record<string, string> = {};

  if (rawQuery) {
    rawQuery.split("&").forEach((pair) => {
      const [k, v] = pair.split("=");
      if (k) {
        params[decodeURIComponent(k)] = decodeURIComponent(v || "");
      }
    });
  }

  return {
    pathname: rawPath || "/products",
    params,
  };
}

function BannerFallback({ slide }: { slide: BannerSlide }) {
  const colors = PALETTES[(slide.sortOrder - 1) % PALETTES.length];

  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      className="w-full h-full p-4 justify-between relative overflow-hidden"
    >
      <View className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10" />
      <View className="absolute right-6 -bottom-10 w-28 h-28 rounded-full bg-white/5" />

      <View className="flex-row items-center justify-between">
        <View className="px-2.5 py-1 rounded-full bg-white/20">
          <Text className="text-[10px] font-bold tracking-wider text-white">
            KHUYẾN MÃI HOT
          </Text>
        </View>
        <View className="w-8 h-8 rounded-lg bg-white/15 items-center justify-center">
          <Smartphone size={16} color="#FFFFFF" />
        </View>
      </View>

      <View className="my-1 pr-4">
        <Text
          numberOfLines={2}
          className="text-white font-extrabold text-base leading-snug"
        >
          {slide.title}
        </Text>
        {slide.subtitle ? (
          <Text
            numberOfLines={1}
            className="text-white/80 text-xs mt-1 leading-tight"
          >
            {slide.subtitle}
          </Text>
        ) : null}
      </View>

      <View className="self-start flex-row items-center gap-1 px-3 py-1.5 rounded-lg bg-white/25 border border-white/40">
        <Text className="text-white font-bold text-xs">Xem ngay</Text>
        <ArrowRight size={13} color="#FFFFFF" />
      </View>
    </LinearGradient>
  );
}

function BannerCard({
  slide,
  width,
  height,
  onPress,
}: {
  slide: BannerSlide;
  width: number;
  height: number;
  onPress: (href: string) => void;
}) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(slide.imageUrl) && !imgError;

  return (
    <Pressable
      onPress={() => onPress(slide.linkHref)}
      accessibilityRole="button"
      accessibilityLabel={slide.title}
      style={{ width, height }}
      className="overflow-hidden rounded-2xl border border-line/70 bg-surface active:opacity-95"
    >
      {showImage ? (
        <>
          <Image
            source={{ uri: slide.imageUrl }}
            resizeMode="cover"
            className="w-full h-full"
            onError={() => setImgError(true)}
          />
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.65)"]}
            className="absolute inset-x-0 bottom-0 p-3.5 justify-end"
          >
            <Text
              numberOfLines={1}
              className="text-white font-bold text-sm leading-tight"
            >
              {slide.title}
            </Text>
            {slide.subtitle ? (
              <Text
                numberOfLines={1}
                className="text-white/80 text-xs mt-0.5 leading-tight"
              >
                {slide.subtitle}
              </Text>
            ) : null}
          </LinearGradient>
        </>
      ) : (
        <BannerFallback slide={slide} />
      )}
    </Pressable>
  );
}

export interface HeroSectionProps {
  slides?: SlideItem[];
}

export function HeroSection({ slides: propSlides }: HeroSectionProps = {}) {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const flatListRef = useRef<FlatList<BannerSlide>>(null);

  const cardWidth = Math.max(screenWidth - HORIZONTAL_PADDING * 2, 280);
  const cardHeight = Math.round((cardWidth * 9) / 18);
  const itemStride = cardWidth + 12;

  const slides = useMemo(() => {
    if (propSlides && propSlides.length > 0) {
      const valid = propSlides.filter(
        (s) => s.status !== 0 && s.trash !== "disable"
      );
      if (valid.length > 0) {
        return valid.map((s, idx) => ({
          id: String(s.id),
          sortOrder: idx + 1,
          title: s.title || `Khuyến mãi đặc biệt #${s.id}`,
          subtitle: s.subtitle || "Khám phá ngay ưu đãi công nghệ tốt nhất",
          imageUrl: resolveMediaUrl(s.image, "/images/banners"),
          linkHref: s.linkHref || "/products",
          isActive: true,
        }));
      }
    }
    return ACTIVE_SLIDES;
  }, [propSlides]);

  const [index, setIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const scrollToIndex = useCallback(
    (targetIdx: number, animated = true) => {
      if (slides.length === 0) return;
      const normalized =
        ((targetIdx % slides.length) + slides.length) % slides.length;
      setIndex(normalized);
      flatListRef.current?.scrollToOffset({
        offset: normalized * itemStride,
        animated,
      });
    },
    [slides.length, itemStride]
  );

  useEffect(() => {
    if (isDragging || slides.length <= 1) return;
    const timer = setInterval(() => {
      scrollToIndex(index + 1, true);
    }, SLIDE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [index, isDragging, slides.length, scrollToIndex]);

  const handleMomentumScrollEnd = (
    e: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const nextIdx = Math.round(offsetX / itemStride);
    const bounded = Math.max(0, Math.min(nextIdx, slides.length - 1));
    setIndex(bounded);
    setIsDragging(false);
  };

  const handleBannerPress = (href: string) => {
    const { pathname, params } = parseLinkHref(href);
    router.push({ pathname: pathname as any, params });
  };

  return (
    <View className="py-3">
      <FlatList
        ref={flatListRef}
        data={slides}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={itemStride}
        snapToAlignment="start"
        contentContainerStyle={{ paddingHorizontal: HORIZONTAL_PADDING }}
        ItemSeparatorComponent={() => <View className="w-3" />}
        onScrollBeginDrag={() => setIsDragging(true)}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_, i) => ({
          length: itemStride,
          offset: itemStride * i,
          index: i,
        })}
        renderItem={({ item }) => (
          <BannerCard
            slide={item}
            width={cardWidth}
            height={Math.max(cardHeight, 156)}
            onPress={handleBannerPress}
          />
        )}
      />

      <View className="flex-row items-center justify-center gap-1.5 mt-2.5">
        {slides.map((s, i) => (
          <Pressable
            key={s.id}
            onPress={() => scrollToIndex(i, true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Banner ${i + 1}: ${s.title}`}
            className={`h-1.5 rounded-full ${
              i === index ? "w-5 bg-brand" : "w-1.5 bg-line"
            }`}
          />
        ))}
      </View>
    </View>
  );
}
