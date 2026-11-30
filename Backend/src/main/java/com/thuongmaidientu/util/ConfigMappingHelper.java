package com.thuongmaidientu.util;

import org.mapstruct.Named;
import org.springframework.stereotype.Component;

@Component
public class ConfigMappingHelper {

    @Named("normalizeKey")
    public String normalizeKey(String key) {
        return key == null ? null : key.trim().toUpperCase();
    }

    @Named("normalizeCategory")
    public String normalizeCategory(String category) {
        return (category == null || category.isBlank()) ? "GENERAL" : category.trim().toUpperCase();
    }
}