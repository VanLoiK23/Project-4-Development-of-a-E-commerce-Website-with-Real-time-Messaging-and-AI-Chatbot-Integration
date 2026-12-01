package com.thuongmaidientu.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutRequest {

    @NotNull(message = "Thông tin giao hàng không được để trống")
    @Valid
    private ThongTinGiaoHangRequest infoAddress;

    @NotNull(message = "Giỏ hàng không được để trống")
    private CartRequest cartRequest;

    @NotBlank(message = "Vui lòng chọn phương thức thanh toán")
    private String paymentMethod; // "COD", "VNPAY", "MOMO"

    @Builder.Default
    private String codeDiscount = "";

    @Builder.Default
    private boolean isDirect = false;

    private CartItemRequest cartItemRequest;
}
