package com.thuongmaidientu.api.admin;

import java.nio.charset.StandardCharsets;

import org.springframework.data.domain.Page;
import org.springframework.data.web.PagedModel;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.request.CancelOrderRequest;
import com.thuongmaidientu.dto.request.OrderFilter;
import com.thuongmaidientu.dto.request.UpdateOrderStatusRequest;
import com.thuongmaidientu.dto.response.OrderDetailResponse;
import com.thuongmaidientu.dto.response.PhieuXuatResponse;
import com.thuongmaidientu.service.AdminOrderService;

import lombok.RequiredArgsConstructor;

@RestController(value = "orderManagementApiOfAdmin")
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class OrderController {

    private final AdminOrderService adminOrderService;

    @GetMapping
    public ResponseEntity<PagedModel<PhieuXuatResponse>> getOrders(@ModelAttribute OrderFilter filter) {
        Page<PhieuXuatResponse> page = adminOrderService.getOrders(filter);
        return ResponseEntity.ok(new PagedModel<>(page));
    }

    @GetMapping("/archived")
    public ResponseEntity<PagedModel<PhieuXuatResponse>> getArchivedOrders(@ModelAttribute OrderFilter filter) {
        return ResponseEntity.ok(new PagedModel<>(adminOrderService.getArchivedOrders(filter)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDetailResponse> getDetail(@PathVariable int id) {
        return ResponseEntity.ok(adminOrderService.getOrderDetail(id));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<PhieuXuatResponse> updateStatus(
            @PathVariable int id,
            @Validated @RequestBody UpdateOrderStatusRequest request) {
        return ResponseEntity.ok(adminOrderService.updateStatus(id, request.getStatus()));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<PhieuXuatResponse> cancel(
            @PathVariable int id,
            @RequestBody(required = false) CancelOrderRequest request) {
        return ResponseEntity.ok(adminOrderService.cancelByStaff(id, request != null ? request.getReason() : null));
    }

    @PostMapping("/{id}/cancel-request/approve")
    public ResponseEntity<PhieuXuatResponse> approveCancelRequest(@PathVariable int id) {
        return ResponseEntity.ok(adminOrderService.approveCancelRequest(id));
    }

    @PostMapping("/{id}/cancel-request/reject")
    public ResponseEntity<PhieuXuatResponse> rejectCancelRequest(
            @PathVariable int id,
            @RequestBody(required = false) CancelOrderRequest request) {
        return ResponseEntity.ok(adminOrderService.rejectCancelRequest(id, request != null ? request.getReason() : null));
    }

    @PatchMapping("/{id}/archive")
    public ResponseEntity<PhieuXuatResponse> archive(@PathVariable int id) {
        return ResponseEntity.ok(adminOrderService.archive(id));
    }

    @PatchMapping("/{id}/restore")
    public ResponseEntity<PhieuXuatResponse> restore(@PathVariable int id) {
        return ResponseEntity.ok(adminOrderService.restore(id));
    }

    @GetMapping("/{id}/export")
    public ResponseEntity<byte[]> export(@PathVariable int id, Authentication authentication) {
        String printedBy = authentication != null ? authentication.getName() : "";
        AdminOrderService.WordFile file = adminOrderService.exportToWord(id, printedBy);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(file.fileName(), StandardCharsets.UTF_8).build()
                                .toString())
                .contentType(MediaType.parseMediaType("application/msword"))
                .contentLength(file.content().length)
                .body(file.content());
    }
}
