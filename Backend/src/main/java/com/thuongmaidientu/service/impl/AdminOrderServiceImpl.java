package com.thuongmaidientu.service.impl;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.dto.request.OrderFilter;
import com.thuongmaidientu.dto.response.OrderDetailResponse;
import com.thuongmaidientu.dto.response.PhieuXuatResponse;
import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.exception.InvalidOperationException;
import com.thuongmaidientu.exception.ResourceNotFoundException;
import com.thuongmaidientu.mapper.PhieuXuatMapper;
import com.thuongmaidientu.repository.PhieuXuatRepository;
import com.thuongmaidientu.repository.UserRepository;
import com.thuongmaidientu.service.AdminOrderService;
import com.thuongmaidientu.service.ExpoPushService;
import com.thuongmaidientu.service.PaymentService;
import com.thuongmaidientu.service.PhieuXuatService;
import com.thuongmaidientu.service.spec.PhieuXuatSpecifications;
import com.thuongmaidientu.statusEnum.PaymentStatus;
import com.thuongmaidientu.util.OrderStatusMapping;
import com.thuongmaidientu.util.OrderWordExporter;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminOrderServiceImpl implements AdminOrderService {

    private static final int PENDING = 0;
    private static final int DELIVERED = 4;
    private static final int CANCELLED_BY_STORE = -1;
    private static final int CANCEL_REQUESTED = -2;
    private static final int CANCELLED = -3;

    private static final Set<Integer> ALL_STATUSES = Set.of(0, 1, 2, 3, 4, -1, -2, -3);
    private static final Map<Integer, Integer> NEXT_STATUS = Map.of(0, 1, 1, 2, 2, 3, 3, 4);
    private static final Set<Integer> ARCHIVABLE = Set.of(DELIVERED, CANCELLED_BY_STORE, CANCELLED);

    private static final String ACTIVE = "active";
    private static final String DISABLED = "disable";

    private static final Set<String> SORTABLE = Set.of("id", "thoiGian", "updatedAt", "tongTien", "status", "codeCart");
    private static final int MAX_PAGE_SIZE = 50;

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter FILE_TS = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss");

    private final PhieuXuatRepository phieuXuatRepository;
    private final PhieuXuatService phieuXuatService;
    private final PaymentService paymentService;
    private final PhieuXuatMapper phieuXuatMapper;
    private final OrderStatusMapping orderStatusMapping;
    private final OrderWordExporter orderWordExporter;
    private final UserRepository userRepository;
    private final ExpoPushService expoPushService;

    @Override
    @Transactional(readOnly = true)
    public Page<PhieuXuatResponse> getOrders(OrderFilter filter) {
        return search(filter, ACTIVE);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<PhieuXuatResponse> getArchivedOrders(OrderFilter filter) {
        return search(filter, DISABLED);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDetailResponse getOrderDetail(int id) {
        ensureExists(id);
        return phieuXuatService.findOrderDetailById(id, null, true);
    }

    private Page<PhieuXuatResponse> search(OrderFilter f, String save) {
        if (f.getStatus() != null && !ALL_STATUSES.contains(f.getStatus())) {
            throw new IllegalArgumentException("Trạng thái đơn hàng không hợp lệ: " + f.getStatus());
        }
        return phieuXuatRepository
                .findAll(PhieuXuatSpecifications.byFilter(f, save), buildPageable(f))
                .map(phieuXuatMapper::toResponse);
    }

    private Pageable buildPageable(OrderFilter f) {
        int page = Math.max(0, f.getPage());
        int size = Math.min(Math.max(1, f.getSize()), MAX_PAGE_SIZE);
        String sortBy = SORTABLE.contains(f.getSortBy()) ? f.getSortBy() : "thoiGian";
        Sort.Direction dir = "asc".equalsIgnoreCase(f.getDirection()) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Sort sort = Sort.by(dir, sortBy);
        if (!"id".equals(sortBy)) {
            sort = sort.and(Sort.by(Sort.Direction.DESC, "id"));
        }
        return PageRequest.of(page, size, sort);
    }

    @Override
    @Transactional
    public PhieuXuatResponse updateStatus(int id, int newStatus) {
        PhieuXuatEntity order = loadActiveOrder(id);
        int current = currentStatus(order);

        Integer expected = NEXT_STATUS.get(current);
        if (expected == null) {
            throw new InvalidOperationException(
                    "Đơn hàng đang ở trạng thái \"" + label(current) + "\", không thể cập nhật tiếp");
        }
        if (newStatus != expected) {
            throw new InvalidOperationException("Từ \"" + label(current) + "\" chỉ có thể chuyển sang \""
                    + label(expected) + "\". Muốn hủy đơn hãy dùng chức năng hủy.");
        }
        if (current == PENDING) {
            ensurePaymentReady(order);
        }

        order.setStatus(newStatus);

        if (newStatus == DELIVERED && isCod(order)) {
            order.setStatusPayment(PaymentStatus.COMPLETED);
        }

        PhieuXuatEntity saved = phieuXuatRepository.save(order);

        // Gửi thông báo đẩy cho khách hàng
        notifyOrderStatus(saved, newStatus);

        return phieuXuatMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public PhieuXuatResponse cancelByStaff(int id, String reason) {
        PhieuXuatEntity order = loadActiveOrder(id);
        int current = currentStatus(order);

        if (current == CANCEL_REQUESTED) {
            throw new InvalidOperationException(
                    "Khách hàng đang yêu cầu hủy đơn này, hãy duyệt hoặc từ chối yêu cầu");
        }
        if (!NEXT_STATUS.containsKey(current)) {
            throw new InvalidOperationException(
                    "Không thể hủy đơn ở trạng thái \"" + label(current) + "\"");
        }

        order.setStatus(CANCELLED_BY_STORE);
        order.setFeeback(clip(isBlank(reason) ? "Cửa hàng hủy đơn" : reason.trim()));

        notifyOrderStatus(order, CANCELLED_BY_STORE);
        paymentService.restoreStock(order);
        return phieuXuatMapper.toResponse(phieuXuatRepository.save(order));
    }

    @Override
    @Transactional
    public PhieuXuatResponse approveCancelRequest(int id) {
        PhieuXuatEntity order = loadActiveOrder(id);
        if (currentStatus(order) != CANCEL_REQUESTED) {
            throw new InvalidOperationException("Đơn hàng không có yêu cầu hủy nào đang chờ duyệt");
        }

        order.setStatus(CANCELLED);

        notifyOrderStatus(order, CANCELLED);
        paymentService.restoreStock(order);
        return phieuXuatMapper.toResponse(phieuXuatRepository.save(order));
    }

    @Override
    @Transactional
    public PhieuXuatResponse rejectCancelRequest(int id, String reason) {
        PhieuXuatEntity order = loadActiveOrder(id);
        if (currentStatus(order) != CANCEL_REQUESTED) {
            throw new InvalidOperationException("Đơn hàng không có yêu cầu hủy nào đang chờ duyệt");
        }
        if (PaymentStatus.FAILED.equals(order.getStatusPayment())) {
            throw new InvalidOperationException("Đơn hàng đã bị hủy thanh toán, hãy duyệt yêu cầu hủy");
        }

        order.setStatus(PENDING);

        notifyOrderStatus(order, 5);
        order.setFeeback(clip("Từ chối hủy: " + (isBlank(reason) ? "Đơn hàng đang được xử lý" : reason.trim())));
        return phieuXuatMapper.toResponse(phieuXuatRepository.save(order));
    }

    private void notifyOrderStatus(PhieuXuatEntity order, int status) {
        var customer = order.getKhachHangMua();
        if (customer == null) {
            return;
        }
        UserEntity user = userRepository.findByEmail(customer.getEmail()).orElse(null);

        if (user == null || user.getExpoPushToken() == null) {
            return;
        }

        String title = "Đơn hàng #" + order.getId() + " - " + label(status);
        String body = buildOrderStatusMessage(order.getId(), status);

        expoPushService.sendNotification(
                user.getExpoPushToken(),
                title,
                body,
                "order-updates",
                Map.of(
                        "type", "order",
                        "orderId", order.getId(),
                        "status", status));
    }

    private String buildOrderStatusMessage(int orderId, int status) {
        return switch (status) {
            case 1 -> "Đơn hàng #" + orderId + " đã được xác nhận và đang chuẩn bị hàng.";
            case 2 -> "Đơn hàng #" + orderId + " đang được bàn giao cho đơn vị vận chuyển.";
            case 3 -> "Đơn hàng #" + orderId + " đang trên đường giao đến bạn. Vui lòng chú ý điện thoại.";
            case 4 -> "Đơn hàng #" + orderId + " đã giao thành công. Cảm ơn bạn đã mua sắm!";
            case -1 -> "Đơn hàng #" + orderId + " đã bị hủy bởi cửa hàng.";
            case -2 -> "Yêu cầu hủy đơn hàng #" + orderId + " của bạn đang được xử lý.";
            case -3 -> "Đơn hàng #" + orderId + " đã được hủy thành công.";
            default -> "Đơn hàng #" + orderId + " vừa được cập nhật trạng thái mới.";
        };
    }

    @Override
    @Transactional
    public PhieuXuatResponse archive(int id) {
        PhieuXuatEntity order = loadActiveOrder(id);
        if (!ARCHIVABLE.contains(currentStatus(order))) {
            throw new InvalidOperationException("Chỉ lưu trữ được đơn đã giao thành công hoặc đã hủy");
        }
        order.setSave(DISABLED);
        return phieuXuatMapper.toResponse(phieuXuatRepository.save(order));
    }

    @Override
    @Transactional
    public PhieuXuatResponse restore(int id) {
        PhieuXuatEntity order = loadOrder(id);
        if (!DISABLED.equals(order.getSave())) {
            throw new InvalidOperationException("Đơn hàng không nằm trong mục lưu trữ");
        }
        order.setSave(ACTIVE);
        return phieuXuatMapper.toResponse(phieuXuatRepository.save(order));
    }

    @Override
    @Transactional(readOnly = true)
    public WordFile exportToWord(int id, String printedBy) {
        ensureExists(id);
        OrderDetailResponse detail = phieuXuatService.findOrderDetailById(id, null, true);
        byte[] content = orderWordExporter.build(detail, printedBy);
        String fileName = "Phieu_Xuat_" + id + "_" + FILE_TS.format(ZonedDateTime.now(VN_ZONE)) + ".doc";
        return new WordFile(fileName, content);
    }

    private PhieuXuatEntity loadOrder(int id) {
        return phieuXuatRepository.findById((long) id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng id=" + id));
    }

    private PhieuXuatEntity loadActiveOrder(int id) {
        PhieuXuatEntity order = loadOrder(id);
        if (!ACTIVE.equals(order.getSave())) {
            throw new InvalidOperationException("Đơn hàng đang được lưu trữ, hãy khôi phục trước khi thao tác");
        }
        return order;
    }

    private void ensureExists(int id) {
        if (!phieuXuatRepository.existsById((long) id)) {
            throw new ResourceNotFoundException("Không tìm thấy đơn hàng id=" + id);
        }
    }

    private int currentStatus(PhieuXuatEntity order) {
        if (order.getStatus() == null) {
            throw new IllegalStateException("Trạng thái đơn hàng không hợp lệ");
        }
        return order.getStatus();
    }

    private void ensurePaymentReady(PhieuXuatEntity order) {
        PaymentStatus ps = order.getStatusPayment();
        if (PaymentStatus.FAILED.equals(ps)) {
            throw new InvalidOperationException("Đơn hàng đã hết hạn hoặc thanh toán thất bại, không thể duyệt");
        }
        if (!isCod(order) && !PaymentStatus.COMPLETED.equals(ps)) {
            throw new InvalidOperationException("Đơn thanh toán online chưa được thanh toán thành công");
        }
    }

    private boolean isCod(PhieuXuatEntity order) {
        return isBlank(order.getPayment()) || "COD".equalsIgnoreCase(order.getPayment().trim());
    }

    private String label(int status) {
        return orderStatusMapping.mapOrderStatusLabel(status);
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private String clip(String s) {
        return s.length() <= 255 ? s : s.substring(0, 255);
    }
}
