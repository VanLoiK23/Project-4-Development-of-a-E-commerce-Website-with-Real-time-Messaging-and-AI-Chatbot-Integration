package com.thuongmaidientu.api.web;

import com.thuongmaidientu.dto.request.CancelOrderRequest;
import com.thuongmaidientu.dto.response.OrderDetailResponse;
import com.thuongmaidientu.dto.response.PhieuXuatResponse;
import com.thuongmaidientu.service.PhieuXuatService;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/customer/orders")
@RequiredArgsConstructor
public class CustomerOrderController {

    private final PhieuXuatService phieuXuatService;

    @PostMapping("/{id}/cancel")
    public ResponseEntity<PhieuXuatResponse> requestCancelOrder(
            @PathVariable int id,
            @RequestBody(required = false) CancelOrderRequest request,
            Authentication authentication) {
        String email = authentication.getName();
        String reason = request != null ? request.getReason() : null;
        return ResponseEntity.ok(phieuXuatService.requestCancelOrder(id, reason, email));
    }

    @GetMapping("/not-finish")
    public ResponseEntity<Page<PhieuXuatResponse>> getOrdersNotFinish(
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) String codeCart,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "thoiGian") String sortBy,
            @RequestParam(defaultValue = "desc") String direction,
            Authentication authentication) {
        String email = authentication.getName();
        Pageable pageable = buildPageable(page, size, sortBy, direction);
        return ResponseEntity.ok(phieuXuatService.fetchOrderNotFinish(email, status, codeCart, pageable));
    }

    @GetMapping("/finish")
    public ResponseEntity<Page<PhieuXuatResponse>> getOrdersFinish(
            @RequestParam(required = false) String codeCart,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "thoiGian") String sortBy,
            @RequestParam(defaultValue = "desc") String direction,
            Authentication authentication) {
        String email = authentication.getName();
        Pageable pageable = buildPageable(page, size, sortBy, direction);
        return ResponseEntity.ok(phieuXuatService.fetchOrderFinish(email, codeCart, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDetailResponse> getOrderDetail(
            @PathVariable int id,
            Authentication authentication) {
        String email = authentication.getName();
        boolean isAdmin = hasAdminRole(authentication);
        return ResponseEntity.ok(phieuXuatService.findOrderDetailById(id, email, isAdmin));
    }

    private Pageable buildPageable(int page, int size, String sortBy, String direction) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        Sort sort = "asc".equalsIgnoreCase(direction)
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();
        return PageRequest.of(safePage, safeSize, sort);
    }

    private boolean hasAdminRole(Authentication authentication) {
        if (authentication == null || authentication.getAuthorities() == null) {
            return false;
        }
        return authentication.getAuthorities().stream()
                .anyMatch(auth -> "ROLE_ADMIN".equals(auth.getAuthority()) || "ADMIN".equals(auth.getAuthority()));
    }
}