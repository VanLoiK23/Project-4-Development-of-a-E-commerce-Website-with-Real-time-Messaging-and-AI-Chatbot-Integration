package com.thuongmaidientu.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardAlertsResponse {
    /** Đơn chờ xác nhận (đã sẵn sàng để duyệt: COD hoặc đã thanh toán online). */
    private long pendingConfirmationOrders;
    /** Đơn khách đang yêu cầu hủy, chờ nhân viên duyệt/từ chối. */
    private long cancelRequests;
    /** Số phiên bản sản phẩm có tồn kho <= ngưỡng (gồm cả hết hàng). */
    private long lowStockVariants;
    /** Bình luận hợp lệ chưa được phản hồi. */
    private long unrepliedReviews;
    /** Ngưỡng tồn kho đã dùng để đếm lowStockVariants. */
    private int lowStockThreshold;
}
