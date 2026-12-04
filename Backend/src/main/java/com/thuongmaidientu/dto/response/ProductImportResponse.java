package com.thuongmaidientu.dto.response;

import java.math.BigDecimal;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductImportResponse {

    private Integer phieuNhapId;
    private Integer supplierId;
    private String supplierName;
    private BigDecimal totalAmount;
    private Integer totalQuantity;
    private List<Item> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Item {
        private Integer variantId;
        private Integer productId;
        private String productName;
        private Integer quantity;
        private Integer unitPrice;
        private Integer imeiCount;

        private Integer stockAfter;
    }
}
