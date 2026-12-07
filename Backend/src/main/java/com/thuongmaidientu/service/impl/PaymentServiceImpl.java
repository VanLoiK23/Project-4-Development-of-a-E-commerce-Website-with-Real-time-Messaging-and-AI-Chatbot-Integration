package com.thuongmaidientu.service.impl;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.dto.request.CartItemRequest;
import com.thuongmaidientu.dto.request.CheckoutRequest;
import com.thuongmaidientu.dto.request.MomoRequest;
import com.thuongmaidientu.dto.request.ThongTinGiaoHangRequest;
import com.thuongmaidientu.dto.request.VNPayRequest;
import com.thuongmaidientu.dto.response.CheckoutResponse;
import com.thuongmaidientu.dto.response.PhieuXuatResponse;
import com.thuongmaidientu.entity.CTPhieuXuat;
import com.thuongmaidientu.entity.CTPhieuXuatKey;
import com.thuongmaidientu.entity.CartEntity;
import com.thuongmaidientu.entity.CartItemEntity;
import com.thuongmaidientu.entity.DiscountEntity;
import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.entity.ProductVariantEntity;
import com.thuongmaidientu.entity.ThongTinGiaoHangEntity;
import com.thuongmaidientu.mapper.CartItemMapper;
import com.thuongmaidientu.mapper.PhieuXuatMapper;
import com.thuongmaidientu.repository.CTPhieuXuatRepository;
import com.thuongmaidientu.repository.CTSanPhamRepository;
import com.thuongmaidientu.repository.CartItemRepository;
import com.thuongmaidientu.repository.CartRepository;
import com.thuongmaidientu.repository.DiscountRepository;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.repository.PhieuXuatRepository;
import com.thuongmaidientu.repository.ProductRepository;
import com.thuongmaidientu.repository.ProductVariantRepository;
import com.thuongmaidientu.repository.ThongTinGiaoHangRepository;
import com.thuongmaidientu.service.CTSanPhamService;
import com.thuongmaidientu.service.EmailService;
import com.thuongmaidientu.service.MomoService;
import com.thuongmaidientu.service.PaymentService;
import com.thuongmaidientu.service.RecommendationService;
import com.thuongmaidientu.service.SystemConfigService;
import com.thuongmaidientu.service.VNPayService;
import com.thuongmaidientu.statusEnum.CartStatus;
import com.thuongmaidientu.statusEnum.PaymentStatus;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final PhieuXuatRepository phieuXuatRepository;
    private final CTSanPhamRepository ctSanPhamRepository;
    private final CTPhieuXuatRepository ctPhieuXuatRepository;
    private final ProductVariantRepository productVariantRepository;
    private final ProductRepository productRepository;
    private final DiscountRepository discountRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ThongTinGiaoHangRepository thongTinGiaoHangRepository;
    private final KhachHangRepository khachHangRepository;
    private final SystemConfigService systemConfigService;
    private final CTSanPhamService ctSanPhamService;
    private final EmailService emailService;
    private final VNPayService vnPayService;
    private final MomoService momoService;
    private final CartItemMapper cartItemMapper;
    private final PhieuXuatMapper phieuXuatMapper;

    private final RecommendationService recommendationService;

    @Override
    @Transactional
    public CheckoutResponse processCheckout(CheckoutRequest request, String email) {
        KhachHangEntity customer = khachHangRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy dữ liệu khách hàng"));

        ThongTinGiaoHangRequest reqAddr = request.getInfoAddress();
        ThongTinGiaoHangEntity addressEntity = thongTinGiaoHangRepository
                .findFirstBykhachHangDat_MaKhachHangAndHoVaTenAndSoDienThoaiAndEmailAndCityAndDistrictAndStreetName(
                        customer.getMaKhachHang(),
                        reqAddr.getHoVaTen(),
                        reqAddr.getSoDienThoai(),
                        reqAddr.getEmail(),
                        reqAddr.getCity(),
                        reqAddr.getDistrict(),
                        reqAddr.getStreetName())
                .orElseGet(() -> {
                    ThongTinGiaoHangEntity newAddr = new ThongTinGiaoHangEntity();
                    newAddr.setKhachHangDat(customer);
                    newAddr.setHoVaTen(reqAddr.getHoVaTen());
                    newAddr.setSoDienThoai(reqAddr.getSoDienThoai());
                    newAddr.setEmail(reqAddr.getEmail());
                    newAddr.setCity(reqAddr.getCity());
                    newAddr.setDistrict(reqAddr.getDistrict());
                    newAddr.setStreetName(reqAddr.getStreetName());
                    newAddr.setCountry("Việt Nam");
                    return newAddr;
                });
        addressEntity.setNote(reqAddr.getNote());
        ThongTinGiaoHangEntity savedAddress = thongTinGiaoHangRepository.saveAndFlush(addressEntity);

        List<CartItemEntity> cartItems = new ArrayList<>();
        if (!request.isDirect()) {
            if (request.getCartRequest() == null || request.getCartRequest().getId() == null) {
                throw new IllegalArgumentException("Thông tin giỏ hàng không được để trống");
            }
            CartEntity cartEntity = cartRepository.findById((long) request.getCartRequest().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy giỏ hàng"));
            cartItems.addAll(cartItemRepository.findByIdCart_Id(cartEntity.getId()));
            cartEntity.setStatus(CartStatus.COMPLETED);
            cartRepository.saveAndFlush(cartEntity);
        } else {
            CartItemRequest directReq = request.getCartItemRequest();
            if (directReq == null || directReq.getMaPhienBanSp() == null || directReq.getSoluong() == null
                    || directReq.getSoluong() <= 0) {
                throw new IllegalArgumentException("Thông tin sản phẩm mua ngay không hợp lệ");
            }

            ProductVariantEntity variant = productVariantRepository
                    .findById((long) directReq.getMaPhienBanSp())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phiên bản sản phẩm"));

            CartItemEntity directItem = new CartItemEntity();
            directItem.setPhienbansanpham(variant);
            directItem.setSoluong(directReq.getSoluong());
            cartItems.add(directItem);
        }

        if (cartItems.isEmpty()) {
            throw new IllegalStateException("Giỏ hàng trống, không thể tạo đơn hàng");
        }

        for (CartItemEntity item : cartItems) {
            ProductVariantEntity variant = productVariantRepository
                    .findById((long) item.getPhienbansanpham().getMaPhienBanSP())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phiên bản sản phẩm"));
            if (variant.getSoLuongTon() < item.getSoluong()) {
                throw new IllegalStateException("Sản phẩm " + variant.getMaPhienBanSP() + " không đủ tồn kho");
            }
        }

        BigDecimal subtotal = cartItems.stream()
                .map(item -> BigDecimal.valueOf(item.getPhienbansanpham().getPriceSale())
                        .multiply(BigDecimal.valueOf(item.getSoluong())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Integer discountId = null;
        DiscountEntity discount = (request.getCodeDiscount() != null && !request.getCodeDiscount().isBlank())
                ? discountRepository.findByCode(request.getCodeDiscount().trim()).orElse(null)
                : null;

        if (discount != null
                && discount.getNumberUsed() > 0
                && discount.getPaymentLimit() <= subtotal.longValue()
                && discount.getExpirationDate() != null
                && discount.getExpirationDate().after(new Date())) {

            discountId = discount.getId();
            subtotal = subtotal.subtract(BigDecimal.valueOf(discount.getDiscountAmount()));
            if (subtotal.compareTo(BigDecimal.ZERO) < 0) {
                subtotal = BigDecimal.ZERO;
            }
            discount.setNumberUsed(discount.getNumberUsed() - 1);
            discountRepository.saveAndFlush(discount);
        }

        Integer feeShipping = systemConfigService.getShippingFee(subtotal.intValue());
        BigDecimal finalTotal = subtotal.add(BigDecimal.valueOf(feeShipping != null ? feeShipping : 0));

        String paymentMethod = request.getPaymentMethod() != null
                ? request.getPaymentMethod().trim().toUpperCase()
                : "COD";
        boolean isOnlinePayment = !"COD".equals(paymentMethod);

        String codeCart = "ORD" + System.currentTimeMillis();

        Date now = new Date();
        Date expiresAt = isOnlinePayment
                ? new Date(now.getTime() + 15 * 60 * 1000L)
                : null; // đơn COD không hết hạn

        PhieuXuatEntity phieuXuatEntity = PhieuXuatEntity.builder()
                .codeCart(codeCart)
                .tongTien(finalTotal)
                .khachHangMua(customer)
                .cartShipping(savedAddress.getId())
                .discountCode(discountId)
                .feeTransport(feeShipping)
                .payment(paymentMethod)
                .expiresAt(expiresAt)
                .build();

        PhieuXuatEntity savedOrder = phieuXuatRepository.saveAndFlush(phieuXuatEntity);

        List<Integer> variantIds = cartItems.stream()
                .map(CartItemEntity::getPhienbansanpham)
                .map(ProductVariantEntity::getMaPhienBanSP)
                .toList();

        List<CTPhieuXuat> createdDetails = new ArrayList<>();

        for (CartItemEntity item : cartItems) {
            int variantId = item.getPhienbansanpham().getMaPhienBanSP();
            int quantity = item.getSoluong();
            int priceSale = item.getPhienbansanpham().getPriceSale();

            CTPhieuXuatKey ctId = new CTPhieuXuatKey(savedOrder.getId(), variantId);
            CTPhieuXuat ctPhieuXuat = CTPhieuXuat.builder()
                    .id(ctId)
                    .codeCart(codeCart)
                    .phieuXuat(savedOrder)
                    .donGia(priceSale)
                    .phienBanSanPhamXuat(ProductVariantEntity.builder().maPhienBanSP(variantId).build())
                    .soLuong(quantity)
                    .build();
            CTPhieuXuat savedDetail = ctPhieuXuatRepository.saveAndFlush(ctPhieuXuat);
            createdDetails.add(savedDetail);

            for (Long imei : ctSanPhamService.selectListImei(variantId, PageRequest.of(0, quantity))) {
                ctSanPhamService.updateCTSP(savedOrder.getId().intValue(), variantId, imei);
            }
            productVariantRepository.updateSLPBSP((long) variantId, -quantity);
        }

        // Gắn danh sách chi tiết vào savedOrder để template email có dữ liệu
        if (savedOrder.getPhieuxuatList() != null) {
            savedOrder.getPhieuxuatList().clear();
            savedOrder.getPhieuxuatList().addAll(createdDetails);
        }

        syncProductQuantities(variantIds);

        String paymentUrl = null;
        if (isOnlinePayment) {
            paymentUrl = buildPaymentGatewayUrl(paymentMethod, savedOrder);
        } else {
            //Ghi log phục vụ cho gợi ý
            recommendationService.logPurchaseFromOrder(savedOrder);

            emailService.sendOrderConfirmationEmail(customer.getEmail(), savedOrder);
        }

        return CheckoutResponse.builder()
                .orderId(savedOrder.getId())
                .codeCart(codeCart)
                .paymentMethod(paymentMethod)
                .totalAmount(finalTotal)
                .paymentUrl(paymentUrl)
                .build();
    }

    @Override
    @Transactional(readOnly = false)
    public void handlePaymentCallback(String paymentMethod, String codeCart, boolean isSuccess) {
        handlePaymentCallback(paymentMethod, codeCart, isSuccess, Map.of());
    }

    @Override
    @Transactional(readOnly = false)
    public void handlePaymentCallback(String paymentMethod, String codeCart, boolean isSuccess,
            Map<String, ?> rawData) {
        PhieuXuatEntity order = phieuXuatRepository.findByCodeCart(codeCart)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng với mã: " + codeCart));

        saveGatewayTransaction(paymentMethod, codeCart, rawData);

        if (order.getStatusPayment() != null && !order.getStatusPayment().equals(PaymentStatus.PENDING)) {
            return;
        }

        if (isSuccess) {
            order.setStatusPayment(PaymentStatus.COMPLETED);
            phieuXuatRepository.saveAndFlush(order);

            //Ghi log phục vụ cho gợi ý
            recommendationService.logPurchaseFromOrder(order);

            emailService.sendOrderConfirmationEmail(order.getKhachHangMua().getEmail(), order);
        } else {
            cancelAndRestoreStock(order);
        }
    }

    @Override
    @Transactional
    public void cancelAndRestoreStock(Integer orderId, String email) {
        KhachHangEntity customer = khachHangRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy dữ liệu khách hàng"));

        PhieuXuatEntity order = phieuXuatRepository.findById((long) orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng id=" + orderId));

        if (customer.getMaKhachHang() != order.getKhachHangMua().getMaKhachHang()) {
            throw new IllegalArgumentException("Không có đủ thẩm quyền để truy cập vào đơn hàng " + orderId);
        }

        cancelAndRestoreStock(order);
    }

    @Override
    @Transactional
    public void restoreStock(PhieuXuatEntity order) {
        if (order.getStatusPayment() != null && order.getStatusPayment().equals(PaymentStatus.FAILED)) {
            return;
        }

        List<CTPhieuXuat> details = ctPhieuXuatRepository.getListCTPX(order.getId());

        List<Integer> variantIds = details.stream()
                .map(CTPhieuXuat::getPhienBanSanPhamXuat)
                .map(ProductVariantEntity::getMaPhienBanSP)
                .toList();

        for (CTPhieuXuat detail : details) {
            int variantId = detail.getPhienBanSanPhamXuat().getMaPhienBanSP();
            int qty = detail.getSoLuong();
            productVariantRepository.updateSLPBSP((long) variantId, qty);
            ctSanPhamRepository.updateCTSPForCancle(order.getId().intValue(), variantId);
        }
        syncProductQuantities(variantIds);

        if (order.getDiscountCode() != null) {
            discountRepository.findById(order.getDiscountCode()).ifPresent(d -> {
                d.setNumberUsed(d.getNumberUsed() + 1);
                discountRepository.saveAndFlush(d);
            });
        }
    }

    @Override
    @Transactional
    public void cancelAndRestoreStock(PhieuXuatEntity order) {
        if (order.getStatusPayment() != null && order.getStatusPayment().equals(PaymentStatus.FAILED)) {
            return;
        }
        order.setStatusPayment(PaymentStatus.FAILED);
        phieuXuatRepository.saveAndFlush(order);

        List<CTPhieuXuat> details = ctPhieuXuatRepository.getListCTPX(order.getId());

        List<Integer> variantIds = details.stream()
                .map(CTPhieuXuat::getPhienBanSanPhamXuat)
                .map(ProductVariantEntity::getMaPhienBanSP)
                .toList();

        for (CTPhieuXuat detail : details) {
            int variantId = detail.getPhienBanSanPhamXuat().getMaPhienBanSP();
            int qty = detail.getSoLuong();
            productVariantRepository.updateSLPBSP((long) variantId, qty);
            ctSanPhamRepository.updateCTSPForCancle(order.getId().intValue(), variantId);
        }
        syncProductQuantities(variantIds);

        if (order.getDiscountCode() != null) {
            discountRepository.findById(order.getDiscountCode()).ifPresent(d -> {
                d.setNumberUsed(d.getNumberUsed() + 1);
                discountRepository.saveAndFlush(d);
            });
        }
    }

    @Override
    @Transactional
    public boolean expirePendingOrderById(Integer orderId, Date now) {
        PhieuXuatEntity order = phieuXuatRepository.findById((long) orderId).orElse(null);
        if (order == null) {
            return false;
        }

        if (order.getStatusPayment() != PaymentStatus.PENDING) {
            return false;
        }
        if (order.getExpiresAt() == null || order.getExpiresAt().after(now)) {
            return false;
        }

        cancelAndRestoreStock(order);
        return true;
    }

    @Override
    @Transactional(readOnly = true)
    public PhieuXuatResponse fetchOrder(String codeCart, String email, boolean isAdmin) {
        PhieuXuatEntity order = phieuXuatRepository.findByCodeCart(codeCart)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng với codeCart: " + codeCart));

        if (!isAdmin && order.getKhachHangMua() != null
                && !email.equalsIgnoreCase(order.getKhachHangMua().getEmail())) {
            throw new IllegalArgumentException("Không có đủ thẩm quyền để truy cập vào đơn hàng ");
        }

        return phieuXuatMapper.toResponse(order);
    }

    private String buildPaymentGatewayUrl(String paymentMethod, PhieuXuatEntity order) {
        return switch (paymentMethod.toUpperCase()) {
            case "VNPAY" -> vnPayService.createPaymentUrl(order, "127.0.0.1");
            case "MOMO", "MOMO_ATM", "MOMO_VISA", "MOMO_CC" -> momoService.createPaymentUrl(order, "captureWallet");
            default -> throw new IllegalArgumentException("Phương thức thanh toán chưa hỗ trợ: " + paymentMethod);
        };
    }

    private void syncProductQuantities(List<Integer> variantIds) {
        if (variantIds == null || variantIds.isEmpty()) {
            return;
        }

        Set<Integer> productIds = new HashSet<>();
        for (Integer variantId : variantIds) {
            Integer productId = productVariantRepository.findMaSP(variantId);
            if (productId != null) {
                productIds.add(productId);
            }
        }

        for (Integer masp : productIds) {
            Integer quantityInStock = ctSanPhamRepository.getQuantityProductByStatus(masp, 0);
            Integer quantityExport = ctSanPhamRepository.getQuantityProductByStatus(masp, 1);

            int inStock = quantityInStock != null ? quantityInStock : 0;
            int exported = quantityExport != null ? quantityExport : 0;
            int totalImport = inStock + exported;

            productRepository.updateSLProduct(totalImport, exported, (long) masp);
        }
    }

    private void saveGatewayTransaction(String paymentMethod, String codeCart, Map<String, ?> data) {
        if (data == null || data.isEmpty()) {
            return;
        }

        String method = paymentMethod != null ? paymentMethod.trim().toUpperCase() : "";
        if ("MOMO".equals(method)) {
            MomoRequest momoReq = new MomoRequest(
                    null,
                    str(data.get("partnerCode")),
                    parseLongSafe(data.get("orderId")),
                    str(data.get("amount")),
                    str(data.get("orderInfo")),
                    str(data.get("orderType")),
                    parseLongSafe(data.get("transId")),
                    str(data.get("payType")),
                    codeCart);
            momoService.insertMomo(momoReq);
        } else if ("VNPAY".equals(method)) {
            VNPayRequest vnpReq = new VNPayRequest(
                    null,
                    str(data.get("vnp_TmnCode")),
                    str(data.get("vnp_TxnRef")),
                    str(data.get("vnp_Amount")),
                    str(data.get("vnp_OrderInfo")),
                    str(data.get("vnp_OrderType")),
                    parseLongSafe(data.get("vnp_TransactionNo")),
                    str(data.get("vnp_CardType")),
                    codeCart);
            vnPayService.insertVNPay(vnpReq);
        }
    }

    private String str(Object val) {
        return val != null ? String.valueOf(val) : "";
    }

    private Long parseLongSafe(Object val) {
        if (val == null)
            return null;
        try {
            return Long.parseLong(String.valueOf(val).trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
