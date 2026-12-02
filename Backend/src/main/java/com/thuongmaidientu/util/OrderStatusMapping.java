package com.thuongmaidientu.util;

import org.springframework.stereotype.Component;

@Component
public class OrderStatusMapping {
    public String mapOrderStatusLabel(Integer status) {
        if (status == null) {
            return "Đang cập nhật trạng thái";
        }
        return switch (status) {
            case 0 -> "Chờ xác nhận";
            case 1 -> "Đang chuẩn bị hàng";
            case 2 -> "Đang bàn giao vận chuyển";
            case 3 -> "Đang giao hàng";
            case 4 -> "Giao hàng thành công";
            case -1 -> "Đã hủy bởi cửa hàng";
            case -2 -> "Đang xử lý yêu cầu hủy";
            case -3 -> "Đã hủy đơn";
            default -> "Đang cập nhật trạng thái";
        };
    }
}
