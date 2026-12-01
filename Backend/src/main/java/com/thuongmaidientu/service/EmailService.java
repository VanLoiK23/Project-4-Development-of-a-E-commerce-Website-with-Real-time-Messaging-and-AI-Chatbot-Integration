package com.thuongmaidientu.service;

import com.thuongmaidientu.entity.PhieuXuatEntity;

public interface EmailService {

	boolean sendOTPEmail(String toEmail, String OTP);

	boolean sendResetEmail(String toEmail, String token);

	void sendOrderConfirmationEmail(String toEmail, PhieuXuatEntity phieuXuatEntity);
}
