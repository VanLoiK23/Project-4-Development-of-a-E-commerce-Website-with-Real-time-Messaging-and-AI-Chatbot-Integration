package com.thuongmaidientu.entity;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

import com.thuongmaidientu.statusEnum.PaymentStatus;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "phieuxuat")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhieuXuatEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "maphieuxuat")
	private Integer id;

	@Column(name = "thoigian", nullable = false)
	@Temporal(TemporalType.TIMESTAMP)
	private Date thoiGian;

	@Column(name = "tongtien")
	private BigDecimal tongTien;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "makh")
	private KhachHangEntity khachHangMua; // Khóa ngoại đến bảng khách hàng

	@Column(name = "code_cart", nullable = true, length = 50)
	@Builder.Default
	private String codeCart = "";

	@Column(name = "status", nullable = false)
	@Builder.Default
	private Integer status = 0;

	@Column(name = "payment", nullable = true, length = 50)
	@Builder.Default
	private String payment = "";

	@Column(name = "status_payment", nullable = true, length = 50)
	@Builder.Default
	@Enumerated(EnumType.STRING)
	private PaymentStatus statusPayment = PaymentStatus.PENDING;

	@Column(name = "expires_at", nullable = true)
	@Temporal(TemporalType.TIMESTAMP)
	private Date expiresAt;

	@Column(name = "cart_shipping", nullable = false)
	private Integer cartShipping;

	@Column(name = "discount_code", nullable = true)
	private Integer discountCode;

	@Column(name = "save", length = 10, nullable = false)
	@Builder.Default
	private String save = "active";

	@Column(name = "fee_transport", nullable = false)
	@Builder.Default
	private Integer feeTransport = 0;

	@Column(name = "feeback", length = 255, nullable = true)
	private String feeback;

	@Column(name = "updated_at", nullable = false)
	@Temporal(TemporalType.TIMESTAMP)
	private Date updatedAt;

	@OneToMany(mappedBy = "phieuXuat")
	@Builder.Default
	private List<CTPhieuXuat> phieuxuatList = new ArrayList<>();

	@OneToMany(mappedBy = "px")
	@Builder.Default
	private List<CTSanPhamEntity> phieunhapCTSP = new ArrayList<>();

	@OneToMany(mappedBy = "order")
	@Builder.Default
	private List<CommentProductEntity> listComment = new ArrayList<>();

	@PrePersist
	protected void onCreate() {
		Date now = new Date();
		if (this.thoiGian == null)
			this.thoiGian = now;
		if (this.updatedAt == null)
			this.updatedAt = now;
	}

	@PreUpdate
	protected void onUpdate() {
		this.updatedAt = new Date();
	}

}
