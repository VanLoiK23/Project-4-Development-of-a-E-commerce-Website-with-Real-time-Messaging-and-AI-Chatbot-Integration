package com.thuongmaidientu.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.thuongmaidientu.entity.UserPrefEntity;
import com.thuongmaidientu.entity.UserPrefId;

public interface UserPrefRepository extends JpaRepository<UserPrefEntity, UserPrefId> {

    List<UserPrefEntity> findAllById_IdUserOrderById_AspectAsc(Integer idUser);

    Optional<UserPrefEntity> findById_IdUserAndId_Aspect(Integer idUser, String aspect);

    void deleteAllById_IdUser(Integer idUser);
}
