package com.thuongmaidientu.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueTrendPointResponse {
    private LocalDate date;
    private String label;
    private BigDecimal revenue;
    private long orderCount;
}
