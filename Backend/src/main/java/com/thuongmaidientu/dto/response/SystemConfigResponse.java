package com.thuongmaidientu.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SystemConfigResponse {
    private Long id;
    private String configKey;
    private String configValue;
    private String category;
    private Boolean isSecret;
    private String description;
    private LocalDateTime updatedAt;
    private boolean hasSecretValue;
}