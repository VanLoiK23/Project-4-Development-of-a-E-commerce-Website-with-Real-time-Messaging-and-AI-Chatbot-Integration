package com.thuongmaidientu.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AbsaAspectResponse {
    private String aspect;
    private String aspectLabel;
    private double positiveRate;
    private double neutralRate;
    private double negativeRate;
    private long totalCount;
}
