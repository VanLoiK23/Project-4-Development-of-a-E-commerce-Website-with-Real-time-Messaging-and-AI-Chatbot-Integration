package com.thuongmaidientu.dto.request;

import lombok.Data;
import lombok.EqualsAndHashCode;

@Data
@EqualsAndHashCode(callSuper = true)
public class DashboardTrendRequest extends DashboardPeriodRequest {
    /** DAY (mặc định) | WEEK */
    private String groupBy;
}
