package com.thuongmaidientu.service;

import java.util.Map;

import com.thuongmaidientu.dto.request.MomoRequest;
import com.thuongmaidientu.entity.PhieuXuatEntity;

public interface MomoService {

	boolean insertMomo(MomoRequest request);

	String createPaymentUrl(PhieuXuatEntity order, String requestType);

	boolean verifyIpnSignature(Map<String, Object> payload);
}
