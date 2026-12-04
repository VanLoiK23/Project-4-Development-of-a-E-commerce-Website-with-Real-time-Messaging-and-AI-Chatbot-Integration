package com.thuongmaidientu.api.admin;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.response.NhaCungCapResponse;
import com.thuongmaidientu.service.NhacungcapService;

import lombok.RequiredArgsConstructor;

@RestController(value = "SupplierApiOfAdmin")
@RequestMapping("/api/admin/suppliers")
@RequiredArgsConstructor 
public class NhacungcapController {

	private final NhacungcapService nhacungcapService;

	@GetMapping
	public ResponseEntity<List<NhaCungCapResponse>> fetchProviders() {
		List<NhaCungCapResponse> responses = nhacungcapService.fetchProviders();
		return ResponseEntity.ok(responses);
	}

}
