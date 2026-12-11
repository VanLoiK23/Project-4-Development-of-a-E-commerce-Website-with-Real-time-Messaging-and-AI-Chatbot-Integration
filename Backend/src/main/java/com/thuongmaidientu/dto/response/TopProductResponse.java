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
public class TopProductResponse {
    private Integer id;
    private String name;
    private String thumbnail;
    private long soldCount;
    private BigDecimal revenue;
    private long remainingStock;
}
