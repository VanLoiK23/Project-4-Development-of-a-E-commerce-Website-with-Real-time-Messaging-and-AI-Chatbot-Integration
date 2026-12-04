package com.thuongmaidientu.dto.request;

import lombok.Data;

@Data
public class ProductFilter {

    private String keyword;

    private Integer status;

    private Boolean inStock;

    private String trash = "active";

    /** newest (mặc định) | oldest | name_asc | name_desc | sold_desc. */
    private String sort = "newest";

    private int page = 0; 
    private int size = 10;
}
