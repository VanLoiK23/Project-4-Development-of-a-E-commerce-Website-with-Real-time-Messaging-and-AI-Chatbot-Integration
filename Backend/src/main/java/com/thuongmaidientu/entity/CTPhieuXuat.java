package com.thuongmaidientu.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "chitietphieuxuat")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CTPhieuXuat {

	@EmbeddedId
	private CTPhieuXuatKey id;

	@ManyToOne(fetch = FetchType.LAZY, cascade = CascadeType.MERGE)
	@JoinColumn(name = "maphieuxuat", insertable = false, updatable = false)
	private PhieuXuatEntity phieuXuat;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "maphienbansp", insertable = false, updatable = false)
	private ProductVariantEntity phienBanSanPhamXuat;

	@Column(name = "code_cart", length = 50, nullable = true)
	@Builder.Default
	private String codeCart = "";

	@Column(name = "soluong", nullable = false)
	@Builder.Default
	private Integer soLuong = 0;

	@Column(name = "dongia", nullable = false)
	@Builder.Default
	private Integer donGia = 0;
}
