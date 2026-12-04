package com.thuongmaidientu.api.admin;

import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.request.AccountFilter;
import com.thuongmaidientu.dto.request.UserRequest;
import com.thuongmaidientu.dto.request.validation.OnCreate;
import com.thuongmaidientu.dto.request.validation.OnUpdate;
import com.thuongmaidientu.dto.response.UserResponse;
import com.thuongmaidientu.service.KhachHangService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/accounts")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AccountController {

    private final KhachHangService accountService;

    @GetMapping
    public ResponseEntity<PagedModel<UserResponse>> getAccounts(
            @ModelAttribute AccountFilter filter) {
        Page<UserResponse> page = accountService.getAccountsPage(filter);
        return ResponseEntity.ok(new PagedModel<>(page));
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(accountService.getAccountById(id));
    }

    @PostMapping
    public ResponseEntity<UserResponse> create(
            @Validated(OnCreate.class) @RequestBody UserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(accountService.createAccount(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> update(
            @PathVariable Long id,
            @Validated(OnUpdate.class) @RequestBody UserRequest request) {
        return ResponseEntity.ok(accountService.updateAccount(id, request));
    }

    @PatchMapping("/{id}/lock")
    public ResponseEntity<Map<String, String>> lock(@PathVariable Long id) {
        accountService.lockAccount(id);
        return ResponseEntity.ok(Map.of("message", "Đã khoá tài khoản id=" + id));
    }

    @PatchMapping("/{id}/unlock")
    public ResponseEntity<Map<String, String>> unlock(@PathVariable Long id) {
        accountService.unlockAccount(id);
        return ResponseEntity.ok(Map.of("message", "Đã mở khoá tài khoản id=" + id));
    }

    @DeleteMapping("/{id}/permanent")
    public ResponseEntity<Map<String, String>> hardDelete(@PathVariable Long id) {
        accountService.deleteAccount(id);
        return ResponseEntity.ok(Map.of("message", "Đã xóa vĩnh viễn tài khoản id=" + id));
    }
}
