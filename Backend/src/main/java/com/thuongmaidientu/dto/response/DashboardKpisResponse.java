package com.thuongmaidientu.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardKpisResponse {
    /** Mốc đã áp dụng: TODAY | 7D | 30D | CUSTOM. */
    private String period;
    private LocalDate fromDate;
    private LocalDate toDate;

    /** Doanh thu thuần (VND): tổng tiền hàng sau mã giảm giá, chưa tính phí vận chuyển, của đơn có hiệu lực. */
    private BigDecimal netRevenue;
    /** % so với kỳ liền trước cùng độ dài; null nếu kỳ trước = 0 mà kỳ này > 0 (không có mốc so sánh). */
    private Double netRevenueGrowthPercent;

    private long totalOrders;
    private Double ordersGrowthPercent;

    /** Giá trị đơn trung bình = netRevenue / totalOrders. */
    private BigDecimal averageOrderValue;
    /** Lợi nhuận ước tính = netRevenue - Σ(số lượng x giá nhập hiện tại của phiên bản). */
    private BigDecimal estimatedProfit;

    /** Điểm đánh giá trung bình trong kỳ (null nếu kỳ không có đánh giá). */
    private Double averageRating;
    private long totalReviews;
}
