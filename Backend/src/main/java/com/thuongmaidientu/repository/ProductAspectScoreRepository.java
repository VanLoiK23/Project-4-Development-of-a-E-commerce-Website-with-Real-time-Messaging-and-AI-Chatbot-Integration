package com.thuongmaidientu.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.thuongmaidientu.entity.ProductAspectScoreEntity;
import com.thuongmaidientu.entity.ProductAspectScoreId;

public interface ProductAspectScoreRepository extends JpaRepository<ProductAspectScoreEntity, ProductAspectScoreId> {

	Optional<ProductAspectScoreEntity> findById_IdSpAndId_Aspect(Integer idSp, String aspect);

    List<ProductAspectScoreEntity> findById_IdSp(Integer idSp);
}