package com.thuongmaidientu.dto.response;

import com.thuongmaidientu.statusEnum.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderDetailResponse {
    // Thông tin đơn hàng & trạng thái
    private Integer id;
    private String codeCart;
    private Date thoiGian;
    private Date updatedAt;
    private Integer status;
    private String statusLabel;
    private String payment;
    private PaymentStatus statusPayment;
    private String feeback;
    private String note;

    private CustomerSummaryDto customer;

    private ShippingInfoDto shippingInfo;

    private BigDecimal subtotal;
    private Integer feeTransport;
    private String discountCode;
    private BigDecimal discountAmount;
    private BigDecimal tongTien;

    private List<OrderItemDto> items;
    private Integer totalItems;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CustomerSummaryDto {
        private Integer id;
        private String fullName;
        private String email;
        private String phone;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ShippingInfoDto {
        private Integer shippingId;
        private String recipientName;
        private String phone;
        private String addressDetail;
        private String district;
        private String province;
        private String fullAddress;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderItemDto {
        private Integer itemId;
        private Integer productId;
        private String productName;
        private String slug;
        private String thumbnail;
        private Integer variantId;
        private String color;
        private String ram;
        private String rom;
        private Integer quantity;
        private BigDecimal unitPrice;
        private BigDecimal lineTotal;
    }
}