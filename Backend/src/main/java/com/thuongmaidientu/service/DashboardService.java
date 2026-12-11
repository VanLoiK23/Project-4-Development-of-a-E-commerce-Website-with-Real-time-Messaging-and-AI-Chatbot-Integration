package com.thuongmaidientu.service;

import java.util.List;

import com.thuongmaidientu.dto.request.DashboardPeriodRequest;
import com.thuongmaidientu.dto.request.DashboardTopProductsRequest;
import com.thuongmaidientu.dto.request.DashboardTrendRequest;
import com.thuongmaidientu.dto.response.AbsaOverviewResponse;
import com.thuongmaidientu.dto.response.DashboardAlertsResponse;
import com.thuongmaidientu.dto.response.DashboardKpisResponse;
import com.thuongmaidientu.dto.response.RecentOrderResponse;
import com.thuongmaidientu.dto.response.RevenueTrendResponse;
import com.thuongmaidientu.dto.response.TopProductResponse;

public interface DashboardService {

    /** period: TODAY | 7D | 30D | CUSTOM (mặc định TODAY). */
    DashboardKpisResponse getKpis(DashboardPeriodRequest request);

    /** lowStockThreshold mặc định 5, hợp lệ 0..1000. */
    DashboardAlertsResponse getAlerts(Integer lowStockThreshold);

    /** period: 7D | 30D | CUSTOM (mặc định 7D); groupBy: DAY | WEEK (mặc định DAY). */
    RevenueTrendResponse getRevenueTrend(DashboardTrendRequest request);

    /** period: 7D | 30D | CUSTOM (mặc định 7D). */
    AbsaOverviewResponse getAbsaOverview(DashboardPeriodRequest request);

    /** period: TODAY | 7D | 30D | CUSTOM (mặc định 7D); limit mặc định 5, tối đa 20. */
    List<TopProductResponse> getTopProducts(DashboardTopProductsRequest request);

    /** limit mặc định 5, tối đa 20. */
    List<RecentOrderResponse> getRecentOrders(Integer limit);
}
