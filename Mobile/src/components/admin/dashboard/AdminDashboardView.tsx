import React, { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { ShieldAlert } from "lucide-react-native";
import {
  getDashboardAbsaOverviewApi,
  getDashboardKpisApi,
  getDashboardRecentOrdersApi,
  getDashboardRevenueTrendApi,
  getDashboardTopProductsApi,
} from "@/api/admin-dashboard";
import { useAuth } from "@/context/AuthContext";
import { useDashboardQuery } from "@/hooks/use-dashboard-query";
import { isActiveAdminUser } from "@/lib/auth-redirect";
import type {
  DashboardPeriod,
  DashboardRangePeriod,
  TrendGroupBy,
} from "@/types/admin-dashboard";
import { DashboardAbsaOverview } from "./DashboardAbsaOverview";
import { DashboardAlertsBar } from "./DashboardAlertsBar";
import { DashboardFilterBar } from "./DashboardFilterBar";
import { DashboardKpiGrid } from "./DashboardKpiGrid";
import { DashboardRecentOrders } from "./DashboardRecentOrders";
import { DashboardRevenueTrend } from "./DashboardRevenueTrend";
import { DashboardTopProducts } from "./DashboardTopProducts";
import { useCustomRangeState } from "./DashboardShared";
import { defaultCustomRange } from "./dashboard-utils";

function formatNowTime(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function AdminDashboardView() {
  const { auth, isAppLoading } = useAuth();
  const isAdmin = auth.isAuthenticated && isActiveAdminUser(auth.user);
  const enabled = !isAppLoading && isAdmin;

  const [refreshSignal, setRefreshSignal] = useState(0);
  const [pulling, setPulling] = useState(false);
  const [lastUpdatedText, setLastUpdatedText] = useState<string | null>(null);

  /* ----- Bộ lọc toàn cục (KPIs) ----- */
  const [globalPeriod, setGlobalPeriod] = useState<DashboardPeriod>("TODAY");
  const globalRange = useCustomRangeState(defaultCustomRange());

  /* ----- Bộ lọc cục bộ từng khối ----- */
  const [trendPeriod, setTrendPeriod] = useState<DashboardRangePeriod>("7D");
  const [trendGroupBy, setTrendGroupBy] = useState<TrendGroupBy>("DAY");
  const trendRange = useCustomRangeState(defaultCustomRange());

  const [absaPeriod, setAbsaPeriod] = useState<DashboardRangePeriod>("7D");
  const absaRange = useCustomRangeState(defaultCustomRange());

  const [topPeriod, setTopPeriod] = useState<DashboardPeriod>("7D");
  const [topLimit, setTopLimit] = useState<number>(5);
  const topRange = useCustomRangeState(defaultCustomRange());

  const [recentLimit, setRecentLimit] = useState<number>(5);

  /* ----- 5 truy vấn độc lập (alerts nằm trong DashboardAlertsBar) ----- */
  const kpis = useDashboardQuery(
    () =>
      getDashboardKpisApi({
        period: globalPeriod,
        ...(globalPeriod === "CUSTOM" ? globalRange.applied : {}),
      }),
    [globalPeriod, globalRange.applied],
    { enabled, refreshSignal }
  );

  const trend = useDashboardQuery(
    () =>
      getDashboardRevenueTrendApi({
        period: trendPeriod,
        groupBy: trendGroupBy,
        ...(trendPeriod === "CUSTOM" ? trendRange.applied : {}),
      }),
    [trendPeriod, trendGroupBy, trendRange.applied],
    { enabled, refreshSignal }
  );

  const absa = useDashboardQuery(
    () =>
      getDashboardAbsaOverviewApi({
        period: absaPeriod,
        ...(absaPeriod === "CUSTOM" ? absaRange.applied : {}),
      }),
    [absaPeriod, absaRange.applied],
    { enabled, refreshSignal }
  );

  const top = useDashboardQuery(
    () =>
      getDashboardTopProductsApi({
        period: topPeriod,
        limit: topLimit,
        ...(topPeriod === "CUSTOM" ? topRange.applied : {}),
      }),
    [topPeriod, topLimit, topRange.applied],
    { enabled, refreshSignal }
  );

  const recent = useDashboardQuery(
    () => getDashboardRecentOrdersApi(recentLimit),
    [recentLimit],
    { enabled, refreshSignal }
  );

  const anyLoading =
    kpis.loading || trend.loading || absa.loading || top.loading || recent.loading;

  // Ghi nhận thời điểm cập nhật khi có dữ liệu mới.
  useEffect(() => {
    if (kpis.data || trend.data || absa.data || top.data || recent.data) {
      setLastUpdatedText(formatNowTime());
    }
  }, [kpis.data, trend.data, absa.data, top.data, recent.data]);

  // Tắt spinner kéo-để-làm-mới khi tất cả khối đã xong.
  useEffect(() => {
    if (pulling && !anyLoading) setPulling(false);
  }, [pulling, anyLoading]);

  const refreshAll = useCallback(() => setRefreshSignal((s) => s + 1), []);
  const onPull = useCallback(() => {
    setPulling(true);
    setRefreshSignal((s) => s + 1);
  }, []);

  /* ----- Handlers bộ lọc toàn cục: đồng bộ giống bản Web ----- */
  const handleSelectGlobalPeriod = (next: DashboardPeriod) => {
    setGlobalPeriod(next);
    globalRange.clearError();
    if (next === "CUSTOM") return;
    setTopPeriod(next);
    const rangeFallback: DashboardRangePeriod = next === "TODAY" ? "7D" : next;
    setTrendPeriod(rangeFallback);
    setAbsaPeriod(rangeFallback);
  };

  const handleApplyGlobalCustom = () => {
    if (!globalRange.apply()) return;
    const range = { fromDate: globalRange.draftFrom, toDate: globalRange.draftTo };
    trendRange.sync(range);
    absaRange.sync(range);
    topRange.sync(range);
    setTrendPeriod("CUSTOM");
    setAbsaPeriod("CUSTOM");
    setTopPeriod("CUSTOM");
  };

  if (!isAppLoading && !isAdmin) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-6">
        <View className="items-center gap-3 rounded-2xl border border-warn/30 bg-warn-soft p-5">
          <ShieldAlert size={28} color="#B45309" />
          <Text className="text-center text-sm font-bold text-ink">
            Yêu cầu quyền Quản trị viên (ADMIN)
          </Text>
          <Text className="text-center text-xs text-ink-2">
            Vui lòng đăng nhập bằng tài khoản ADMIN để xem tổng quan kinh doanh.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 16 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={pulling} onRefresh={onPull} tintColor="#1E1E24" />
      }
    >
      <DashboardFilterBar
        period={globalPeriod}
        draftFromDate={globalRange.draftFrom}
        draftToDate={globalRange.draftTo}
        appliedFromDate={kpis.data?.fromDate}
        appliedToDate={kpis.data?.toDate}
        dateError={globalRange.error}
        isRefreshing={anyLoading}
        lastUpdatedText={lastUpdatedText}
        onSelectPeriod={handleSelectGlobalPeriod}
        onDraftFromDateChange={globalRange.setDraftFrom}
        onDraftToDateChange={globalRange.setDraftTo}
        onApplyCustomRange={handleApplyGlobalCustom}
        onRefreshAll={refreshAll}
      />

      <DashboardKpiGrid
        data={kpis.data}
        loading={isAppLoading || kpis.loading}
        error={kpis.error}
        onRetry={kpis.reload}
      />

      <DashboardAlertsBar enabled={enabled} refreshSignal={refreshSignal} />

      <DashboardRevenueTrend
        data={trend.data}
        loading={isAppLoading || trend.loading}
        error={trend.error}
        period={trendPeriod}
        groupBy={trendGroupBy}
        customFromDate={trendRange.draftFrom}
        customToDate={trendRange.draftTo}
        customDateError={trendRange.error}
        onPeriodChange={(p) => {
          setTrendPeriod(p);
          trendRange.clearError();
        }}
        onGroupByChange={setTrendGroupBy}
        onCustomFromDateChange={trendRange.setDraftFrom}
        onCustomToDateChange={trendRange.setDraftTo}
        onApplyCustomRange={() => void trendRange.apply()}
        onRetry={trend.reload}
      />

      <DashboardAbsaOverview
        data={absa.data}
        loading={isAppLoading || absa.loading}
        error={absa.error}
        period={absaPeriod}
        customFromDate={absaRange.draftFrom}
        customToDate={absaRange.draftTo}
        customDateError={absaRange.error}
        onPeriodChange={(p) => {
          setAbsaPeriod(p);
          absaRange.clearError();
        }}
        onCustomFromDateChange={absaRange.setDraftFrom}
        onCustomToDateChange={absaRange.setDraftTo}
        onApplyCustomRange={() => void absaRange.apply()}
        onRetry={absa.reload}
      />

      <DashboardTopProducts
        data={top.data ?? []}
        loading={isAppLoading || top.loading}
        error={top.error}
        period={topPeriod}
        limit={topLimit}
        customFromDate={topRange.draftFrom}
        customToDate={topRange.draftTo}
        customDateError={topRange.error}
        onPeriodChange={(p) => {
          setTopPeriod(p);
          topRange.clearError();
        }}
        onLimitChange={setTopLimit}
        onCustomFromDateChange={topRange.setDraftFrom}
        onCustomToDateChange={topRange.setDraftTo}
        onApplyCustomRange={() => void topRange.apply()}
        onRetry={top.reload}
      />

      <DashboardRecentOrders
        data={recent.data ?? []}
        loading={isAppLoading || recent.loading}
        error={recent.error}
        limit={recentLimit}
        onLimitChange={setRecentLimit}
        onRetry={recent.reload}
      />
    </ScrollView>
  );
}
