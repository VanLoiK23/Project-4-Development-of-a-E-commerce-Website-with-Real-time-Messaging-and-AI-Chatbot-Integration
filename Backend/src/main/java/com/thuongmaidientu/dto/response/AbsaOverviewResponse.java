package com.thuongmaidientu.dto.response;

import java.time.LocalDate;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AbsaOverviewResponse {
    private String period;
    private LocalDate fromDate;
    private LocalDate toDate;
    private List<AbsaAspectResponse> aspects;
    private List<AbsaPainPointResponse> topPainPoints;
}
