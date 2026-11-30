package com.thuongmaidientu.repository;

import com.thuongmaidientu.entity.SystemConfigEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SystemConfigRepository extends JpaRepository<SystemConfigEntity, Long> {

    Optional<SystemConfigEntity> findByConfigKey(String configKey);

    List<SystemConfigEntity> findAllByCategoryOrderByIdAsc(String category);

    List<SystemConfigEntity> findAllByOrderByCategoryAscIdAsc();

    boolean existsByConfigKey(String configKey);
}