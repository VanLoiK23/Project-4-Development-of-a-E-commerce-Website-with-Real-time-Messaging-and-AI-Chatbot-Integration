package com.thuongmaidientu.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AbsaPainPointResponse {
    private String aspect;
    private String aspectLabel;
    private double negativeRate;
    private long negativeCount;
    private long totalCount;
    private AbsaFilterResponse filter;
}
