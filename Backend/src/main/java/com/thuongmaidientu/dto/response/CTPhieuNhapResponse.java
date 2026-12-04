package com.thuongmaidientu.dto.response;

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
public class CTPhieuNhapResponse {
    private Integer maPhieuNhap;
    private Integer maPhienBanSP;
    private Integer soLuong;
    private Integer donGia;

    private Integer maSanPham;
    private String tenSanPham;
    private String hinhAnh;
    private String ramLabel;   
    private String romLabel;   
    private String mauSac;
    private String phienBan;
    private Long thanhTien;
    private List<Long> imeis;
}