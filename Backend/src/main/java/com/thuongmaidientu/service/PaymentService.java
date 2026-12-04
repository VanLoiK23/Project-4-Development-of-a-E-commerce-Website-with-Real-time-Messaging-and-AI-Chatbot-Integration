package com.thuongmaidientu.service;

import java.util.Date;
import java.util.Map;

import com.thuongmaidientu.dto.request.CheckoutRequest;
import com.thuongmaidientu.dto.response.CheckoutResponse;
import com.thuongmaidientu.dto.response.PhieuXuatResponse;
import com.thuongmaidientu.entity.PhieuXuatEntity;

public interface PaymentService {

    CheckoutResponse processCheckout(CheckoutRequest request, String email);

    void handlePaymentCallback(String paymentMethod, String codeCart, boolean isSuccess);

    void handlePaymentCallback(String paymentMethod, String codeCart, boolean isSuccess, Map<String, ?> rawData);

    void cancelAndRestoreStock(PhieuXuatEntity order);

    void cancelAndRestoreStock(Integer orderId, String email);

    void restoreStock(PhieuXuatEntity order);

    boolean expirePendingOrderById(Integer orderId, Date now);

    PhieuXuatResponse fetchOrder(String codeCart, String email, boolean isAdmin);
}