package com.thuongmaidientu.api.admin;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.request.DashboardPeriodRequest;
import com.thuongmaidientu.dto.request.DashboardTopProductsRequest;
import com.thuongmaidientu.dto.request.DashboardTrendRequest;
import com.thuongmaidientu.dto.response.AbsaOverviewResponse;
import com.thuongmaidientu.dto.response.DashboardAlertsResponse;
import com.thuongmaidientu.dto.response.DashboardKpisResponse;
import com.thuongmaidientu.dto.response.RecentOrderResponse;
import com.thuongmaidientu.dto.response.RevenueTrendResponse;
import com.thuongmaidientu.dto.response.TopProductResponse;
import com.thuongmaidientu.service.DashboardService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminDashboardController {

    private final DashboardService dashboardService;

    /** period = TODAY | 7D | 30D | CUSTOM (mặc định TODAY), CUSTOM cần fromDate + toDate. */
    @GetMapping("/kpis")
    public DashboardKpisResponse getKpis(DashboardPeriodRequest request) {
        return dashboardService.getKpis(request);
    }

    /** Nhẹ, phù hợp poll định kỳ. */
    @GetMapping("/alerts")
    public DashboardAlertsResponse getAlerts(@RequestParam(required = false) Integer lowStockThreshold) {
        return dashboardService.getAlerts(lowStockThreshold);
    }

    /** period = 7D | 30D | CUSTOM (mặc định 7D); groupBy = DAY | WEEK (mặc định DAY). */
    @GetMapping("/revenue-trend")
    public RevenueTrendResponse getRevenueTrend(DashboardTrendRequest request) {
        return dashboardService.getRevenueTrend(request);
    }

    /** period = 7D | 30D | CUSTOM (mặc định 7D). */
    @GetMapping("/absa-overview")
    public AbsaOverviewResponse getAbsaOverview(DashboardPeriodRequest request) {
        return dashboardService.getAbsaOverview(request);
    }

    /** period = TODAY | 7D | 30D | CUSTOM (mặc định 7D); limit mặc định 5, tối đa 20. */
    @GetMapping("/top-products")
    public List<TopProductResponse> getTopProducts(DashboardTopProductsRequest request) {
        return dashboardService.getTopProducts(request);
    }

    /** limit mặc định 5, tối đa 20. */
    @GetMapping("/recent-orders")
    public List<RecentOrderResponse> getRecentOrders(@RequestParam(required = false) Integer limit) {
        return dashboardService.getRecentOrders(limit);
    }
}
