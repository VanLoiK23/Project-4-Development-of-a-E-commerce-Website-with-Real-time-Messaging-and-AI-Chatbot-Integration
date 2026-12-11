package com.thuongmaidientu.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AbsaFilterResponse {
    private String aspect;
    /** Luôn là NEGATIVE. */
    private String sentiment;
}
