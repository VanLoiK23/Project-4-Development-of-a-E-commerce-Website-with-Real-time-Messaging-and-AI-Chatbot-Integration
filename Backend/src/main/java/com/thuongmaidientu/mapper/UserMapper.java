package com.thuongmaidientu.mapper;

import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;

import com.thuongmaidientu.dto.UserDTO;
import com.thuongmaidientu.dto.request.ProductRequest;
import com.thuongmaidientu.dto.request.RegisterRequest;
import com.thuongmaidientu.dto.request.UserRequest;
import com.thuongmaidientu.dto.response.UserResponse;
import com.thuongmaidientu.entity.ProductEntity;
import com.thuongmaidientu.entity.UserEntity;

@Mapper(componentModel = "spring")
public interface UserMapper {

    @Mapping(target = "id", ignore = true)
    UserEntity toEntity(UserRequest request);

    UserResponse toResponse(UserEntity entity);

    UserDTO toDTO(UserEntity entity);

    UserEntity toEntity(UserDTO dto);

    UserEntity toEntity(RegisterRequest request);

    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "password", ignore = true)
    @Mapping(target = "timeCreateAcc", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    void updateEntityFromRequest(UserRequest request, @MappingTarget UserEntity target);
}
