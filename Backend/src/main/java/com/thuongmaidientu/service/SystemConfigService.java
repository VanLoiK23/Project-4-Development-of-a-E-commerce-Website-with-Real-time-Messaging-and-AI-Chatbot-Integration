package com.thuongmaidientu.service;

import com.thuongmaidientu.dto.request.UpdateSystemConfigRequest;
import com.thuongmaidientu.dto.response.SystemConfigResponse;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.math.BigDecimal;
import java.util.List;

public interface SystemConfigService {

    List<SystemConfigResponse> getAllConfigs(String category);

    String getRawValue(String configKey, String defaultValue);

    BigDecimal getShippingFee(BigDecimal orderSubtotal);

    JavaMailSenderImpl buildMailSender();

    SystemConfigResponse upsertConfig(UpdateSystemConfigRequest request);

    List<SystemConfigResponse> upsertConfigs(List<UpdateSystemConfigRequest> requests);
}