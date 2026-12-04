package com.thuongmaidientu.dto.response;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PhieuNhapResponse {
    private Integer id;
    private Date thoiGian;
    private Integer maNhaCungCap;
    private Integer nguoiTaoPhieuNhap;
    private BigDecimal tongTien;
    private String save;

    private String tenNhaCungCap;
    private String diaChiNhaCungCap;
    private String tenNguoiTaoPhieu;
    private Integer tongSoLuong;
    private List<CTPhieuNhapResponse> items;
}