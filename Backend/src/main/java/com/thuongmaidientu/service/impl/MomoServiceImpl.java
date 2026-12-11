package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.MomoMapper;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import java.net.http.HttpClient;

import com.thuongmaidientu.dto.request.MomoRequest;
import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.repository.MomoRepository;
import com.thuongmaidientu.service.MomoService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class MomoServiceImpl implements MomoService {
	@Value("${payment.momo.endpoint}")
	private String endpoint;

	@Value("${payment.momo.partner-code}")
	private String partnerCode;

	@Value("${payment.momo.access-key}")
	private String accessKey;

	@Value("${payment.momo.secret-key}")
	private String secretKey;

	@Value("${payment.momo.redirect-url}")
	private String redirectUrl;

	@Value("${payment.momo.ipn-url}")
	private String ipnUrl;

	private final MomoMapper momoMapper;

	private final MomoRepository momoRepository;

	@Override
	public boolean insertMomo(MomoRequest request) {
		return momoRepository.save(momoMapper.toEntity(request)) != null;
	}

	@Override
	public String createPaymentUrl(PhieuXuatEntity order, String requestType) {
		String orderId = order.getCodeCart(); // Dùng chung mã đơn với hệ thống
		String requestId = orderId + "_" + System.currentTimeMillis();
		long amount = order.getTongTien().longValue();
		String orderInfo = "Thanh toan don hang " + orderId;
		String extraData = "";

		String rawHash = "accessKey=" + accessKey
				+ "&amount=" + amount
				+ "&extraData=" + extraData
				+ "&ipnUrl=" + ipnUrl
				+ "&orderId=" + orderId
				+ "&orderInfo=" + orderInfo
				+ "&partnerCode=" + partnerCode
				+ "&redirectUrl=" + redirectUrl
				+ "&requestId=" + requestId
				+ "&requestType=" + requestType;

		String signature = hmacSHA256(secretKey, rawHash);

		Map<String, Object> payload = new HashMap<>();
		payload.put("partnerCode", partnerCode);
		payload.put("partnerName", "HVL Shop");
		payload.put("storeId", "HVLShopStore");
		payload.put("requestId", requestId);
		payload.put("amount", amount);
		payload.put("orderId", orderId);
		payload.put("orderInfo", orderInfo);
		payload.put("redirectUrl", redirectUrl);
		payload.put("ipnUrl", ipnUrl);
		payload.put("lang", "vi");
		payload.put("extraData", extraData);
		payload.put("requestType", requestType);
		payload.put("signature", signature);

		HttpHeaders headers = new HttpHeaders();
		headers.setContentType(MediaType.APPLICATION_JSON);
		headers.setAccept(List.of(MediaType.APPLICATION_JSON));
		headers.set("User-Agent",
				"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");

		headers.setContentType(MediaType.APPLICATION_JSON);
		HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, headers);

		HttpClient httpClient = HttpClient.newBuilder()
				.connectTimeout(Duration.ofSeconds(10))
				.build();
		RestTemplate restTemplate = new RestTemplate(new JdkClientHttpRequestFactory(httpClient));

		log.info(
				"[MoMo Create] endpoint={}, orderId={}, requestId={}, amount={}, requestType={}, ipnUrl={}, redirectUrl={}",
				endpoint, orderId, requestId, amount, requestType, ipnUrl, redirectUrl);
		log.debug("[MoMo Create] rawHash={}, signature={}, payload={}", rawHash, signature, payload);

		ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
				endpoint,
				HttpMethod.POST,
				entity,
				new ParameterizedTypeReference<Map<String, Object>>() {
				});

		Map<String, Object> body = response.getBody();
		log.info("[MoMo Create Response] status={}, body={}", response.getStatusCode(), body);

		if (body != null && body.get("payUrl") != null) {
			return body.get("payUrl").toString();
		}
		throw new IllegalStateException("Không thể tạo link thanh toán MoMo: " + body);
	}

	@Override
	public boolean verifyIpnSignature(Map<String, Object> payload) {
		Object receivedSigObj = payload.get("signature");
		if (receivedSigObj == null) {
			return false;
		}
		String receivedSignature = receivedSigObj.toString();

		String rawHash = "accessKey=" + accessKey
				+ "&amount=" + payload.getOrDefault("amount", "")
				+ "&extraData=" + payload.getOrDefault("extraData", "")
				+ "&message=" + payload.getOrDefault("message", "")
				+ "&orderId=" + payload.getOrDefault("orderId", "")
				+ "&orderInfo=" + payload.getOrDefault("orderInfo", "")
				+ "&orderType=" + payload.getOrDefault("orderType", "")
				+ "&partnerCode=" + payload.getOrDefault("partnerCode", "")
				+ "&payType=" + payload.getOrDefault("payType", "")
				+ "&requestId=" + payload.getOrDefault("requestId", "")
				+ "&responseTime=" + payload.getOrDefault("responseTime", "")
				+ "&resultCode=" + payload.getOrDefault("resultCode", "")
				+ "&transId=" + payload.getOrDefault("transId", "");

		String calculatedSignature = hmacSHA256(secretKey, rawHash);
		boolean matched = calculatedSignature.equalsIgnoreCase(receivedSignature);
		if (!matched) {
			log.warn("[MoMo IPN] Signature mismatch for orderId={}, received={}, calculated={}, rawHash={}",
					payload.get("orderId"), receivedSignature, calculatedSignature, rawHash);
		}
		return matched;
	}

	private String hmacSHA256(String key, String data) {
		try {
			Mac hmac256 = Mac.getInstance("HmacSHA256");
			SecretKeySpec secretKeySpec = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
			hmac256.init(secretKeySpec);
			byte[] result = hmac256.doFinal(data.getBytes(StandardCharsets.UTF_8));
			StringBuilder sb = new StringBuilder(result.length * 2);
			for (byte b : result) {
				sb.append(String.format("%02x", b));
			}
			return sb.toString();
		} catch (Exception e) {
			throw new IllegalStateException("Lỗi tạo chữ ký HMAC-SHA256 cho MoMo", e);
		}
	}
}
