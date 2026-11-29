package com.thuongmaidientu.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CartItemResponse {

    private Integer id;
    private Integer cartId;
    private Integer maPhienBanSp;
    private Integer soluong;

    @JsonProperty("productId")
    private Integer masp;

    @JsonProperty("productName")
    private String tensp;

    @JsonProperty("image")
    private String img;

    @JsonProperty("price")
    private Integer priceSale;

    private String ramLabel;

    private String romLabel;

    private String colorName;

    @JsonProperty("subtotal")
    private Integer subtotal;
}