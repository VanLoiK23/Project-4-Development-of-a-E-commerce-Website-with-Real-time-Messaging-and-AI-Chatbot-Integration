package com.thuongmaidientu.service;

import org.springframework.data.domain.Page;

import com.thuongmaidientu.dto.request.OrderFilter;
import com.thuongmaidientu.dto.response.OrderDetailResponse;
import com.thuongmaidientu.dto.response.PhieuXuatResponse;

public interface AdminOrderService {

    record WordFile(String fileName, byte[] content) {
    }

    Page<PhieuXuatResponse> getOrders(OrderFilter filter);

    Page<PhieuXuatResponse> getArchivedOrders(OrderFilter filter);

    OrderDetailResponse getOrderDetail(int id);

    PhieuXuatResponse updateStatus(int id, int newStatus);

    PhieuXuatResponse cancelByStaff(int id, String reason);

    PhieuXuatResponse approveCancelRequest(int id);

    PhieuXuatResponse rejectCancelRequest(int id, String reason);

    PhieuXuatResponse archive(int id);

    PhieuXuatResponse restore(int id);

    WordFile exportToWord(int id, String printedBy);
}
