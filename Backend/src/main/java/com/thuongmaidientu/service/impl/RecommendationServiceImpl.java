package com.thuongmaidientu.service.impl;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import com.thuongmaidientu.dto.rec.RecommendationDtos.EventRequest;
import com.thuongmaidientu.dto.rec.RecommendationDtos.ReasonResponse;
import com.thuongmaidientu.dto.rec.RecommendationDtos.RecommendationResponse;
import com.thuongmaidientu.dto.rec.RecommendationDtos.RecommendedItemResponse;
import com.thuongmaidientu.dto.rec.RecommendationDtos.ScoreItemResponse;
import com.thuongmaidientu.dto.rec.RecommendationDtos.ScoreServiceRequest;
import com.thuongmaidientu.dto.rec.RecommendationDtos.ScoreServiceResponse;
import com.thuongmaidientu.dto.response.ProductResponse;
import com.thuongmaidientu.entity.CTPhieuXuat;
import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.entity.ProductEntity;
import com.thuongmaidientu.entity.RecommendationEventEntity;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.entity.UserPrefEntity;
import com.thuongmaidientu.entity.UserPrefId;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.repository.ProductRepository;
import com.thuongmaidientu.repository.RecommendationEventRepository;
import com.thuongmaidientu.repository.UserPrefRepository;
import com.thuongmaidientu.repository.UserRepository;
import com.thuongmaidientu.service.ProductService;
import com.thuongmaidientu.service.RecommendationService;
import com.thuongmaidientu.statusEnum.AccountRole;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class RecommendationServiceImpl implements RecommendationService {

    private static final List<String> ASPECTS = List.of(
            "SCREEN", "PERFORMANCE", "BATTERY", "CAMERA",
            "DESIGN", "STORAGE", "AUDIO_CONNECTIVITY", "PRICE");

    private static final Set<String> EVENTS = Set.of("click", "save", "add_to_cart", "purchase");
    private static final String IMPRESSION = "impression";

    private static final Map<String, Double> EVENT_GAIN = Map.of(
            "click", 1.0,
            "save", 2.0,
            "add_to_cart", 2.5,
            "purchase", 4.0);

    private final KhachHangRepository customerRepository;
    private final UserPrefRepository userPrefRepository;
    private final RecommendationEventRepository eventRepository;
    private final ProductRepository productRepository;
    private final ProductService productService;
    private final NamedParameterJdbcTemplate jdbc;

    @Qualifier("recRestClient")
    private final RestClient recClient;

    @Qualifier("recFeatureConfig")
    private final String featureConfig;

    @Override
    @Transactional(readOnly = true)
    public Integer resolveCustomerId(String email) {
        KhachHangEntity account = customerRepository.findByEmail(email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Không tìm thấy tài khoản đang đăng nhập"));
        final int customerId;
        try {
            customerId = Math.toIntExact(account.getMaKhachHang());
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "ID khách hàng không hợp lệ", ex);
        }
        if (!customerRepository.existsById((long) customerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Tài khoản chưa được liên kết với hồ sơ khách hàng");
        }
        return customerId;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Double> getPreferences(String email) {
        Integer customerId = resolveCustomerId(email);
        Map<String, Double> result = new LinkedHashMap<>();
        userPrefRepository.findAllById_IdUserOrderById_AspectAsc(customerId)
                .forEach(pref -> {
                    String asp = pref.getId().getAspect();
                    if (ASPECTS.contains(asp)) {
                        result.put(asp, pref.getWeight() == null ? 0.0 : pref.getWeight().doubleValue());
                    }
                });
        return result;
    }

    @Override
    @Transactional
    public Map<String, Double> savePreferences(String email, Map<String, Double> weights) {
        Integer customerId = resolveCustomerId(email);

        KhachHangEntity customer = customerRepository.findById((long) customerId).get();
        if (weights == null || weights.isEmpty()) {
            throw badRequest("weights không được để trống");
        }
        if (weights.size() > ASPECTS.size()) {
            throw badRequest("Chỉ được gửi tối đa " + ASPECTS.size() + " aspect");
        }

        Map<String, Double> normalized = normalizeWeights(weights);
        for (Map.Entry<String, Double> entry : normalized.entrySet()) {
            UserPrefId id = new UserPrefId(customerId, entry.getKey());
            UserPrefEntity preference = userPrefRepository.findById(id).orElseGet(UserPrefEntity::new);
            preference.setId(id);
            preference.setUser(customer);
            preference.setWeight(entry.getValue().floatValue());
            userPrefRepository.save(preference);
        }
        return getPreferences(email);
    }

    @Override
    @Transactional
    public RecommendationResponse recommend(String email, String sessionId,
            Map<String, Double> inlineWeights, int k, List<Integer> excludeIds) {
        Integer customerId = resolveCustomerId(email);

        if (k < 1 || k > 20) {
            throw badRequest("k phải nằm trong [1,20]");
        }
        if (excludeIds != null && excludeIds.stream().anyMatch(id -> id == null || id <= 0)) {
            throw badRequest("exclude chứa id sản phẩm không hợp lệ");
        }

        String effectiveSession = sessionId;
        if (customerId == null && (effectiveSession == null || effectiveSession.isBlank())) {
            effectiveSession = UUID.randomUUID().toString();
        }

        Map<String, Double> weights;
        if (inlineWeights != null && !inlineWeights.isEmpty()) {
            weights = normalizeWeights(inlineWeights);
        } else if (customerId != null) {
            Map<String, Double> savedPrefs = getPreferences(email);
            boolean hasPositive = savedPrefs.values().stream().anyMatch(v -> v != null && v > 0.0);
            weights = hasPositive ? savedPrefs : inferRuntimeWeights(email, effectiveSession);
        } else {
            weights = inferRuntimeWeights(null, effectiveSession);
        }

        String cohortKey = customerId != null ? "u" + customerId : "s" + effectiveSession;
        String variant = Math.floorMod(cohortKey.hashCode(), 10) == 0 ? "tier0" : "auto";
        List<Integer> safeExclude = excludeIds == null ? List.of() : excludeIds;

        ScoreServiceResponse scoreResponse;
        try {
            scoreResponse = recClient.post()
                    .uri("/score")
                    .body(new ScoreServiceRequest(weights, k, variant, safeExclude))
                    .retrieve()
                    .body(ScoreServiceResponse.class);
            if (scoreResponse == null || scoreResponse.items() == null || scoreResponse.items().isEmpty()) {
                log.warn("rec-service trả về rỗng, chuyển sang fallback tuyến tính trong DB");
                scoreResponse = fallbackScoreFromDb(weights, k, safeExclude);
            }
        } catch (RestClientException ex) {
            log.warn("rec-service lỗi/timeout ({}), kích hoạt fallback nội bộ", ex.getMessage());
            scoreResponse = fallbackScoreFromDb(weights, k, safeExclude);
        }

        List<Integer> rankedIds = scoreResponse.items().stream()
                .map(ScoreItemResponse::idSp)
                .distinct()
                .toList();
        List<ProductResponse> products = rankedIds.isEmpty()
                ? List.of()
                : productService.findProductsForRecommendation(rankedIds);
        Map<Integer, ProductResponse> productById = products.stream()
                .collect(Collectors.toMap(ProductResponse::getId, Function.identity(), (a, b) -> a));
        Map<Integer, ProductEntity> productEntityById = rankedIds.isEmpty()
                ? Map.of()
                : productRepository.findRecommendationProductEntitiesByIds(rankedIds).stream()
                        .collect(Collectors.toMap(ProductEntity::getId, Function.identity(), (a, b) -> a));

        List<RecommendedItemResponse> responseItems = new ArrayList<>();
        List<Integer> finalRankedIds = new ArrayList<>();
        for (ScoreItemResponse scored : scoreResponse.items()) {
            ProductResponse product = productById.get(scored.idSp());
            ProductEntity productEntity = productEntityById.get(scored.idSp());
            if (product == null || productEntity == null) {
                continue;
            }
            responseItems.add(new RecommendedItemResponse(
                    scored.idSp(), scored.score(),
                    scored.reasons() == null ? List.of() : scored.reasons(), product));
            finalRankedIds.add(scored.idSp());
        }

        String effectiveCfg = scoreResponse.cfg() == null ? "fallback_linear" : scoreResponse.cfg();
        String currentInteractionMarker = findLatestInteractionMarker(customerId, effectiveSession);
        String currentSignature = buildContextSignature(weights, safeExclude, effectiveCfg, currentInteractionMarker);

        boolean isDuplicateImpression = false;
        String activeRequestId = UUID.randomUUID().toString();

        Optional<RecommendationEventEntity> lastImpOpt = findLatestImpression(customerId, effectiveSession);
        if (!finalRankedIds.isEmpty() && lastImpOpt.isPresent()) {
            RecommendationEventEntity lastImp = lastImpOpt.get();
            List<Integer> prevRankedIds = eventRepository.findImpressionProductIdsByRequestId(lastImp.getRequestId());

            String prevSignature = buildContextSignature(
                    lastImp.getWeights(),
                    safeExclude,
                    lastImp.getCfg(),
                    currentInteractionMarker);

            boolean sameProducts = prevRankedIds.equals(finalRankedIds);
            boolean sameContext = currentSignature.equals(prevSignature);

            if (sameProducts && sameContext) {
                isDuplicateImpression = true;
                if (lastImp.getRequestId() != null) {
                    activeRequestId = lastImp.getRequestId();
                }
            }
        }

        if (!isDuplicateImpression && !responseItems.isEmpty()) {
            KhachHangEntity userRef = customerId != null
                    ? customerRepository.findById((long) customerId).orElse(null)
                    : null;

            List<RecommendationEventEntity> impressions = new ArrayList<>();
            for (int i = 0; i < responseItems.size(); i++) {
                RecommendedItemResponse item = responseItems.get(i);
                ProductEntity productEntity = productEntityById.get(item.idSp());
                if (productEntity == null) {
                    continue;
                }
                RecommendationEventEntity impression = new RecommendationEventEntity();
                impression.setUser(userRef);
                impression.setSessionId(effectiveSession);
                impression.setProduct(productEntity);
                impression.setEvent(IMPRESSION);
                impression.setPosition(i + 1);
                impression.setRequestId(activeRequestId);
                impression.setWeights(weights);
                impression.setCfg(effectiveCfg);
                impressions.add(impression);
            }
            if (!impressions.isEmpty()) {
                eventRepository.saveAll(impressions);
            }
        }

        return new RecommendationResponse(activeRequestId, effectiveSession, scoreResponse.cfg(), responseItems);
    }

    private Map<String, Double> inferRuntimeWeights(String email, String sessionId) {
        Integer customerId = resolveCustomerId(email);

        List<RecommendationEventEntity> recentEvents = List.of();
        if (customerId != null) {
            recentEvents = eventRepository.findTop30ByUser_MaKhachHangAndEventInOrderByTsDesc(customerId, EVENTS);
        }
        if (recentEvents.isEmpty() && sessionId != null && !sessionId.isBlank()) {
            recentEvents = eventRepository.findTop30BySessionIdAndEventInOrderByTsDesc(sessionId, EVENTS);
        }
        if (recentEvents.isEmpty()) {
            return Map.of();
        }

        // Gộp độ quan tâm theo từng sản phẩm kèm suy giảm theo độ mới (event mới hơn
        // trọng số cao hơn)
        Map<Integer, Double> itemAffinity = new LinkedHashMap<>();
        for (int i = 0; i < recentEvents.size(); i++) {
            RecommendationEventEntity ev = recentEvents.get(i);
            if (ev.getProduct() == null || ev.getProduct().getId() == null) {
                continue;
            }
            double gain = EVENT_GAIN.getOrDefault(ev.getEvent().toLowerCase(Locale.ROOT), 1.0);
            double recencyDecay = Math.pow(0.92, i);
            itemAffinity.merge(ev.getProduct().getId(), gain * recencyDecay, Double::sum);
        }
        if (itemAffinity.isEmpty()) {
            return Map.of();
        }

        // Lấy điểm từng khía cạnh của các sản phẩm khách đã tương tác từ
        // product_item_feature
        String sql = """
                SELECT id_sp, aspect, score
                FROM product_item_feature
                WHERE config = :cfg
                  AND id_sp IN (:ids)
                  AND aspect IN (:aspects)
                """;
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("cfg", featureConfig)
                .addValue("ids", new ArrayList<>(itemAffinity.keySet()))
                .addValue("aspects", ASPECTS);

        List<Map<String, Object>> rows = jdbc.queryForList(sql, params);
        if (rows.isEmpty()) {
            return Map.of();
        }

        Map<String, Double> weightedSum = new HashMap<>();
        Map<String, Double> totalAffinity = new HashMap<>();
        for (Map<String, Object> row : rows) {
            Object rawId = row.get("id_sp");
            Object rawAspect = row.get("aspect");
            Object rawScore = row.get("score");

            if (!(rawId instanceof Number idNum) || rawAspect == null || !(rawScore instanceof Number scoreNum)) {
                continue;
            }

            int pid = idNum.intValue();
            String asp = String.valueOf(rawAspect).toUpperCase(Locale.ROOT);
            if (!ASPECTS.contains(asp)) {
                continue;
            }

            double aff = itemAffinity.getOrDefault(pid, 0.0);
            if (aff <= 0.0) {
                continue;
            }

            double score = scoreNum.doubleValue();
            double positiveSignal = Math.max(0.0, score - 3.0);
            weightedSum.merge(asp, aff * positiveSignal, Double::sum);
            totalAffinity.merge(asp, aff, Double::sum);
        }

        double maxSignal = 0.0;
        Map<String, Double> rawSignal = new LinkedHashMap<>();
        for (String asp : ASPECTS) {
            double denom = totalAffinity.getOrDefault(asp, 0.0);
            double val = denom > 0.0 ? weightedSum.getOrDefault(asp, 0.0) / denom : 0.0;
            rawSignal.put(asp, val);
            if (val > maxSignal) {
                maxSignal = val;
            }
        }
        if (maxSignal <= 1e-6) {
            return Map.of();
        }

        // Quy đổi về thang [0, 5] tương thích chuẩn weights của hệ thống
        Map<String, Double> inferred = new LinkedHashMap<>();
        for (String asp : ASPECTS) {
            double scaled = Math.round((rawSignal.get(asp) / maxSignal) * 5.0 * 10.0) / 10.0;
            if (scaled >= 1.0) {
                inferred.put(asp, scaled);
            }
        }
        return inferred;
    }

    private ScoreServiceResponse fallbackScoreFromDb(Map<String, Double> weights, int k, List<Integer> excludeIds) {
        Map<String, Double> activeW = new LinkedHashMap<>();
        if (weights != null) {
            weights.forEach((asp, val) -> {
                if (ASPECTS.contains(asp) && val != null && val > 0.0) {
                    activeW.put(asp, val);
                }
            });
        }
        boolean hasWeights = !activeW.isEmpty();
        if (!hasWeights) {
            for (String asp : ASPECTS) {
                activeW.put(asp, 1.0);
            }
        }

        String sql = """
                SELECT f.id_sp AS "idSp", f.aspect AS "aspect", f.score AS "score"
                FROM product_item_feature f
                JOIN sanpham s ON s.masp = f.id_sp
                WHERE f.config = :cfg
                  AND f.aspect IN (:aspects)
                  AND s.status = 1
                  AND s.trash = 'active'
                """;
        List<Map<String, Object>> rows = jdbc.queryForList(sql, new MapSqlParameterSource()
                .addValue("cfg", featureConfig)
                .addValue("aspects", ASPECTS));

        Set<Integer> skip = Set.copyOf(excludeIds);
        Map<Integer, Map<String, Double>> itemScores = new LinkedHashMap<>();
        for (Map<String, Object> r : rows) {
            Object rawPid = r.get("idSp");
            Object rawScore = r.get("score");
            Object rawAspect = r.get("aspect");
            if (!(rawPid instanceof Number pidNum) || !(rawScore instanceof Number scoreNum) || rawAspect == null) {
                continue;
            }
            int pid = pidNum.intValue();
            if (skip.contains(pid)) {
                continue;
            }
            String asp = String.valueOf(rawAspect).toUpperCase(Locale.ROOT);
            itemScores.computeIfAbsent(pid, id -> new HashMap<>())
                    .put(asp, scoreNum.doubleValue());
        }

        double totalW = activeW.values().stream().mapToDouble(Double::doubleValue).sum();
        List<ScoreItemResponse> ranked = itemScores.entrySet().stream()
                .map(entry -> {
                    int pid = entry.getKey();
                    Map<String, Double> fMap = entry.getValue();
                    double utility = 0.0;
                    List<ReasonResponse> reasons = new ArrayList<>();

                    for (Map.Entry<String, Double> we : activeW.entrySet()) {
                        String asp = we.getKey();
                        double wNorm = we.getValue() / 5.0;
                        double fNorm = (fMap.getOrDefault(asp, 3.0) - 3.0) / 2.0;
                        double contrib = wNorm * fNorm;
                        utility += (we.getValue() / totalW) * ((fMap.getOrDefault(asp, 3.0) - 1.0) / 4.0);
                        if (hasWeights && contrib > 0.0) {
                            reasons.add(new ReasonResponse(asp, Math.round(contrib * 1000.0) / 1000.0));
                        }
                    }
                    reasons.sort(Comparator.comparingDouble(ReasonResponse::contribution).reversed());
                    List<ReasonResponse> topReasons = reasons.size() > 2 ? reasons.subList(0, 2) : reasons;
                    return new ScoreItemResponse(pid, Math.round(utility * 10000.0) / 10000.0, topReasons);
                })
                .sorted(Comparator.comparingDouble(ScoreItemResponse::score).reversed()
                        .thenComparingInt(ScoreItemResponse::idSp))
                .limit(k)
                .toList();

        String fallbackCfg = hasWeights ? "fallback_linear:" + featureConfig : "fallback_quality:" + featureConfig;
        return new ScoreServiceResponse(fallbackCfg, ranked);
    }

    @Override
    @Transactional
    public void logEvent(String email, String headerSessionId, EventRequest request) {
        Integer customerId = resolveCustomerId(email);

        log.info("Thuc hien ghi log");
        if (customerId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bạn cần đăng nhập để ghi nhận hành vi");
        }

        if (request == null || request.idSp() == null || request.idSp() <= 0 || request.event() == null) {
            throw badRequest("idSp/event không hợp lệ");
        }
        String eventName = request.event().trim().toLowerCase(Locale.ROOT);
        if (!EVENTS.contains(eventName)) {
            throw badRequest("event chỉ nhận click, save, add_to_cart, purchase");
        }

        if ("purchase".equals(eventName)) {
            throw badRequest("Sự kiện purchase chỉ được ghi nhận tự động từ hệ thống đặt hàng");
        }

        Instant antiBurstCutoff = Instant.now().minusSeconds(2);
        if (eventRepository.existsByUser_MaKhachHangAndProduct_IdAndEventAndTsAfter(
                customerId, request.idSp(), eventName, antiBurstCutoff)) {
            return;
        }

        String requestId = normalizeOptional(request.requestId());
        if (requestId != null) {
            try {
                requestId = UUID.fromString(requestId).toString();
            } catch (IllegalArgumentException ex) {
                throw badRequest("requestId phải là UUID hợp lệ");
            }
        }

        // Nhánh hành vi tự nhiên (không đi từ danh sách gợi ý)
        if (requestId == null) {
            // Không spam trong 15 phút
            Instant organicCooldown = Instant.now().minus(15, ChronoUnit.MINUTES);
            if (eventRepository.existsByUser_MaKhachHangAndProduct_IdAndEventAndRequestIdIsNullAndTsAfter(
                    customerId, request.idSp(), eventName, organicCooldown)) {
                return;
            }

            ProductEntity product = productRepository.findActiveRecommendationProductById(request.idSp())
                    .orElseThrow(() -> badRequest("Không tìm thấy sản phẩm đang kinh doanh"));

            RecommendationEventEntity organic = new RecommendationEventEntity();
            organic.setUser(customerRepository.findById((long) customerId).get());
            organic.setProduct(product);
            organic.setEvent(eventName);
            organic.setCfg("organic");
            eventRepository.save(organic);
            return;
        }

        // Nhánh hành vi từ danh sách gợi ý (Có requestId)
        RecommendationEventEntity impression = eventRepository
                .findFirstByRequestIdAndProduct_IdAndEventOrderByTsAsc(requestId, request.idSp(), IMPRESSION)
                .orElseThrow(() -> badRequest("requestId/sản phẩm không tồn tại trong danh sách đã hiển thị"));

        Integer impressionOwner = impression.getUser() == null
                ? null
                : impression.getUser().getMaKhachHang();
        if (impressionOwner == null || !impressionOwner.equals(customerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Impression thuộc về tài khoản khách hàng khác");
        }

        // Chống lặp trong cùng 1 requestId
        if (eventRepository.existsByRequestIdAndProduct_IdAndEvent(requestId, request.idSp(), eventName)) {
            return;
        }

        RecommendationEventEntity tracked = new RecommendationEventEntity();
        tracked.setUser(impression.getUser());
        tracked.setProduct(impression.getProduct());
        tracked.setEvent(eventName);
        tracked.setPosition(impression.getPosition());
        tracked.setRequestId(requestId);
        tracked.setWeights(impression.getWeights());
        tracked.setCfg(impression.getCfg());
        eventRepository.save(tracked);
    }

    @Override
    @Transactional
    public void logPurchaseFromOrder(PhieuXuatEntity order) {
        if (order == null || order.getKhachHangMua() == null || order.getPhieuxuatList() == null) {
            return;
        }

        Integer customerId = order.getKhachHangMua().getMaKhachHang();
        KhachHangEntity customer = customerRepository.findById((long) customerId).get();

        for (CTPhieuXuat detail : order.getPhieuxuatList()) {
            ProductEntity product = detail.getPhienBanSanPhamXuat().getSanPham();
            if (product == null) {
                continue;
            }

            // Tìm impression gần nhất của khách hàng này cho sản phẩm đó trong vòng 7 ngày
            // qua
            Instant sevenDaysAgo = Instant.now().minus(7, ChronoUnit.DAYS);
            Optional<RecommendationEventEntity> recentImpression = eventRepository
                    .findFirstByUser_MaKhachHangAndProduct_IdAndEventAndTsAfterOrderByTsDesc(
                            customerId, product.getId(), IMPRESSION, sevenDaysAgo);

            RecommendationEventEntity purchaseEvent = new RecommendationEventEntity();
            purchaseEvent.setUser(customer);
            purchaseEvent.setProduct(product);
            purchaseEvent.setEvent("purchase");

            if (recentImpression.isPresent()) {
                RecommendationEventEntity imp = recentImpression.get();
                purchaseEvent.setRequestId(imp.getRequestId());
                purchaseEvent.setPosition(imp.getPosition());
                purchaseEvent.setWeights(imp.getWeights());
                purchaseEvent.setCfg(imp.getCfg());
            } else {
                purchaseEvent.setCfg("organic");
            }

            eventRepository.save(purchaseEvent);
        }
    }

    private Map<String, Double> normalizeWeights(Map<String, Double> weights) {
        Map<String, Double> normalized = new LinkedHashMap<>();
        for (Map.Entry<String, Double> entry : weights.entrySet()) {
            if (entry.getKey() == null || entry.getKey().isBlank()) {
                throw badRequest("Aspect không được để trống");
            }
            String aspect = entry.getKey().trim().toUpperCase(Locale.ROOT);
            if (!ASPECTS.contains(aspect)) {
                throw badRequest("Aspect không hợp lệ: " + entry.getKey());
            }
            Double value = entry.getValue();
            if (value == null || !Double.isFinite(value) || value < 0 || value > 5) {
                throw badRequest("Weight của " + aspect + " phải là số hữu hạn trong [0,5]");
            }
            if (normalized.putIfAbsent(aspect, value) != null) {
                throw badRequest("Aspect bị lặp sau chuẩn hóa: " + aspect);
            }
        }
        return normalized;
    }

    private Optional<RecommendationEventEntity> findLatestImpression(Integer customerId, String sessionId) {
        if (customerId != null) {
            return eventRepository.findFirstByUser_MaKhachHangAndEventOrderByTsDesc(customerId, IMPRESSION);
        }
        if (sessionId != null && !sessionId.isBlank()) {
            return eventRepository.findFirstBySessionIdAndEventOrderByTsDesc(sessionId, IMPRESSION);
        }
        return Optional.empty();
    }

    private String findLatestInteractionMarker(Integer customerId, String sessionId) {
        Optional<RecommendationEventEntity> latestEvent = Optional.empty();
        if (customerId != null) {
            latestEvent = eventRepository.findFirstByUser_MaKhachHangAndEventInOrderByTsDesc(customerId, EVENTS);
        }
        if (latestEvent.isEmpty() && sessionId != null && !sessionId.isBlank()) {
            latestEvent = eventRepository.findFirstBySessionIdAndEventInOrderByTsDesc(sessionId, EVENTS);
        }
        if (latestEvent.isEmpty()) {
            return "none";
        }
        RecommendationEventEntity ev = latestEvent.get();
        long tsMillis = ev.getTs() == null ? 0L : ev.getTs().toEpochMilli();
        return ev.getId() + ":" + ev.getEvent() + ":" + tsMillis;
    }

    private String buildContextSignature(
            Map<String, Double> weights,
            List<Integer> safeExclude,
            String cfg,
            String interactionMarker) {
        StringBuilder sb = new StringBuilder();
        sb.append("cfg=").append(cfg == null ? "" : cfg);
        sb.append("|w=");
        for (String asp : ASPECTS) {
            if (weights != null && weights.containsKey(asp) && weights.get(asp) != null) {
                sb.append(asp).append("=").append(weights.get(asp)).append(",");
            }
        }
        sb.append("|ex=").append(safeExclude == null ? List.of() : safeExclude);
        sb.append("|act=").append(interactionMarker);
        return sb.toString();
    }

    private static String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String result = value.trim();
        if (result.length() > 64) {
            throw badRequest("Session/request id tối đa 64 ký tự");
        }
        return result;
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}