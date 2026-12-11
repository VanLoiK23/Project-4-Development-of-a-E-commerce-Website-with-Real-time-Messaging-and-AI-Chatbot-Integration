package com.thuongmaidientu.dto.request;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;

import lombok.Data;

/** Tham số mốc thời gian dùng chung: period = TODAY | 7D | 30D | CUSTOM (CUSTOM bắt buộc fromDate + toDate). */
@Data
public class DashboardPeriodRequest {
    private String period;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate fromDate;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate toDate;
}
