package com.thuongmaidientu.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AspectSentimentResponse {
    private String aspect;       
    private String sentiment;    
    private Integer code;         
    private Double confidence;   
}
