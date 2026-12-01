package com.thuongmaidientu.service;

import java.util.Map;

import com.thuongmaidientu.dto.request.VNPayRequest;
import com.thuongmaidientu.entity.PhieuXuatEntity;

public interface VNPayService {

	boolean insertVNPay(VNPayRequest request);

	String createPaymentUrl(PhieuXuatEntity order, String ipAddr);

	boolean verifyIpnSignature(Map<String, String> params);
}
