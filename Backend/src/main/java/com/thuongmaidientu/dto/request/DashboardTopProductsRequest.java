package com.thuongmaidientu.dto.request;

import lombok.Data;
import lombok.EqualsAndHashCode;

@Data
@EqualsAndHashCode(callSuper = true)
public class DashboardTopProductsRequest extends DashboardPeriodRequest {
    private Integer limit;
}
