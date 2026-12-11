package com.thuongmaidientu.api.web;

import com.thuongmaidientu.dto.request.CheckoutRequest;
import com.thuongmaidientu.dto.response.CheckoutResponse;
import com.thuongmaidientu.dto.response.DiscountResponse;
import com.thuongmaidientu.dto.response.PhieuXuatResponse;
import com.thuongmaidientu.dto.response.ThongTinGiaoHangResponse;
import com.thuongmaidientu.repository.PhieuXuatRepository;
import com.thuongmaidientu.service.DiscountService;
import com.thuongmaidientu.service.MomoService;
import com.thuongmaidientu.service.PaymentService;
import com.thuongmaidientu.service.ThongTinGiaoHangService;
import com.thuongmaidientu.service.VNPayService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Date;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentService paymentService;
    private final VNPayService vnPayService;
    private final MomoService momoService;
    private final ThongTinGiaoHangService thongTinGiaoHangService;
    private final DiscountService discountService;

    @PostMapping("/checkout")
    public ResponseEntity<CheckoutResponse> checkout(
            @RequestBody @Valid CheckoutRequest request,
            Authentication authentication) {
        String email = authentication.getName();
        CheckoutResponse response = paymentService.processCheckout(request, email);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/checkout/info")
    public ResponseEntity<ThongTinGiaoHangResponse> fetchInfoAddress(Authentication authentication) {
        String email = authentication.getName();

        ThongTinGiaoHangResponse response = thongTinGiaoHangService.findInfoByEmail(email);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/checkout/discounts")
    public ResponseEntity<List<DiscountResponse>> fetchDiscount() {
        List<DiscountResponse> response = discountService.fetchDiscounts();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/vnpay/ipn")
    public ResponseEntity<Map<String, String>> vnpayIpn(@RequestParam Map<String, String> params) {
        if (!vnPayService.verifyIpnSignature(params)) {
            return ResponseEntity.ok(Map.of("RspCode", "97", "Message", "Invalid Checksum"));
        }
        log.info("Momo result handling @@:", params);

        String txnRef = params.get("vnp_TxnRef");
        String responseCode = params.get("vnp_ResponseCode");
        String transactionStatus = params.get("vnp_TransactionStatus");

        boolean isSuccess = "00".equals(responseCode) && "00".equals(transactionStatus);
        paymentService.handlePaymentCallback("VNPAY", txnRef, isSuccess, params);

        return ResponseEntity.ok(Map.of("RspCode", "00", "Message", "Confirm Success"));
    }

    @PostMapping("/momo/ipn")
    public ResponseEntity<Map<String, String>> momoIpn(@RequestBody Map<String, Object> payload) {
        log.info("Momo result handling @@:", payload);

        if (!momoService.verifyIpnSignature(payload)) {
            log.error("Invalid signature");

            return ResponseEntity.badRequest().body(Map.of("message", "Invalid signature"));
        }

        String orderId = String.valueOf(payload.get("orderId"));
        int resultCode = Integer.parseInt(String.valueOf(payload.get("resultCode")));

        boolean isSuccess = (resultCode == 0);
        paymentService.handlePaymentCallback("MOMO", orderId, isSuccess, payload);

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/callback")
    public ResponseEntity<Map<String, Object>> handleCallback(
            @RequestParam String paymentMethod,
            @RequestParam String codeCart,
            @RequestParam boolean isSuccess) {
        paymentService.handlePaymentCallback(paymentMethod, codeCart, isSuccess);
        return ResponseEntity.ok(Map.of(
                "codeCart", codeCart,
                "paymentMethod", paymentMethod,
                "processed", true));
    }

    @PostMapping("/orders/{orderId}/cancel")
    public ResponseEntity<Map<String, Object>> cancelOrder(@PathVariable Integer orderId, String email) {
        paymentService.cancelAndRestoreStock(orderId, email);
        return ResponseEntity.ok(Map.of(
                "orderId", orderId,
                "cancelled", true));
    }

    @PostMapping("/orders/{orderId}/expire")
    public ResponseEntity<Map<String, Object>> expireOrder(
            @PathVariable Integer orderId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Date now) {
        Date checkTime = (now != null) ? now : new Date();
        boolean expired = paymentService.expirePendingOrderById(orderId, checkTime);
        return ResponseEntity.ok(Map.of(
                "orderId", orderId,
                "expired", expired));
    }

    @GetMapping("/orders/code/{codeCart}/status")
    public ResponseEntity<PhieuXuatResponse> getOrderPaymentStatus(
            @PathVariable String codeCart,
            Authentication authentication) {
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        PhieuXuatResponse response = paymentService.fetchOrder(codeCart, authentication.getName(), isAdmin);

        return ResponseEntity.ok(response);
    }
}