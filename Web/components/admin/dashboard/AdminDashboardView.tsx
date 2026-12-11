"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import {
  getDashboardAbsaOverviewApi,
  getDashboardKpisApi,
  getDashboardRecentOrdersApi,
  getDashboardRevenueTrendApi,
  getDashboardTopProductsApi,
} from "@/api/admin-dashboard";
import { DashboardAbsaOverview } from "@/components/admin/dashboard/DashboardAbsaOverview";
import { DashboardAlertsBar } from "@/components/admin/dashboard/DashboardAlertsBar";
import { DashboardFilterBar } from "@/components/admin/dashboard/DashboardFilterBar";
import { DashboardKpiGrid } from "@/components/admin/dashboard/DashboardKpiGrid";
import { DashboardRecentOrders } from "@/components/admin/dashboard/DashboardRecentOrders";
import { DashboardRevenueTrend } from "@/components/admin/dashboard/DashboardRevenueTrend";
import { DashboardTopProducts } from "@/components/admin/dashboard/DashboardTopProducts";
import {
  getDaysAgoIso,
  getTodayIso,
  validateCustomDateRange,
} from "@/components/admin/dashboard/dashboard-utils";
import { Alert } from "@/components/ui/Alert";
import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/context/AuthContext";
import type {
  AbsaOverviewResponse,
  DashboardKpisResponse,
  DashboardPeriod,
  DashboardRangePeriod,
  RecentOrderResponse,
  RevenueTrendResponse,
  TopProductResponse,
  TrendGroupBy,
} from "@/types/admin-dashboard";

function formatNowTime(): string {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date());
}

export function AdminDashboardView() {
  const { auth, isAppLoading } = useAuth();
  const isAdmin =
    auth.isAuthenticated && auth.user?.role?.toLowerCase() === "admin";

  const [globalPeriod, setGlobalPeriod] = useState<DashboardPeriod>("TODAY");
  const [globalDraftFrom, setGlobalDraftFrom] = useState<string>(() =>
    getDaysAgoIso(6)
  );
  const [globalDraftTo, setGlobalDraftTo] = useState<string>(() =>
    getTodayIso()
  );
  const [globalAppliedCustom, setGlobalAppliedCustom] = useState<{
    fromDate: string;
    toDate: string;
  }>(() => ({
    fromDate: getDaysAgoIso(6),
    toDate: getTodayIso(),
  }));
  const [globalDateError, setGlobalDateError] = useState<string | null>(null);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [lastUpdatedText, setLastUpdatedText] = useState<string | null>(null);

  // KPIs state
  const [kpisRetry, setKpisRetry] = useState(0);
  const [kpisData, setKpisData] = useState<DashboardKpisResponse | null>(null);
  const [kpisError, setKpisError] = useState<string | null>(null);
  const [kpisSettledKey, setKpisSettledKey] = useState("");
  const kpisQueryKey = `${globalPeriod}|${globalAppliedCustom.fromDate}|${globalAppliedCustom.toDate}|${refreshSignal}|${kpisRetry}`;
  const kpisLoading =
    !isAppLoading && isAdmin && kpisSettledKey !== kpisQueryKey;

  const [trendPeriod, setTrendPeriod] = useState<DashboardRangePeriod>("7D");
  const [trendGroupBy, setTrendGroupBy] = useState<TrendGroupBy>("DAY");
  const [trendDraftFrom, setTrendDraftFrom] = useState<string>(() =>
    getDaysAgoIso(6)
  );
  const [trendDraftTo, setTrendDraftTo] = useState<string>(() => getTodayIso());
  const [trendAppliedCustom, setTrendAppliedCustom] = useState<{
    fromDate: string;
    toDate: string;
  }>(() => ({
    fromDate: getDaysAgoIso(6),
    toDate: getTodayIso(),
  }));
  const [trendDateError, setTrendDateError] = useState<string | null>(null);
  const [trendRetry, setTrendRetry] = useState(0);
  const [trendData, setTrendData] = useState<RevenueTrendResponse | null>(null);
  const [trendError, setTrendError] = useState<string | null>(null);
  const [trendSettledKey, setTrendSettledKey] = useState("");
  const trendQueryKey = `${trendPeriod}|${trendGroupBy}|${trendAppliedCustom.fromDate}|${trendAppliedCustom.toDate}|${refreshSignal}|${trendRetry}`;
  const trendLoading =
    !isAppLoading && isAdmin && trendSettledKey !== trendQueryKey;

  const [absaPeriod, setAbsaPeriod] = useState<DashboardRangePeriod>("7D");
  const [absaDraftFrom, setAbsaDraftFrom] = useState<string>(() =>
    getDaysAgoIso(6)
  );
  const [absaDraftTo, setAbsaDraftTo] = useState<string>(() => getTodayIso());
  const [absaAppliedCustom, setAbsaAppliedCustom] = useState<{
    fromDate: string;
    toDate: string;
  }>(() => ({
    fromDate: getDaysAgoIso(6),
    toDate: getTodayIso(),
  }));
  const [absaDateError, setAbsaDateError] = useState<string | null>(null);
  const [absaRetry, setAbsaRetry] = useState(0);
  const [absaData, setAbsaData] = useState<AbsaOverviewResponse | null>(null);
  const [absaError, setAbsaError] = useState<string | null>(null);
  const [absaSettledKey, setAbsaSettledKey] = useState("");
  const absaQueryKey = `${absaPeriod}|${absaAppliedCustom.fromDate}|${absaAppliedCustom.toDate}|${refreshSignal}|${absaRetry}`;
  const absaLoading =
    !isAppLoading && isAdmin && absaSettledKey !== absaQueryKey;

  const [topPeriod, setTopPeriod] = useState<DashboardPeriod>("7D");
  const [topLimit, setTopLimit] = useState<number>(5);
  const [topDraftFrom, setTopDraftFrom] = useState<string>(() =>
    getDaysAgoIso(6)
  );
  const [topDraftTo, setTopDraftTo] = useState<string>(() => getTodayIso());
  const [topAppliedCustom, setTopAppliedCustom] = useState<{
    fromDate: string;
    toDate: string;
  }>(() => ({
    fromDate: getDaysAgoIso(6),
    toDate: getTodayIso(),
  }));
  const [topDateError, setTopDateError] = useState<string | null>(null);
  const [topRetry, setTopRetry] = useState(0);
  const [topData, setTopData] = useState<TopProductResponse[]>([]);
  const [topError, setTopError] = useState<string | null>(null);
  const [topSettledKey, setTopSettledKey] = useState("");
  const topQueryKey = `${topPeriod}|${topLimit}|${topAppliedCustom.fromDate}|${topAppliedCustom.toDate}|${refreshSignal}|${topRetry}`;
  const topLoading = !isAppLoading && isAdmin && topSettledKey !== topQueryKey;

  // Recent Orders state
  const [recentLimit, setRecentLimit] = useState<number>(5);
  const [recentRetry, setRecentRetry] = useState(0);
  const [recentData, setRecentData] = useState<RecentOrderResponse[]>([]);
  const [recentError, setRecentError] = useState<string | null>(null);
  const [recentSettledKey, setRecentSettledKey] = useState("");
  const recentQueryKey = `${recentLimit}|${refreshSignal}|${recentRetry}`;
  const recentLoading =
    !isAppLoading && isAdmin && recentSettledKey !== recentQueryKey;

  const markUpdatedNow = useCallback(() => {
    setLastUpdatedText(formatNowTime());
  }, []);

  // 1. KPIs effect
  useEffect(() => {
    if (isAppLoading || !isAdmin) return;
    let cancelled = false;

    async function run() {
      const res = await getDashboardKpisApi({
        period: globalPeriod,
        ...(globalPeriod === "CUSTOM" ? globalAppliedCustom : {}),
      });
      if (cancelled) return;
      if (res.ok) {
        setKpisData(res.data);
        setKpisError(null);
        markUpdatedNow();
      } else {
        setKpisError(res.error);
      }
      setKpisSettledKey(kpisQueryKey);
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    isAdmin,
    globalPeriod,
    globalAppliedCustom,
    kpisQueryKey,
    markUpdatedNow,
  ]);

  // 2. Revenue Trend effect
  useEffect(() => {
    if (isAppLoading || !isAdmin) return;
    let cancelled = false;

    async function run() {
      const res = await getDashboardRevenueTrendApi({
        period: trendPeriod,
        groupBy: trendGroupBy,
        ...(trendPeriod === "CUSTOM" ? trendAppliedCustom : {}),
      });
      if (cancelled) return;
      if (res.ok) {
        setTrendData(res.data);
        setTrendError(null);
        markUpdatedNow();
      } else {
        setTrendError(res.error);
      }
      setTrendSettledKey(trendQueryKey);
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    isAdmin,
    trendPeriod,
    trendGroupBy,
    trendAppliedCustom,
    trendQueryKey,
    markUpdatedNow,
  ]);

  // 3. ABSA Overview effect
  useEffect(() => {
    if (isAppLoading || !isAdmin) return;
    let cancelled = false;

    async function run() {
      const res = await getDashboardAbsaOverviewApi({
        period: absaPeriod,
        ...(absaPeriod === "CUSTOM" ? absaAppliedCustom : {}),
      });
      if (cancelled) return;
      if (res.ok) {
        setAbsaData(res.data);
        setAbsaError(null);
        markUpdatedNow();
      } else {
        setAbsaError(res.error);
      }
      setAbsaSettledKey(absaQueryKey);
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    isAdmin,
    absaPeriod,
    absaAppliedCustom,
    absaQueryKey,
    markUpdatedNow,
  ]);

  // 4. Top Products effect
  useEffect(() => {
    if (isAppLoading || !isAdmin) return;
    let cancelled = false;

    async function run() {
      const res = await getDashboardTopProductsApi({
        period: topPeriod,
        limit: topLimit,
        ...(topPeriod === "CUSTOM" ? topAppliedCustom : {}),
      });
      if (cancelled) return;
      if (res.ok) {
        setTopData(res.data);
        setTopError(null);
        markUpdatedNow();
      } else {
        setTopError(res.error);
      }
      setTopSettledKey(topQueryKey);
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    isAppLoading,
    isAdmin,
    topPeriod,
    topLimit,
    topAppliedCustom,
    topQueryKey,
    markUpdatedNow,
  ]);

  // 5. Recent Orders effect
  useEffect(() => {
    if (isAppLoading || !isAdmin) return;
    let cancelled = false;

    async function run() {
      const res = await getDashboardRecentOrdersApi(recentLimit);
      if (cancelled) return;
      if (res.ok) {
        setRecentData(res.data);
        setRecentError(null);
        markUpdatedNow();
      } else {
        setRecentError(res.error);
      }
      setRecentSettledKey(recentQueryKey);
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [isAppLoading, isAdmin, recentLimit, recentQueryKey, markUpdatedNow]);

  // Global period selection handlers
  const handleSelectGlobalPeriod = (next: DashboardPeriod) => {
    setGlobalPeriod(next);
    setGlobalDateError(null);

    if (next === "CUSTOM") {
      return;
    }

    setTopPeriod(next);
    const rangeFallback: DashboardRangePeriod =
      next === "TODAY" ? "7D" : next;
    setTrendPeriod(rangeFallback);
    setAbsaPeriod(rangeFallback);
  };

  const handleApplyGlobalCustomRange = () => {
    const err = validateCustomDateRange(globalDraftFrom, globalDraftTo);
    if (err) {
      setGlobalDateError(err);
      return;
    }
    setGlobalDateError(null);
    const customRange = {
      fromDate: globalDraftFrom,
      toDate: globalDraftTo,
    };
    setGlobalAppliedCustom(customRange);

    setTrendDraftFrom(globalDraftFrom);
    setTrendDraftTo(globalDraftTo);
    setTrendAppliedCustom(customRange);
    setTrendDateError(null);
    setTrendPeriod("CUSTOM");

    setAbsaDraftFrom(globalDraftFrom);
    setAbsaDraftTo(globalDraftTo);
    setAbsaAppliedCustom(customRange);
    setAbsaDateError(null);
    setAbsaPeriod("CUSTOM");

    setTopDraftFrom(globalDraftFrom);
    setTopDraftTo(globalDraftTo);
    setTopAppliedCustom(customRange);
    setTopDateError(null);
    setTopPeriod("CUSTOM");
  };

  const handleRefreshAll = () => {
    setRefreshSignal((s) => s + 1);
  };

  // Local CUSTOM handlers for Trend / ABSA / Top Products
  const handleApplyTrendCustom = () => {
    const err = validateCustomDateRange(trendDraftFrom, trendDraftTo);
    if (err) {
      setTrendDateError(err);
      return;
    }
    setTrendDateError(null);
    setTrendAppliedCustom({ fromDate: trendDraftFrom, toDate: trendDraftTo });
  };

  const handleApplyAbsaCustom = () => {
    const err = validateCustomDateRange(absaDraftFrom, absaDraftTo);
    if (err) {
      setAbsaDateError(err);
      return;
    }
    setAbsaDateError(null);
    setAbsaAppliedCustom({ fromDate: absaDraftFrom, toDate: absaDraftTo });
  };

  const handleApplyTopCustom = () => {
    const err = validateCustomDateRange(topDraftFrom, topDraftTo);
    if (err) {
      setTopDateError(err);
      return;
    }
    setTopDateError(null);
    setTopAppliedCustom({ fromDate: topDraftFrom, toDate: topDraftTo });
  };

  const isAnyRefreshing =
    kpisLoading || trendLoading || absaLoading || topLoading || recentLoading;

  return (
    <div className="space-y-6">
      <DashboardFilterBar
        period={globalPeriod}
        draftFromDate={globalDraftFrom}
        draftToDate={globalDraftTo}
        appliedFromDate={kpisData?.fromDate}
        appliedToDate={kpisData?.toDate}
        dateError={globalDateError}
        isRefreshing={isAnyRefreshing}
        lastUpdatedText={lastUpdatedText}
        onSelectPeriod={handleSelectGlobalPeriod}
        onDraftFromDateChange={(val) => {
          setGlobalDraftFrom(val);
          setGlobalDateError(null);
        }}
        onDraftToDateChange={(val) => {
          setGlobalDraftTo(val);
          setGlobalDateError(null);
        }}
        onApplyCustomRange={handleApplyGlobalCustomRange}
        onRefreshAll={handleRefreshAll}
      />

      {!isAppLoading && !isAdmin && (
        <Alert variant="warn" title="Yêu cầu quyền Quản trị viên (ADMIN)">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-1.5 text-xs sm:text-sm">
              <Icon icon={ShieldAlert} size={15} />
              Các API <code className="font-mono">/api/admin/dashboard/**</code>{" "}
              yêu cầu đăng nhập tài khoản <strong>ADMIN</strong>.
            </span>
            <Link
              href="/login?next=/admin"
              className="inline-flex min-h-[36px] items-center justify-center rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-ink-inverse hover:bg-brand-hover"
            >
              Đăng nhập tài khoản Admin
            </Link>
          </div>
        </Alert>
      )}

      {(isAppLoading || isAdmin) && (
        <>
          {/* Khối 2: KPIs */}
          <DashboardKpiGrid
            data={kpisData}
            loading={isAppLoading || kpisLoading}
            error={kpisError}
            onRetry={() => setKpisRetry((r) => r + 1)}
          />

          {/* Khối 3: Việc cần xử lý ngay */}
          <DashboardAlertsBar
            enabled={!isAppLoading && isAdmin}
            refreshSignal={refreshSignal}
          />

          {/* Khối 4 & 5: Xu hướng Doanh thu & ABSA */}
          <div className="grid gap-5 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <DashboardRevenueTrend
                data={trendData}
                loading={isAppLoading || trendLoading}
                error={trendError}
                period={trendPeriod}
                groupBy={trendGroupBy}
                customFromDate={trendDraftFrom}
                customToDate={trendDraftTo}
                customDateError={trendDateError}
                onPeriodChange={(next) => {
                  setTrendPeriod(next);
                  setTrendDateError(null);
                }}
                onGroupByChange={setTrendGroupBy}
                onCustomFromDateChange={(val) => {
                  setTrendDraftFrom(val);
                  setTrendDateError(null);
                }}
                onCustomToDateChange={(val) => {
                  setTrendDraftTo(val);
                  setTrendDateError(null);
                }}
                onApplyCustomRange={handleApplyTrendCustom}
                onRetry={() => setTrendRetry((r) => r + 1)}
              />
            </div>

            <div className="xl:col-span-5">
              <DashboardAbsaOverview
                data={absaData}
                loading={isAppLoading || absaLoading}
                error={absaError}
                period={absaPeriod}
                customFromDate={absaDraftFrom}
                customToDate={absaDraftTo}
                customDateError={absaDateError}
                onPeriodChange={(next) => {
                  setAbsaPeriod(next);
                  setAbsaDateError(null);
                }}
                onCustomFromDateChange={(val) => {
                  setAbsaDraftFrom(val);
                  setAbsaDateError(null);
                }}
                onCustomToDateChange={(val) => {
                  setAbsaDraftTo(val);
                  setAbsaDateError(null);
                }}
                onApplyCustomRange={handleApplyAbsaCustom}
                onRetry={() => setAbsaRetry((r) => r + 1)}
              />
            </div>
          </div>

          {/* Khối 6: Top sản phẩm & Đơn hàng gần nhất */}
          <div className="grid gap-5 xl:grid-cols-12">
            <div className="xl:col-span-5">
              <DashboardTopProducts
                data={topData}
                loading={isAppLoading || topLoading}
                error={topError}
                period={topPeriod}
                limit={topLimit}
                customFromDate={topDraftFrom}
                customToDate={topDraftTo}
                customDateError={topDateError}
                onPeriodChange={(next) => {
                  setTopPeriod(next);
                  setTopDateError(null);
                }}
                onLimitChange={setTopLimit}
                onCustomFromDateChange={(val) => {
                  setTopDraftFrom(val);
                  setTopDateError(null);
                }}
                onCustomToDateChange={(val) => {
                  setTopDraftTo(val);
                  setTopDateError(null);
                }}
                onApplyCustomRange={handleApplyTopCustom}
                onRetry={() => setTopRetry((r) => r + 1)}
              />
            </div>

            <div className="xl:col-span-7">
              <DashboardRecentOrders
                data={recentData}
                loading={isAppLoading || recentLoading}
                error={recentError}
                limit={recentLimit}
                onLimitChange={setRecentLimit}
                onRetry={() => setRecentRetry((r) => r + 1)}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
