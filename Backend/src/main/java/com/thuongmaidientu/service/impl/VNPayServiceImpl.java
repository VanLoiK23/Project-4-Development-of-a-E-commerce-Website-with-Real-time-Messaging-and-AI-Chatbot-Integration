package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.VNPayMapper;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TimeZone;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.thuongmaidientu.dto.request.VNPayRequest;
import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.repository.VNPayRepository;
import com.thuongmaidientu.service.VNPayService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class VNPayServiceImpl implements VNPayService {

	@Value("${payment.vnpay.tmn-code}")
	private String tmnCode;

	@Value("${payment.vnpay.hash-secret}")
	private String hashSecret;

	@Value("${payment.vnpay.pay-url}")
	private String payUrl;

	@Value("${payment.vnpay.return-url}")
	private String returnUrl;

	@Value("${payment.vnpay.ipn-url}")
	private String ipnUrl;

	private final VNPayMapper vnPayMapper;

	private final VNPayRepository vnPayRepository;

	@Override
	public boolean insertVNPay(VNPayRequest request) {
		return vnPayRepository.save(vnPayMapper.toEntity(request)) != null;
	}

	@Override
	public String createPaymentUrl(PhieuXuatEntity order, String ipAddr) {
		String txnRef = order.getCodeCart(); 
		long amountInVnp = order.getTongTien().longValue() * 100L;

		TimeZone vnTimeZone = TimeZone.getTimeZone("Asia/Ho_Chi_Minh");
		SimpleDateFormat formatter = new SimpleDateFormat("yyyyMMddHHmmss");
		formatter.setTimeZone(vnTimeZone);

		Calendar calendar = Calendar.getInstance(vnTimeZone);
		String createDate = formatter.format(calendar.getTime());

		calendar.add(Calendar.MINUTE, 15);
		String expireDate = formatter.format(calendar.getTime());

		Map<String, String> vnpParams = new HashMap<>();
		vnpParams.put("vnp_Version", "2.1.0");
		vnpParams.put("vnp_Command", "pay");
		vnpParams.put("vnp_TmnCode", tmnCode);
		vnpParams.put("vnp_Amount", String.valueOf(amountInVnp));
		vnpParams.put("vnp_CurrCode", "VND");
		vnpParams.put("vnp_TxnRef", txnRef);
		vnpParams.put("vnp_OrderInfo", "Thanh toan don hang " + txnRef);
		vnpParams.put("vnp_OrderType", "other");
		vnpParams.put("vnp_Locale", "vn");
		vnpParams.put("vnp_ReturnUrl", returnUrl);
		vnpParams.put("vnp_IpAddr", (ipAddr != null && !ipAddr.isBlank()) ? ipAddr : "127.0.0.1");
		vnpParams.put("vnp_CreateDate", createDate);
		vnpParams.put("vnp_ExpireDate", expireDate);

		List<String> fieldNames = new ArrayList<>(vnpParams.keySet());
		Collections.sort(fieldNames);

		StringBuilder hashData = new StringBuilder();
		StringBuilder query = new StringBuilder();

		for (int i = 0; i < fieldNames.size(); i++) {
			String fieldName = fieldNames.get(i);
			String fieldValue = vnpParams.get(fieldName);
			if (fieldValue != null && !fieldValue.isEmpty()) {
				String encodedName = URLEncoder.encode(fieldName, StandardCharsets.US_ASCII);
				String encodedValue = URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII);

				hashData.append(fieldName).append("=").append(encodedValue);
				query.append(encodedName).append("=").append(encodedValue);

				if (i < fieldNames.size() - 1) {
					hashData.append("&");
					query.append("&");
				}
			}
		}

		String secureHash = hmacSHA512(hashSecret, hashData.toString());
		query.append("&vnp_SecureHash=").append(secureHash);

		return payUrl + "?" + query;
	}

	@Override
	public boolean verifyIpnSignature(Map<String, String> params) {
		String receivedHash = params.get("vnp_SecureHash");
		if (receivedHash == null || receivedHash.isBlank()) {
			return false;
		}

		Map<String, String> fieldsToHash = new HashMap<>(params);
		fieldsToHash.remove("vnp_SecureHash");
		fieldsToHash.remove("vnp_SecureHashType");

		List<String> fieldNames = new ArrayList<>(fieldsToHash.keySet());
		Collections.sort(fieldNames);

		StringBuilder hashData = new StringBuilder();
		for (int i = 0; i < fieldNames.size(); i++) {
			String fieldName = fieldNames.get(i);
			String fieldValue = fieldsToHash.get(fieldName);
			if (fieldValue != null && !fieldValue.isEmpty()) {
				hashData.append(fieldName)
						.append("=")
						.append(URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII));
				if (i < fieldNames.size() - 1) {
					hashData.append("&");
				}
			}
		}

		String calculatedHash = hmacSHA512(hashSecret, hashData.toString());
		return calculatedHash.equalsIgnoreCase(receivedHash);
	}

	private String hmacSHA512(String key, String data) {
		try {
			Mac hmac512 = Mac.getInstance("HmacSHA512");
			SecretKeySpec secretKeySpec = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA512");
			hmac512.init(secretKeySpec);
			byte[] result = hmac512.doFinal(data.getBytes(StandardCharsets.UTF_8));
			StringBuilder sb = new StringBuilder(result.length * 2);
			for (byte b : result) {
				sb.append(String.format("%02x", b));
			}
			return sb.toString();
		} catch (Exception e) {
			throw new IllegalStateException("Lỗi tạo chữ ký HMAC-SHA512 cho VNPay", e);
		}
	}

}
