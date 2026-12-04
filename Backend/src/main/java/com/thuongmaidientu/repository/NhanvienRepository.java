package com.thuongmaidientu.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.thuongmaidientu.entity.NhanVienEntity;

public interface NhanvienRepository extends JpaRepository<NhanVienEntity, Integer> {
	Optional<NhanVienEntity> findByEmail(String email);
}
