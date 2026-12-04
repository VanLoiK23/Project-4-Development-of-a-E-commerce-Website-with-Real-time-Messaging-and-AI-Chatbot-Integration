package com.thuongmaidientu.dto.request;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductImportRequest {

    @NotNull(message = "Vui lòng chọn nhà cung cấp")
    private Integer supplierId;

    @Valid
    @NotEmpty(message = "Phiếu nhập phải có ít nhất 1 phiên bản sản phẩm")
    private List<Item> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Item {

        @NotNull(message = "Thiếu mã phiên bản sản phẩm")
        private Integer variantId;

        @NotNull(message = "Thiếu số lượng nhập")
        @Min(value = 1, message = "Số lượng nhập phải >= 1")
        private Integer quantity;

        @NotNull(message = "Thiếu đơn giá nhập")
        @Min(value = 0, message = "Đơn giá nhập không được âm")
        private Integer unitPrice;

        @Digits(integer = 15, fraction = 0, message = "IMEI bắt đầu phải là số nguyên tối đa 15 chữ số")
        @Min(value = 100_000_000_000_000L, message = "IMEI bắt đầu phải gồm đúng 15 chữ số")
        @Max(value = 999_999_999_999_999L, message = "IMEI bắt đầu phải gồm đúng 15 chữ số")
        private Long startImei;

    }
}
