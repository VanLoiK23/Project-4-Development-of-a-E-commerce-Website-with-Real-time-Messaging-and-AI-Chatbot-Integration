package com.thuongmaidientu.dto.rec;

import java.util.List;
import java.util.Map;

import com.thuongmaidientu.dto.response.ProductResponse;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class RecommendationDtos {

    private RecommendationDtos() {
    }

    public record PreferencesRequest(
            @NotNull @Size(min = 1, max = 8) Map<String, Double> weights) {
    }

    public record EventRequest(
            String requestId,
            @NotNull Integer idSp,
            @NotBlank @Size(max = 24) String event,
            @Size(max = 64) String sessionId) {
    }

    public record ReasonResponse(String aspect, double contribution) {
    }

    public record ScoreItemResponse(int idSp, double score, List<ReasonResponse> reasons) {
    }

    public record ScoreServiceResponse(String cfg, List<ScoreItemResponse> items) {
    }

    public record ScoreServiceRequest(
            Map<String, Double> weights,
            @Min(1) @Max(20) int k,
            String variant,
            List<Integer> exclude) {
    }

    public record RecommendedItemResponse(
            Integer idSp,
            double score,
            List<ReasonResponse> reasons,
            ProductResponse product) {
    }

    public record RecommendationResponse(
            String requestId,
            String sessionId,
            String cfg,
            List<RecommendedItemResponse> items) {
    }
}
