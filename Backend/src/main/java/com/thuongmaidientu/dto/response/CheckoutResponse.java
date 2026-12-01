package com.thuongmaidientu.dto.response;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutResponse {
    private Integer orderId;

    private String codeCart;

    private String paymentMethod;

    private BigDecimal totalAmount;

    private String paymentUrl;
}
