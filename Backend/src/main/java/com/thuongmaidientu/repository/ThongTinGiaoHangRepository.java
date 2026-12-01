package com.thuongmaidientu.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.entity.ThongTinGiaoHangEntity;

public interface ThongTinGiaoHangRepository extends JpaRepository<ThongTinGiaoHangEntity, Long> {
	List<ThongTinGiaoHangEntity> findByKhachHangDat(KhachHangEntity khachHangDat);

	Optional<ThongTinGiaoHangEntity> findFirstBykhachHangDat_MaKhachHangAndHoVaTenAndSoDienThoaiAndEmailAndCityAndDistrictAndStreetName(
			Integer idkh,
			String hoVaTen,
			String soDienThoai,
			String email,
			String city,
			String district,
			String streetName);

	Optional<ThongTinGiaoHangEntity> findLastByEmail(String email);
}
