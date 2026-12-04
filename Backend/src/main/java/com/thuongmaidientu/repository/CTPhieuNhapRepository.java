package com.thuongmaidientu.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.entity.CTPhieuNhap;
import com.thuongmaidientu.entity.CTPhieuNhapKey;
import com.thuongmaidientu.entity.ProductVariantEntity;
import com.thuongmaidientu.entity.PhieuNhapEntity;

public interface CTPhieuNhapRepository extends JpaRepository<CTPhieuNhap, CTPhieuNhapKey> {

	@Modifying
	@Transactional
	@Query(value = "DELETE FROM chitietphieunhap  WHERE maphienbansp = :maPhienBanSP", nativeQuery = true)
	void deleteByMaPhienBanSP(@Param("maPhienBanSP") Integer maPhienBanSP);

	@Query(value = "SELECT COALESCE(SUM(soluong), 0) FROM chitietphieunhap WHERE maphienbansp = :ma", nativeQuery = true)
	Integer countSLNhap(@Param("ma") Integer maPB);

	@Query(value = "SELECT COALESCE(SUM(soluong), 0) FROM chitietphieunhap WHERE maphienbansp = :ma AND maphieunhap=:pn", nativeQuery = true)
	Integer countSLNhapByMaPBANDMaPN(@Param("ma") Integer maPB, @Param("pn") Integer maPN);

	@Query(value = "SELECT * FROM chitietphieunhap WHERE maphieunhap = :id", nativeQuery = true)
	List<CTPhieuNhap> getListCTPN(@Param("id") Integer id);

	@Modifying
	@Transactional
	void deleteByPhienBanSanPhamNhap(ProductVariantEntity phienBanSanPhamNhap);

	long countByPhieunhap(PhieuNhapEntity phieunhap);

	List<CTPhieuNhap> getByPhienBanSanPhamNhap(ProductVariantEntity phienBanSanPhamNhap);

	//
	interface QuantityRow {
		Integer getReceiptId();

		Long getTotal();
	}

	interface ImeiRow {
		Integer getVersionId();

		Long getImei();
	}

	@Query("""
			select ct from CTPhieuNhap ct
			  join fetch ct.phienBanSanPhamNhap v
			  join fetch v.sanPham sp
			  left join fetch v.ram
			  left join fetch v.rom
			  left join fetch v.mauSac
			where ct.id.maPhieuNhap = :id
			order by v.maPhienBanSP
			""")
	List<CTPhieuNhap> findLinesWithProduct(@Param("id") Integer receiptId);

	@Query("""
			select c.productVersion.maPhienBanSP as versionId, c.maImei as imei
			from CTSanPhamEntity c
			where c.pn.id = :id
			order by c.productVersion.maPhienBanSP, c.maImei
			""")
	List<ImeiRow> findImeisByReceipt(@Param("id") Integer receiptId);

	@Query("""
			select ct.id.maPhieuNhap as receiptId, sum(ct.soLuong) as total
			from CTPhieuNhap ct
			where ct.id.maPhieuNhap in :ids
			group by ct.id.maPhieuNhap
			""")
	List<QuantityRow> sumQuantityByReceipts(@Param("ids") Collection<Integer> receiptIds);
}
