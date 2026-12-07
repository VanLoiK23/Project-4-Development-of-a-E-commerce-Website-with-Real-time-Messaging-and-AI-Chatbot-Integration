package com.thuongmaidientu.service;

import java.util.List;
import java.util.Map;

import com.thuongmaidientu.dto.rec.RecommendationDtos.EventRequest;
import com.thuongmaidientu.dto.rec.RecommendationDtos.RecommendationResponse;
import com.thuongmaidientu.entity.PhieuXuatEntity;

public interface RecommendationService {

    Integer resolveCustomerId(String authenticatedPrincipal);

    Map<String, Double> getPreferences(String email);

    Map<String, Double> savePreferences(String email, Map<String, Double> weights);

    RecommendationResponse recommend(String email, String sessionId,
            Map<String, Double> inlineWeights, int k, List<Integer> excludeIds);

    void logEvent(String email, String headerSessionId, EventRequest request);

    void logPurchaseFromOrder(PhieuXuatEntity order);
}
