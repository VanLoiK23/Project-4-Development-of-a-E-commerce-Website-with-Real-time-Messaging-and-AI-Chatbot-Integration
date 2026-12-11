import React, { useCallback, useEffect, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { getHomeData, getRecommendations } from "@/api/home";
import {
  AbsaExplainerSection,
  AbsaHighlightsSection,
  CatalogFilterSection,
  CollectionsSection,
  ForYouSection,
  GuaranteeStrip,
  HeroSection,
  LatestPostsSection,
} from "@/components/home";
import { CustomerFooter } from "@/components/layout";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useCompare } from "@/context/CompareContext";
import { HomeData, Recommendation } from "@/types/home";

function HomeLoadingFallback() {
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.floor((screenWidth - 32 - 10) / 2);

  return (
    <View className="px-4 py-4 gap-5">
      <Skeleton className="w-full h-40 rounded-2xl" />

      <View className="gap-3">
        <Skeleton className="h-6 w-44 rounded-md" />
        <View className="flex-row flex-wrap gap-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <View
              key={i}
              style={{ width: cardWidth }}
              className="bg-surface p-3 rounded-xl border border-line gap-2.5"
            >
              <Skeleton className="aspect-square w-full rounded-lg" />
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const EMPTY_RECS: Recommendation[] = [];

export default function HomeScreen() {
  const params = useLocalSearchParams<{ profile?: string; state?: string }>();
  const profile: "ready" | "cold" =
    params?.profile === "cold" ? "cold" : "ready";
  const stateParam: "loading" | "error" | "default" =
    params?.state === "loading" || params?.state === "error"
      ? params.state
      : "default";

  const [homeData, setHomeData] = useState<HomeData | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const { auth, isAppLoading } = useAuth();
  const { items: compareItems, isCollapsed: compareCollapsed } = useCompare();

  const isEligibleForRecs =
    !isAppLoading &&
    auth.isAuthenticated &&
    auth.user?.role?.toUpperCase() !== "ADMIN";

  const compareBottomPadding =
    compareItems.length > 0 ? (compareCollapsed ? 64 : 184) : 0;

  const loadHome = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const [homeRes, recRes] = await Promise.all([
          getHomeData({ state: stateParam, profile }),
          isEligibleForRecs
            ? getRecommendations({ state: stateParam, profile })
            : Promise.resolve({ ok: true as const, data: [] as Recommendation[] }),
        ]);

        if (!homeRes.ok) {
          setErrorMessage(homeRes.error);
          setHomeData(null);
        } else {
          setHomeData(homeRes.data);
          setRecommendations(recRes.ok ? recRes.data : []);
        }
      } catch (err: any) {
        setErrorMessage(
          err?.message || "Không thể tải dữ liệu trang chủ. Vui lòng thử lại."
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [stateParam, profile, isEligibleForRecs]
  );

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void loadHome(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadHome]);

  const visibleRecommendations =
    isEligibleForRecs && recommendations.length > 0
      ? recommendations
      : EMPTY_RECS;

  const handleRefresh = useCallback(() => {
    void loadHome(true);
  }, [loadHome]);

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{ flexGrow: 1, paddingBottom: compareBottomPadding }} // ép component luôn fill toàn màn hình
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor="#1E1E24"
          colors={["#1E1E24"]}
        />
      }
    >
      {isLoading || stateParam === "loading" ? (
        <HomeLoadingFallback />
      ) : errorMessage || !homeData ? (
        <View className="px-4 py-12">
          <ErrorState
            title="Không thể tải dữ liệu trang chủ"
            message={
              errorMessage ||
              "Không thể kết nối đến máy chủ. Vui lòng thử lại sau."
            }
            onRetry={() => void loadHome(false)}
          />
        </View>
      ) : (
        <View className="pb-2">
          <HeroSection slides={homeData.slides} />

          <CatalogFilterSection
            products={homeData.allProducts}
            filterOptions={homeData.filterOptions}
          />

          <ForYouSection
            recommendations={visibleRecommendations}
            profile={profile}
            skipClientFetch // Báo cho ForYouSection không tự fetch lại vì HomeScreen đã load rồi
          />

          <CollectionsSection collections={homeData.collections} />

          <AbsaHighlightsSection aspectLeaders={homeData.aspectLeaders} />

          {/* <LatestPostsSection posts={homeData.posts} /> */}
        </View>
      )}

      <AbsaExplainerSection />

      <GuaranteeStrip />

      <CustomerFooter />
    </ScrollView>
  );
}
