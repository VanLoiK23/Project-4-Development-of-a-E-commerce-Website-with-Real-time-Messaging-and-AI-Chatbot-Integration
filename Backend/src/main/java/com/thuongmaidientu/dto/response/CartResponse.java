package com.thuongmaidientu.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.thuongmaidientu.statusEnum.CartStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CartResponse {

    private Integer id;
    private Integer idkh;

    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd HH:mm:ss", timezone = "Asia/Ho_Chi_Minh")
    @JsonProperty("created_at")
    private Date createdAt;

    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd HH:mm:ss", timezone = "Asia/Ho_Chi_Minh")
    @JsonProperty("updated_at")
    private Date updatedAt;

    private CartStatus status;

    @JsonProperty("items")
    private List<CartItemResponse> cartItems;

    @JsonProperty("totalItems")
    private Integer totalItems;

    @JsonProperty("totalPrice")
    private Integer totalPrice;

    private Integer feeShip;
}