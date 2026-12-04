package com.thuongmaidientu.dto.request;

import java.util.List;
import java.util.Map;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductRequest {
    private Integer id;

    @NotBlank(message = "Tên sản phẩm không được để trống")
    @Size(max = 255, message = "Tên sản phẩm tối đa 255 ký tự")
    private String tenSanPham;

    @Size(max = 255, message = "Alias tối đa 255 ký tự")
    private String alias;

    private String hinhAnh;

    @Positive(message = "Xuất xứ không hợp lệ")
    private Integer xuatXuId;

    @Positive(message = "Thương hiệu không hợp lệ")
    private Integer thuongHieuId;

    @Positive(message = "Khu vực kho không hợp lệ")
    private Integer khuVucKhoId;

    private Integer soLuongNhap;
    private Integer soLuongBan;
    private String promo;
    private String sortDesc;
    private String detail;
    private Double tongSao;
    private Integer soLuongDanhGia;

    @Min(value = 0, message = "Trạng thái chỉ nhận 0 hoặc 1")
    @Max(value = 1, message = "Trạng thái chỉ nhận 0 hoặc 1")
    private Integer status;

    private String trash;

    private String os;

    @Min(value = 1990, message = "Năm ra mắt không hợp lệ")
    @Max(value = 2100, message = "Năm ra mắt không hợp lệ")
    private Integer releaseYear;

    private String chipset;
    private Boolean expandableStorage;

    @Positive(message = "Dung lượng pin phải lớn hơn 0")
    private Integer batteryMah;

    @Positive(message = "Công suất sạc phải lớn hơn 0")
    private Double chargeW;

    @Positive(message = "Kích thước màn hình phải lớn hơn 0")
    private Double screenInch;

    @Positive(message = "Chiều rộng độ phân giải phải lớn hơn 0")
    private Integer resolutionW;

    @Positive(message = "Chiều cao độ phân giải phải lớn hơn 0")
    private Integer resolutionH;

    private String panel;

    @Positive(message = "Tần số quét phải lớn hơn 0")
    private Integer refreshHz;

    @Positive(message = "Độ sáng tối đa phải lớn hơn 0")
    private Integer brightnessNitsPeak;

    @Positive(message = "Pixel Camera chính phải lớn hơn 0")
    private Double rearMainMp;

    private Boolean ois;

    @Positive(message = "Trọng lượng phải lớn hơn 0")
    private Double weightG;

    private String ipRating;
    private Boolean nfc;
    private Boolean has5g;
    private String wifiGen;
    private Boolean stereoSpeaker;
    private Boolean headphoneJack;

    private Map<String, Object> specs;

    private String collection;

    @Valid
    private List<ProductVariantRequest> variants;
}