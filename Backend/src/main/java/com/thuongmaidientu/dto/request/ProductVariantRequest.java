package com.thuongmaidientu.dto.request;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductVariantRequest {
    @Positive(message = "Mã phiên bản không hợp lệ")
    private Integer maPhienBanSP;

    @Positive(message = "Mã sản phẩm không hợp lệ")
    private Integer masp;

    @Positive(message = "ROM không hợp lệ")
    private Integer romId;

    @Positive(message = "RAM không hợp lệ")
    private Integer ramId;

    @Positive(message = "Màu sắc không hợp lệ")
    private Integer mausacId;

    @PositiveOrZero(message = "Giá nhập không được âm")
    private Integer giaNhap;

    @Positive(message = "Giá xuất phải lớn hơn 0")
    private Integer giaXuat;

    @PositiveOrZero(message = "Số lượng tồn không được âm")
    private Integer soLuongTon;

    private Double sale;

    @PositiveOrZero(message = "Giá bán khuyến mãi không được âm")
    private Integer priceSale;
}