package com.thuongmaidientu.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RecentOrderResponse {
    private Integer id;
    private String codeCart;
    private String customerName;
    private Integer status;
    private String statusLabel;
    private String paymentMethod;
    private String paymentStatus;
    private BigDecimal totalAmount;
    private LocalDateTime createdAt;
}
