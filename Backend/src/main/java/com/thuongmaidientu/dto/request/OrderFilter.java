package com.thuongmaidientu.dto.request;

import com.thuongmaidientu.statusEnum.OrderTimeRange;

import lombok.Data;

@Data
public class OrderFilter {
    private String codeCart;

    private OrderTimeRange timeRange;

    private Integer status;

    private String sortBy = "thoiGian";

    private String direction = "desc";
    private int page = 0;
    private int size = 10;
}
