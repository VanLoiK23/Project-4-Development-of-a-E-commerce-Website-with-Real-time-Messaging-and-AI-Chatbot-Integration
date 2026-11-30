package com.thuongmaidientu.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateSystemConfigRequest {

    @NotBlank(message = "configKey không được để trống")
    @Size(max = 100)
    private String configKey;

    @Size(max = 2000)
    private String configValue;

    @Size(max = 50)
    private String category;

    private Boolean isSecret;

    @Size(max = 255)
    private String description;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BulkUpdateRequest {
        private List<UpdateSystemConfigRequest> configs;
    }
}