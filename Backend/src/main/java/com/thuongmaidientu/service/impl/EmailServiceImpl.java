package com.thuongmaidientu.service.impl;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import com.thuongmaidientu.entity.CTPhieuXuat;
import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.service.EmailService;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailServiceImpl implements EmailService {

	private final JavaMailSenderImpl mailSender;

	@Value("${url.front-end}")
	private String url;

	public boolean sendOTPEmail(String toEmail, String OTP) {
		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

			helper.setTo(toEmail);
			helper.setSubject("PhoneShop - Verify your identity");

			StringBuilder htmlContent = new StringBuilder();
			htmlContent.append(
					"<div style='font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #eef0fc; rounded-top: 11px;'>")
					.append("<div style='text-align: center; margin-bottom: 24px;'>")
					.append("<h2 style='color: #5B5FC7; margin: 0; font-size: 22px;'>Project Management System</h2>")
					.append("<p style='color: #00C3FF; font-size: 14px; margin: 5px 0 0 0; font-weight: bold;'>Find your dream job</p>")
					.append("</div>")
					.append("<div style='background-color: #FAFAFB; padding: 24px; border-radius: 11px; text-align: center; border: 1px solid #eef0fc;'>")
					.append("<h3 style='color: #333333; margin-top: 0; font-size: 16px;'>Identity Verification</h3>")
					.append("<p style='color: #666666; font-size: 13px; line-height: 1.6;'>Thank you for choosing my service. Please use the following 6-digit One-Time Password (OTP) to complete your registration procedure. This code is valid for 5 minutes.</p>")
					.append("<div style='margin: 24px 0; padding: 12px; background-color: #E0F7FF; border: 1px dashed #00C3FF; border-radius: 8px; display: inline-block; letter-spacing: 6px; font-size: 26px; font-weight: bold; color: #5B5FC7;'>")
					.append(OTP).append("</div>")
					.append("<p style='color: #999999; font-size: 11px; margin-bottom: 0;'>If you did not request this code, please ignore this email safely.</p>")
					.append("</div>")
					.append("<p style='margin-top: 24px; font-size: 12px; color: #666666; text-align: center;'>Best regards,<br><strong>TechRoute Operations Team</strong></p>")
					.append("</div>");

			helper.setText(htmlContent.toString(), true);

			mailSender.send(message);

			return true;
		} catch (Exception e) {
			e.printStackTrace();
			return false;
		}
	}

	@Override
	public boolean sendResetEmail(String toEmail, String token) {
		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

			String baseUrl = url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
			String resetLink = baseUrl + "/reset-password/" + token;

			helper.setTo(toEmail);
			helper.setSubject("PhoneShop - Đặt lại mật khẩu");

			StringBuilder htmlContent = new StringBuilder();
			htmlContent.append(
					"<div style='font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #eef0fc; border-radius: 11px;'>")
					.append("<h2 style='color: #1e293b; margin-top: 0;'>PhoneShop - Đặt lại mật khẩu</h2>")
					.append("<p style='color: #475569; font-size: 13px; line-height: 1.6;'>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nhấn vào nút bên dưới để tiến hành đổi mật khẩu. Liên kết này có hiệu lực trong <strong>15 phút</strong>.</p>")
					.append("<div style='text-align: center; margin: 28px 0;'>")
					.append("<a href='").append(resetLink)
					.append("' style='background-color: #0284c7; color: #ffffff; padding: 12px 28px; font-weight: bold; text-decoration: none; border-radius: 8px; display: inline-block;'>Đặt lại mật khẩu</a>")
					.append("</div>")
					.append("<p style='color: #64748b; font-size: 12px; line-height: 1.5;'>Nếu nút không hoạt động, hãy sao chép và dán liên kết sau vào trình duyệt:<br><span style='word-break: break-all;'>")
					.append(resetLink).append("</span></p>")
					.append("<p style='color: #94a3b8; font-size: 11px; margin-top: 20px;'>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>")
					.append("</div>");

			helper.setText(htmlContent.toString(), true);

			mailSender.send(message);
			return true;
		} catch (Exception e) {
			log.error("Gửi email đặt lại mật khẩu thất bại tới {}: {}", toEmail, e.getMessage(), e);
			return false;
		}
	}

	public void sendOrderConfirmationEmail(String toEmail, PhieuXuatEntity order) {
		if (order == null || toEmail == null || toEmail.isBlank()) {
			return;
		}

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

			String orderCode = (order.getCodeCart() != null && !order.getCodeCart().isBlank())
					? order.getCodeCart()
					: "#" + order.getId();

			helper.setTo(toEmail);
			helper.setSubject("Xác nhận đơn hàng " + orderCode + " - HVL Shop");

			List<CTPhieuXuat> details = order.getPhieuxuatList() != null
					? order.getPhieuxuatList()
					: List.of();

			BigDecimal totalAmount = order.getTongTien() != null
					? order.getTongTien()
					: BigDecimal.ZERO;

			int shippingFee = order.getFeeTransport() != null ? order.getFeeTransport() : 0;
			String paymentMethod = order.getPayment() != null && !order.getPayment().isBlank()
					? order.getPayment()
					: "COD";

			StringBuilder rowsHtml = new StringBuilder();
			double subtotal = 0;

			for (CTPhieuXuat item : details) {
				int qty = item.getSoLuong() != null ? item.getSoLuong() : 0;
				double unitPrice = item.getDonGia() != null ? item.getDonGia() : 0;
				double itemTotal = qty * unitPrice;
				subtotal += itemTotal;

				String productName = "Sản phẩm";
				if (item.getPhienBanSanPhamXuat() != null) {
					if (item.getPhienBanSanPhamXuat().getSanPham().getTenSanPham() != null) {
						productName = item.getPhienBanSanPhamXuat().getSanPham().getTenSanPham();
					} else if (item.getPhienBanSanPhamXuat().getSanPham() != null
							&& item.getPhienBanSanPhamXuat().getSanPham().getTenSanPham() != null) {
						productName = item.getPhienBanSanPhamXuat().getSanPham().getTenSanPham();
					}
				}

				rowsHtml.append("<tr>")
						.append("<td style='padding:12px 14px;border-bottom:1px solid #e5e7eb;color:#111827;'>")
						.append(escapeHtml(productName))
						.append("</td>")
						.append("<td style='padding:12px 14px;border-bottom:1px solid #e5e7eb;text-align:center;color:#374151;'>")
						.append(qty)
						.append("</td>")
						.append("<td style='padding:12px 14px;border-bottom:1px solid #e5e7eb;text-align:right;color:#374151;'>")
						.append(formatVnd(unitPrice))
						.append("</td>")
						.append("<td style='padding:12px 14px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;color:#111827;'>")
						.append(formatVnd(itemTotal))
						.append("</td>")
						.append("</tr>");
			}

			String htmlContent = """
					<div style="background-color:#f4f6f8;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
					  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;">
					    <div style="background:linear-gradient(135deg,#0284c7,#06b6d4);padding:24px;color:#ffffff;">
					      <h2 style="margin:0 0 6px 0;font-size:22px;">Cảm ơn bạn đã đặt hàng tại HVL Shop!</h2>
					      <p style="margin:0;font-size:14px;opacity:0.95;">Đơn hàng của bạn đã được ghi nhận với thông tin chi tiết bên dưới.</p>
					    </div>

					    <div style="padding:24px;">
					      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:14px 16px;margin-bottom:20px;font-size:14px;line-height:1.6;">
					        <div><strong>Mã đơn hàng:</strong> %s</div>
					        <div><strong>Phương thức thanh toán:</strong> %s</div>
					      </div>

					      <table style="width:100%%;border-collapse:collapse;font-size:14px;">
					        <thead>
					          <tr style="background-color:#f3f4f6;color:#111827;text-align:left;">
					            <th style="padding:12px 14px;border-bottom:2px solid #d1d5db;">Sản phẩm</th>
					            <th style="padding:12px 14px;border-bottom:2px solid #d1d5db;text-align:center;">SL</th>
					            <th style="padding:12px 14px;border-bottom:2px solid #d1d5db;text-align:right;">Đơn giá</th>
					            <th style="padding:12px 14px;border-bottom:2px solid #d1d5db;text-align:right;">Thành tiền</th>
					          </tr>
					        </thead>
					        <tbody>
					          %s
					        </tbody>
					      </table>

					      <div style="margin-top:18px;padding-top:14px;border-top:1px solid #e5e7eb;font-size:14px;">
					        <div style="display:flex;justify-content:space-between;margin-bottom:6px;color:#4b5563;">
					          <span>Tạm tính:</span>
					          <span>%s</span>
					        </div>
					        <div style="display:flex;justify-content:space-between;margin-bottom:10px;color:#4b5563;">
					          <span>Phí vận chuyển:</span>
					          <span>%s</span>
					        </div>
					        <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:700;color:#0284c7;padding-top:8px;border-top:1px dashed #d1d5db;">
					          <span>Tổng thanh toán:</span>
					          <span>%s</span>
					        </div>
					      </div>

					      <p style="margin:22px 0 6px 0;font-size:14px;color:#374151;line-height:1.6;">
					        Nếu có bất kỳ thắc mắc nào về đơn hàng, vui lòng phản hồi email này hoặc liên hệ bộ phận hỗ trợ của chúng tôi.
					      </p>
					      <p style="margin:14px 0 0 0;font-size:14px;color:#111827;">
					        Trân trọng,<br>
					        <strong>HVL Shop</strong>
					      </p>
					    </div>
					  </div>
					</div>
					"""
					.formatted(
							escapeHtml(orderCode),
							escapeHtml(paymentMethod),
							rowsHtml.toString(),
							formatVnd(subtotal),
							formatVnd(shippingFee),
							formatVnd(totalAmount.doubleValue()));

			helper.setText(htmlContent, true);
			mailSender.send(message);
		} catch (Exception e) {
			log.error("Không thể gửi email xác nhận đơn hàng tới {}", toEmail, e);
		}
	}

	private String formatVnd(double amount) {
		return String.format("%,.0f đ", amount);
	}

	private String escapeHtml(String input) {
		if (input == null)
			return "";
		return input.replace("&", "&amp;")
				.replace("<", "&lt;")
				.replace(">", "&gt;")
				.replace("\"", "&quot;")
				.replace("'", "&#39;");
	}
}
