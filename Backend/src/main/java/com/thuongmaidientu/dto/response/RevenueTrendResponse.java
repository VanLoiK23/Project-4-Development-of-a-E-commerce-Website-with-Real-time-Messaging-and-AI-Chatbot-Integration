package com.thuongmaidientu.dto.response;

import java.time.LocalDate;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueTrendResponse {
    private String period;
    private LocalDate fromDate;
    private LocalDate toDate;
    private String groupBy;
    /** Liên tục, ngày/tuần không có đơn có revenue = 0 và orderCount = 0. */
    private List<RevenueTrendPointResponse> series;
    private OrderStatusRatioResponse orderStatusRatio;
    private OrderStatusCountResponse orderStatusCount;
}
