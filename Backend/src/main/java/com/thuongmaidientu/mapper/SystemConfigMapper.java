package com.thuongmaidientu.mapper;

import com.thuongmaidientu.dto.request.UpdateSystemConfigRequest;
import com.thuongmaidientu.dto.response.SystemConfigResponse;
import com.thuongmaidientu.entity.SystemConfigEntity;
import com.thuongmaidientu.util.ConfigMappingHelper;

import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;

@Mapper(componentModel = "spring", uses = ConfigMappingHelper.class)
public interface SystemConfigMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "configKey", source = "configKey", qualifiedByName = "normalizeKey")
    @Mapping(target = "category", source = "category", qualifiedByName = "normalizeCategory")
    @Mapping(target = "description", source = "description")
    @Mapping(target = "isSecret", expression = "java(resolveSecretFlag(request.getConfigKey(), request.getIsSecret(), false))")
    @Mapping(target = "configValue", ignore = true)
    SystemConfigEntity toEntity(UpdateSystemConfigRequest request);

    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "configKey", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "category", source = "category", qualifiedByName = "normalizeCategory")
    @Mapping(target = "description", source = "description")
    @Mapping(target = "isSecret", expression = "java(resolveSecretFlag(entity.getConfigKey(), request.getIsSecret(), Boolean.TRUE.equals(entity.getIsSecret())))")
    @Mapping(target = "configValue", ignore = true)
    void updateEntity(@MappingTarget SystemConfigEntity entity, UpdateSystemConfigRequest request);

    @Mapping(target = "configValue", expression = "java(maskSecretValue(entity))")
    @Mapping(target = "hasSecretValue", expression = "java(hasNonBlankValue(entity.getConfigValue()))")
    SystemConfigResponse toResponse(SystemConfigEntity entity);

    default boolean resolveSecretFlag(String key, Boolean requestedSecret, boolean currentSecret) {
        if (requestedSecret != null) {
            return requestedSecret;
        }
        return "MAIL_PASSWORD".equalsIgnoreCase(key) || currentSecret;
    }

    default boolean hasNonBlankValue(String value) {
        return value != null && !value.isBlank();
    }

    default String maskSecretValue(SystemConfigEntity entity) {
        boolean secret = Boolean.TRUE.equals(entity.getIsSecret())
                || "MAIL_PASSWORD".equalsIgnoreCase(entity.getConfigKey());
        if (!secret) {
            return entity.getConfigValue();
        }
        return hasNonBlankValue(entity.getConfigValue()) ? "********" : "";
    }
}