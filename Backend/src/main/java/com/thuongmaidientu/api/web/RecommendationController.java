package com.thuongmaidientu.api.web;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.thuongmaidientu.dto.rec.RecommendationDtos.EventRequest;
import com.thuongmaidientu.dto.rec.RecommendationDtos.PreferencesRequest;
import com.thuongmaidientu.dto.rec.RecommendationDtos.RecommendationResponse;
import com.thuongmaidientu.service.KhachHangService;
import com.thuongmaidientu.service.RecommendationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/rec")
@RequiredArgsConstructor
public class RecommendationController {

    private final RecommendationService recommendationService;

    @PutMapping("/prefs")
    public Map<String, Double> savePreferences(@Valid @RequestBody PreferencesRequest request,
            Authentication authentication) {
        return recommendationService.savePreferences(currentUser(authentication), request.weights());
    }

    @GetMapping("/prefs")
    public Map<String, Double> getPreferences(Authentication authentication) {
        return recommendationService.getPreferences(currentUser(authentication));
    }

    @GetMapping
    public RecommendationResponse recommend(
            @RequestParam(defaultValue = "5") int k,
            @RequestParam(required = false) String w,
            @RequestParam(required = false) List<Integer> exclude, Authentication authentication) {

        if (k < 1 || k > 20) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "k phải nằm trong [1,20]");
        }
        String email = currentUser(authentication);
        return recommendationService.recommend(
                email, null, parseInlineWeights(w), k,
                exclude == null ? List.of() : exclude);
    }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logEvent(@Valid @RequestBody EventRequest request, Authentication authentication) {
        String email = currentUser(authentication);
        recommendationService.logEvent(email, null, request);
    }

    private String currentUser(Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalStateException(
                    "Không xác định được người dùng hiện tại");
        }

        String email = authentication.getName();

        return email;
    }

    private static Map<String, Double> parseInlineWeights(String raw) {
        Map<String, Double> result = new LinkedHashMap<>();
        if (raw == null || raw.isBlank()) {
            return result;
        }
        for (String token : raw.split(",", -1)) {
            String[] pair = token.split(":", -1);
            if (pair.length != 2 || pair[0].isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "w sai định dạng. Ví dụ: BATTERY:5,CAMERA:3");
            }
            String aspect = pair[0].trim().toUpperCase(Locale.ROOT);
            final double weight;
            try {
                weight = Double.parseDouble(pair[1].trim());
            } catch (NumberFormatException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "weight phải là số", ex);
            }
            if (!Double.isFinite(weight) || weight < 0 || weight > 5) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "weight phải nằm trong [0,5]");
            }
            if (result.putIfAbsent(aspect, weight) != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Aspect bị lặp: " + aspect);
            }
        }
        return result;
    }
}
