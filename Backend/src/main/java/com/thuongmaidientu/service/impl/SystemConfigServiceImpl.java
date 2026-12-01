package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.dto.request.UpdateSystemConfigRequest;
import com.thuongmaidientu.dto.response.SystemConfigResponse;
import com.thuongmaidientu.entity.SystemConfigEntity;
import com.thuongmaidientu.mapper.SystemConfigMapper;
import com.thuongmaidientu.repository.SystemConfigRepository;
import com.thuongmaidientu.service.SystemConfigService;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Properties;

@Service
@RequiredArgsConstructor
public class SystemConfigServiceImpl implements SystemConfigService {

    public static final String KEY_SHIPPING_FEE = "SHIPPING_FEE_DEFAULT";
    public static final String KEY_FREE_SHIPPING_MIN = "FREE_SHIPPING_MIN_ORDER";
    public static final String KEY_MAIL_HOST = "MAIL_HOST";
    public static final String KEY_MAIL_PORT = "MAIL_PORT";
    public static final String KEY_MAIL_USERNAME = "MAIL_USERNAME";
    public static final String KEY_MAIL_PASSWORD = "MAIL_PASSWORD";
    private static final String MASKED_SECRET = "********";

    private final SystemConfigRepository systemConfigRepository;
    private final SystemConfigMapper systemConfigMapper;

    @Override
    @Transactional(readOnly = true)
    public List<SystemConfigResponse> getAllConfigs(String category) {
        List<SystemConfigEntity> entities = (category != null && !category.isBlank())
                ? systemConfigRepository.findAllByCategoryOrderByIdAsc(category.trim().toUpperCase())
                : systemConfigRepository.findAllByOrderByCategoryAscIdAsc();

        return entities.stream()
                .map(systemConfigMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public String getRawValue(String configKey, String defaultValue) {
        return systemConfigRepository.findByConfigKey(configKey)
                .map(SystemConfigEntity::getConfigValue)
                .filter(val -> val != null && !val.isBlank())
                .orElse(defaultValue);
    }

    @Override
    @Transactional(readOnly = true)
    public Integer getShippingFee(Integer orderSubtotal) {
        Integer defaultFee = parseInt(getRawValue(KEY_SHIPPING_FEE, "200000"), 200000);
        Integer freeMin = parseInt(getRawValue(KEY_FREE_SHIPPING_MIN, "5000000"), 5000000);

        if (orderSubtotal != null && freeMin > 0
                && orderSubtotal.compareTo(freeMin) >= 0) {
            return 0;
        }
        return defaultFee;
    }

    @Override
    @Transactional(readOnly = true)
    public Integer getMinTotalForFreeShip() {
        Integer freeMin = parseInt(getRawValue(KEY_FREE_SHIPPING_MIN, "5000000"), 5000000);
        
        return freeMin;
    }

    @Override
    @Transactional(readOnly = true)
    public JavaMailSenderImpl buildMailSender() {
        String host = getRawValue(KEY_MAIL_HOST, "smtp.gmail.com");
        int port = parseInt(getRawValue(KEY_MAIL_PORT, "587"), 587);
        String username = getRawValue(KEY_MAIL_USERNAME, "");
        String password = getRawValue(KEY_MAIL_PASSWORD, "");

        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
        mailSender.setHost(host);
        mailSender.setPort(port);
        mailSender.setUsername(username);
        mailSender.setPassword(password);
        mailSender.setDefaultEncoding("UTF-8");

        Properties props = mailSender.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.starttls.required", "true");

        return mailSender;
    }

    @Override
    @Transactional
    public SystemConfigResponse upsertConfig(UpdateSystemConfigRequest request) {
        String normalizedKey = request.getConfigKey().trim().toUpperCase();

        SystemConfigEntity entity = systemConfigRepository.findByConfigKey(normalizedKey)
                .map(existing -> {
                    systemConfigMapper.updateEntity(existing, request);
                    applyConfigValue(existing, request.getConfigValue());
                    return existing;
                })
                .orElseGet(() -> {
                    SystemConfigEntity created = systemConfigMapper.toEntity(request);
                    applyConfigValue(created, request.getConfigValue());
                    return created;
                });

        return systemConfigMapper.toResponse(systemConfigRepository.save(entity));
    }

    @Override
    @Transactional
    public List<SystemConfigResponse> upsertConfigs(List<UpdateSystemConfigRequest> requests) {
        if (requests == null || requests.isEmpty()) {
            return List.of();
        }
        return requests.stream()
                .map(this::upsertConfig)
                .toList();
    }

    private void applyConfigValue(SystemConfigEntity entity, String incomingValue) {
        boolean secret = Boolean.TRUE.equals(entity.getIsSecret())
                || KEY_MAIL_PASSWORD.equalsIgnoreCase(entity.getConfigKey());

        if (incomingValue == null) {
            if (!secret) {
                entity.setConfigValue(null);
            }
            return;
        }

        String trimmed = incomingValue.trim();
        if (secret) {
            if (!trimmed.isEmpty() && !MASKED_SECRET.equals(trimmed)) {
                entity.setConfigValue(trimmed);
            }
            return;
        }

        entity.setConfigValue(trimmed);
    }

    private BigDecimal parseBigDecimal(String raw, BigDecimal fallback) {
        try {
            return new BigDecimal(raw.trim());
        } catch (Exception e) {
            return fallback;
        }
    }

    private int parseInt(String raw, int fallback) {
        try {
            return Integer.parseInt(raw.trim());
        } catch (Exception e) {
            return fallback;
        }
    }
}