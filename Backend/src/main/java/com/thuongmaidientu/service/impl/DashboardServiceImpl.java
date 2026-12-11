package com.thuongmaidientu.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.dto.request.DashboardPeriodRequest;
import com.thuongmaidientu.dto.request.DashboardTopProductsRequest;
import com.thuongmaidientu.dto.request.DashboardTrendRequest;
import com.thuongmaidientu.dto.response.AbsaAspectResponse;
import com.thuongmaidientu.dto.response.AbsaFilterResponse;
import com.thuongmaidientu.dto.response.AbsaOverviewResponse;
import com.thuongmaidientu.dto.response.AbsaPainPointResponse;
import com.thuongmaidientu.dto.response.DashboardAlertsResponse;
import com.thuongmaidientu.dto.response.DashboardKpisResponse;
import com.thuongmaidientu.dto.response.OrderStatusCountResponse;
import com.thuongmaidientu.dto.response.OrderStatusRatioResponse;
import com.thuongmaidientu.dto.response.RecentOrderResponse;
import com.thuongmaidientu.dto.response.RevenueTrendPointResponse;
import com.thuongmaidientu.dto.response.RevenueTrendResponse;
import com.thuongmaidientu.dto.response.TopProductResponse;
import com.thuongmaidientu.repository.DashboardRepository;
import com.thuongmaidientu.service.DashboardService;
import com.thuongmaidientu.statusEnum.DashboardPeriod;
import com.thuongmaidientu.statusEnum.ReviewReplyStatus;
import com.thuongmaidientu.statusEnum.ReviewSentiment;
import com.thuongmaidientu.statusEnum.TrendGroupBy;
import com.thuongmaidientu.util.DashboardPeriodResolver;
import com.thuongmaidientu.util.DashboardPeriodResolver.DateRange;
import com.thuongmaidientu.util.OrderStatusMapping;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardServiceImpl implements DashboardService {

    private static final Set<DashboardPeriod> ANY_PERIOD = EnumSet.allOf(DashboardPeriod.class);
    private static final Set<DashboardPeriod> RANGE_PERIODS = EnumSet.of(DashboardPeriod.LAST_7_DAYS,
            DashboardPeriod.LAST_30_DAYS, DashboardPeriod.CUSTOM);

    private static final int DEFAULT_LOW_STOCK_THRESHOLD = 5;
    private static final int MAX_LOW_STOCK_THRESHOLD = 1000;
    private static final int DEFAULT_LIST_LIMIT = 5;
    private static final int MAX_LIST_LIMIT = 20;
    /** Khía cạnh phải có ít nhất ngần này lượt đề cập mới được xét là "điểm đau" (tránh nhiễu do mẫu nhỏ). */
    private static final int PAIN_POINT_MIN_SAMPLE = 5;
    private static final int PAIN_POINT_LIMIT = 2;

    private static final DateTimeFormatter DAY_LABEL = DateTimeFormatter.ofPattern("dd/MM");

    private static final Map<String, String> ASPECT_LABELS = Map.of(
            "SCREEN", "Màn hình",
            "PERFORMANCE", "Hiệu năng",
            "BATTERY", "Pin",
            "CAMERA", "Camera",
            "DESIGN", "Thiết kế",
            "STORAGE", "Bộ nhớ",
            "AUDIO_CONNECTIVITY", "Âm thanh & kết nối",
            "PRICE", "Giá cả",
            "SERVICE", "Dịch vụ",
            "SHIPPING", "Vận chuyển");

    private final DashboardRepository dashboardRepository;
    private final DashboardPeriodResolver periodResolver;
    private final OrderStatusMapping orderStatusMapping;

    // ===================== 1. KPI =====================

    @Override
    public DashboardKpisResponse getKpis(DashboardPeriodRequest request) {
        DateRange current = periodResolver.resolve(request.getPeriod(), request.getFromDate(), request.getToDate(),
                ANY_PERIOD, DashboardPeriod.TODAY);
        DateRange previous = current.previous();

        OrderTotals now = orderTotals(current);
        OrderTotals before = orderTotals(previous);

        BigDecimal cost = money(dashboardRepository.costOfGoods(current.start(), current.endExclusive()));
        BigDecimal averageOrderValue = now.orders() == 0 ? BigDecimal.ZERO
                : now.revenue().divide(BigDecimal.valueOf(now.orders()), 0, RoundingMode.HALF_UP);

        Object[] review = firstRow(dashboardRepository.reviewStats(current.from(), current.to()));
        long totalReviews = review == null ? 0 : toLong(review[1]);
        Double averageRating = totalReviews == 0 || review[0] == null ? null
                : BigDecimal.valueOf(toDouble(review[0])).setScale(2, RoundingMode.HALF_UP).doubleValue();

        return DashboardKpisResponse.builder()
                .period(current.period().getCode())
                .fromDate(current.from())
                .toDate(current.to())
                .netRevenue(now.revenue())
                .netRevenueGrowthPercent(growthPercent(now.revenue(), before.revenue()))
                .totalOrders(now.orders())
                .ordersGrowthPercent(growthPercent(BigDecimal.valueOf(now.orders()),
                        BigDecimal.valueOf(before.orders())))
                .averageOrderValue(averageOrderValue)
                .estimatedProfit(now.revenue().subtract(cost))
                .averageRating(averageRating)
                .totalReviews(totalReviews)
                .build();
    }

    private OrderTotals orderTotals(DateRange range) {
        Object[] row = firstRow(dashboardRepository.sumOrders(range.start(), range.endExclusive()));
        return row == null ? new OrderTotals(0, BigDecimal.ZERO) : new OrderTotals(toLong(row[0]), money(row[1]));
    }

    private record OrderTotals(long orders, BigDecimal revenue) {
    }

    /** (hiện tại - trước) / trước x 100, 1 chữ số thập phân. Trước = 0: cả hai = 0 thì 0%, còn lại null. */
    static Double growthPercent(BigDecimal current, BigDecimal previous) {
        if (previous == null || previous.signum() == 0) {
            return current == null || current.signum() == 0 ? Double.valueOf(0.0) : null;
        }
        return current.subtract(previous).multiply(BigDecimal.valueOf(100))
                .divide(previous.abs(), 1, RoundingMode.HALF_UP).doubleValue();
    }

    // ===================== 2. Alerts =====================

    @Override
    public DashboardAlertsResponse getAlerts(Integer lowStockThreshold) {
        int threshold = lowStockThreshold == null ? DEFAULT_LOW_STOCK_THRESHOLD : lowStockThreshold;
        if (threshold < 0 || threshold > MAX_LOW_STOCK_THRESHOLD) {
            throw new IllegalArgumentException("lowStockThreshold phải trong khoảng 0.." + MAX_LOW_STOCK_THRESHOLD);
        }
        return DashboardAlertsResponse.builder()
                .pendingConfirmationOrders(dashboardRepository.countPendingConfirmation())
                .cancelRequests(dashboardRepository.countCancelRequests())
                .lowStockVariants(dashboardRepository.countLowStockVariants(threshold))
                .unrepliedReviews(dashboardRepository.countUnrepliedReviews(ReviewReplyStatus.UNREPLIED.getDbValue()))
                .lowStockThreshold(threshold)
                .build();
    }

    // ===================== 3. Revenue trend =====================

    @Override
    public RevenueTrendResponse getRevenueTrend(DashboardTrendRequest request) {
        DateRange range = periodResolver.resolve(request.getPeriod(), request.getFromDate(), request.getToDate(),
                RANGE_PERIODS, DashboardPeriod.LAST_7_DAYS);
        TrendGroupBy groupBy = TrendGroupBy.parse(request.getGroupBy());

        Map<LocalDate, DailyTotals> daily = new HashMap<>();
        for (Object[] row : dashboardRepository.revenueByDay(range.start(), range.endExclusive())) {
            daily.put(LocalDate.parse(String.valueOf(row[0])), new DailyTotals(toLong(row[1]), money(row[2])));
        }

        OrderStatusCountResponse counts = statusCounts(
                dashboardRepository.countOrdersByStatusGroup(range.start(), range.endExclusive()));

        return RevenueTrendResponse.builder()
                .period(range.period().getCode())
                .fromDate(range.from())
                .toDate(range.to())
                .groupBy(groupBy.name())
                .series(buildSeries(range, groupBy, daily))
                .orderStatusRatio(statusRatio(counts))
                .orderStatusCount(counts)
                .build();
    }

    private record DailyTotals(long orders, BigDecimal revenue) {
        static final DailyTotals ZERO = new DailyTotals(0, BigDecimal.ZERO);
    }

    /** Chuỗi liên tục: ngày/tuần không có đơn vẫn có điểm với giá trị 0 để biểu đồ không bị đứt. */
    private static List<RevenueTrendPointResponse> buildSeries(DateRange range, TrendGroupBy groupBy,
            Map<LocalDate, DailyTotals> daily) {
        List<RevenueTrendPointResponse> series = new ArrayList<>();
        if (groupBy == TrendGroupBy.DAY) {
            for (LocalDate d = range.from(); !d.isAfter(range.to()); d = d.plusDays(1)) {
                DailyTotals t = daily.getOrDefault(d, DailyTotals.ZERO);
                series.add(point(d, d.format(DAY_LABEL), t.revenue(), t.orders()));
            }
            return series;
        }

        // WEEK: tuần ISO (Thứ 2 - Chủ nhật), tuần đầu/cuối được cắt theo khoảng đang xem
        LocalDate cursor = range.from();
        while (!cursor.isAfter(range.to())) {
            LocalDate sunday = cursor.with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));
            LocalDate weekEnd = sunday.isAfter(range.to()) ? range.to() : sunday;

            long orders = 0;
            BigDecimal revenue = BigDecimal.ZERO;
            for (LocalDate d = cursor; !d.isAfter(weekEnd); d = d.plusDays(1)) {
                DailyTotals t = daily.getOrDefault(d, DailyTotals.ZERO);
                orders += t.orders();
                revenue = revenue.add(t.revenue());
            }
            String label = cursor.equals(weekEnd) ? cursor.format(DAY_LABEL)
                    : cursor.format(DAY_LABEL) + " - " + weekEnd.format(DAY_LABEL);
            series.add(point(cursor, label, revenue, orders));
            cursor = weekEnd.plusDays(1);
        }
        return series;
    }

    private static RevenueTrendPointResponse point(LocalDate date, String label, BigDecimal revenue, long orders) {
        return RevenueTrendPointResponse.builder().date(date).label(label).revenue(revenue).orderCount(orders)
                .build();
    }

    private static OrderStatusCountResponse statusCounts(List<Object[]> rows) {
        long completed = 0, shipping = 0, cancelled = 0, other = 0;
        for (Object[] row : rows) {
            long n = toLong(row[1]);
            switch (String.valueOf(row[0])) {
                case "completed" -> completed += n;
                case "shipping" -> shipping += n;
                case "cancelled" -> cancelled += n;
                default -> other += n;
            }
        }
        return OrderStatusCountResponse.builder().completed(completed).shipping(shipping).cancelled(cancelled)
                .other(other).build();
    }

    private static OrderStatusRatioResponse statusRatio(OrderStatusCountResponse c) {
        long total = c.getCompleted() + c.getShipping() + c.getCancelled() + c.getOther();
        return OrderStatusRatioResponse.builder()
                .completed(percent(c.getCompleted(), total))
                .shipping(percent(c.getShipping(), total))
                .cancelled(percent(c.getCancelled(), total))
                .other(percent(c.getOther(), total))
                .build();
    }

    // ===================== 4. ABSA =====================

    @Override
    public AbsaOverviewResponse getAbsaOverview(DashboardPeriodRequest request) {
        DateRange range = periodResolver.resolve(request.getPeriod(), request.getFromDate(), request.getToDate(),
                RANGE_PERIODS, DashboardPeriod.LAST_7_DAYS);

        List<AspectCounts> counts = new ArrayList<>();
        for (Object[] row : dashboardRepository.aspectSentimentCounts(range.from(), range.to())) {
            AspectCounts c = new AspectCounts(String.valueOf(row[0]), toLong(row[1]), toLong(row[2]),
                    toLong(row[3]));
            if (c.total() > 0) {
                counts.add(c);
            }
        }
        counts.sort(Comparator.comparingLong(AspectCounts::total).reversed().thenComparing(AspectCounts::aspect));

        List<AbsaAspectResponse> aspects = counts.stream().map(DashboardServiceImpl::toAspectResponse).toList();

        List<AbsaPainPointResponse> painPoints = counts.stream()
                .filter(c -> c.total() >= PAIN_POINT_MIN_SAMPLE && c.negative() > 0)
                .sorted(Comparator.comparingDouble(AspectCounts::negativeShare).reversed()
                        .thenComparing(Comparator.comparingLong(AspectCounts::total).reversed())
                        .thenComparing(AspectCounts::aspect))
                .limit(PAIN_POINT_LIMIT)
                .map(c -> AbsaPainPointResponse.builder()
                        .aspect(c.aspect())
                        .aspectLabel(aspectLabel(c.aspect()))
                        .negativeRate(percent(c.negative(), c.total()))
                        .negativeCount(c.negative())
                        .totalCount(c.total())
                        .filter(AbsaFilterResponse.builder().aspect(c.aspect())
                                .sentiment(ReviewSentiment.NEGATIVE.name()).build())
                        .build())
                .toList();

        return AbsaOverviewResponse.builder()
                .period(range.period().getCode())
                .fromDate(range.from())
                .toDate(range.to())
                .aspects(aspects)
                .topPainPoints(painPoints)
                .build();
    }

    private record AspectCounts(String aspect, long positive, long neutral, long negative) {
        long total() {
            return positive + neutral + negative;
        }

        double negativeShare() {
            return total() == 0 ? 0 : (double) negative / total();
        }
    }

    private static AbsaAspectResponse toAspectResponse(AspectCounts c) {
        double positive = percent(c.positive(), c.total());
        double neutral = percent(c.neutral(), c.total());
        // Phần còn lại gán cho tiêu cực để ba tỷ lệ luôn cộng đúng 100.0
        double negative = BigDecimal.valueOf(100).subtract(BigDecimal.valueOf(positive))
                .subtract(BigDecimal.valueOf(neutral)).setScale(1, RoundingMode.HALF_UP).doubleValue();
        return AbsaAspectResponse.builder()
                .aspect(c.aspect())
                .aspectLabel(aspectLabel(c.aspect()))
                .positiveRate(positive)
                .neutralRate(neutral)
                .negativeRate(negative)
                .totalCount(c.total())
                .build();
    }

    private static String aspectLabel(String aspect) {
        String key = aspect == null ? "" : aspect.trim().toUpperCase(Locale.ROOT);
        return ASPECT_LABELS.getOrDefault(key, aspect);
    }

    // ===================== 5. Top products =====================

    @Override
    public List<TopProductResponse> getTopProducts(DashboardTopProductsRequest request) {
        DateRange range = periodResolver.resolve(request.getPeriod(), request.getFromDate(), request.getToDate(),
                ANY_PERIOD, DashboardPeriod.LAST_7_DAYS);
        int limit = listLimit(request.getLimit());

        List<TopProductResponse> result = new ArrayList<>();
        for (Object[] row : dashboardRepository.topProducts(range.start(), range.endExclusive(), limit)) {
            String thumbnail = row[2] == null ? null : String.valueOf(row[2]).trim();
            result.add(TopProductResponse.builder()
                    .id((int) toLong(row[0]))
                    .name(row[1] == null ? null : String.valueOf(row[1]))
                    .thumbnail(thumbnail == null || thumbnail.isEmpty() ? null : thumbnail)
                    .soldCount(toLong(row[3]))
                    .revenue(money(row[4]))
                    .remainingStock(toLong(row[5]))
                    .build());
        }
        return result;
    }

    // ===================== 6. Recent orders =====================

    @Override
    public List<RecentOrderResponse> getRecentOrders(Integer limit) {
        List<RecentOrderResponse> result = new ArrayList<>();
        for (Object[] row : dashboardRepository.recentOrders(listLimit(limit))) {
            Integer status = row[3] == null ? null : (int) toLong(row[3]);
            String paymentStatus = row[5] == null ? null : String.valueOf(row[5]);
            String payment = row[4] == null || String.valueOf(row[4]).isBlank() ? "COD"
                    : String.valueOf(row[4]).trim().toUpperCase(Locale.ROOT);

            result.add(RecentOrderResponse.builder()
                    .id((int) toLong(row[0]))
                    .codeCart(row[1] == null ? null : String.valueOf(row[1]))
                    .customerName(row[2] == null ? "Không rõ" : String.valueOf(row[2]))
                    .status(status)
                    .statusLabel(statusLabel(status, paymentStatus))
                    .paymentMethod(payment)
                    .paymentStatus(paymentStatus)
                    .totalAmount(money(row[6]))
                    .createdAt(toLocalDateTime(row[7]))
                    .build());
        }
        return result;
    }

    // Đơn online hết hạn/thanh toán thất bại vẫn giữ status = 0 nên không thể hiện là "Chờ xác nhận"
    private String statusLabel(Integer status, String paymentStatus) {
        if ("FAILED".equals(paymentStatus) && status != null && status == 0) {
            return "Hết hạn thanh toán";
        }
        return orderStatusMapping.mapOrderStatusLabel(status);
    }

    // ===================== Helpers =====================

    private static int listLimit(Integer limit) {
        int value = limit == null ? DEFAULT_LIST_LIMIT : limit;
        if (value < 1 || value > MAX_LIST_LIMIT) {
            throw new IllegalArgumentException("limit phải trong khoảng 1.." + MAX_LIST_LIMIT);
        }
        return value;
    }

    private static Object[] firstRow(List<Object[]> rows) {
        return rows == null || rows.isEmpty() ? null : rows.get(0);
    }

    private static double percent(long part, long total) {
        if (total == 0) {
            return 0.0;
        }
        return BigDecimal.valueOf(part).multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(total), 1, RoundingMode.HALF_UP).doubleValue();
    }

    private static BigDecimal money(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal amount = value instanceof BigDecimal b ? b : new BigDecimal(value.toString());
        return amount.setScale(0, RoundingMode.HALF_UP);
    }

    private static long toLong(Object value) {
        return value == null ? 0L : ((Number) value).longValue();
    }

    private static double toDouble(Object value) {
        return value == null ? 0.0 : ((Number) value).doubleValue();
    }

    // Tùy phiên bản Hibernate/driver, cột timestamp có thể về dạng Timestamp, LocalDateTime hay Date
    private static LocalDateTime toLocalDateTime(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof LocalDateTime t) {
            return t;
        }
        if (value instanceof Timestamp t) {
            return t.toLocalDateTime();
        }
        if (value instanceof OffsetDateTime t) {
            return t.toLocalDateTime();
        }
        if (value instanceof Date d) {
            return new Timestamp(d.getTime()).toLocalDateTime();
        }
        throw new IllegalStateException("Kiểu thời gian không hỗ trợ: " + value.getClass());
    }
}
