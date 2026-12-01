package com.thuongmaidientu.api.web;

import com.thuongmaidientu.dto.response.CartResponse;
import com.thuongmaidientu.dto.request.CartItemRequest;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.service.CartService;
import com.thuongmaidientu.service.SystemConfigService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @GetMapping
    public ResponseEntity<CartResponse> getMyCart(Authentication auth) {
        CartResponse cart = cartService.getOrCreateCartByEmail(currentUser(auth));
        return ResponseEntity.ok(cart);
    }

    @PostMapping("/items")
    public ResponseEntity<CartResponse> addItem(
            Authentication auth,
            @Valid @RequestBody CartItemRequest request) {
        CartResponse cart = cartService.addItemToCart(currentUser(auth), request);
        return ResponseEntity.ok(cart);
    }

    @PatchMapping("/items/{cartItemId}")
    public ResponseEntity<CartResponse> updateItem(
            Authentication auth,
            @PathVariable Integer cartItemId,
            @RequestBody Map<String, Integer> body) {
        Integer soluong = body.get("soluong");
        if (soluong == null) {
            return ResponseEntity.badRequest().build();
        }
        CartResponse cart = cartService.updateItemQuantity(currentUser(auth), cartItemId, soluong);
        return ResponseEntity.ok(cart);
    }

    @DeleteMapping("/items/{cartItemId}")
    public ResponseEntity<CartResponse> removeItem(
            Authentication auth,
            @PathVariable Integer cartItemId) {
        CartResponse cart = cartService.removeItemFromCart(currentUser(auth), cartItemId);
        return ResponseEntity.ok(cart);
    }

    @DeleteMapping
    public ResponseEntity<CartResponse> clearCart(Authentication auth) {
        CartResponse cart = cartService.clearCart(currentUser(auth));
        return ResponseEntity.ok(cart);
    }

    @GetMapping("/count")
    public ResponseEntity<Map<String, Integer>> countItems(Authentication auth) {
        Integer count = cartService.countTotalItemsByEmail(currentUser(auth));
        return ResponseEntity.ok(Map.of("count", count));
    }

    private String currentUser(Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalStateException(
                    "Không xác định được người dùng hiện tại");
        }

        String email = authentication.getName();

        return email;
    }
}