package com.thuongmaidientu.api.admin;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.NhaCungCapDTO;
import com.thuongmaidientu.service.NhacungcapService;

@RestController(value = "NhacungcapApiOfAdmin")
@RequestMapping("/quan-tri/nha-cung-cap")
public class NhacungcapAPI {

	@Autowired
	private NhacungcapService nhacungcapService;

	@GetMapping(params = "!page")
	public ResponseEntity<List<NhaCungCapDTO>> showListImport() {
		try {
			List<NhaCungCapDTO> suppliers = nhacungcapService.selectAll();
			if (suppliers == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			return ResponseEntity.ok(suppliers);
		} catch (Exception exception) {
			exception.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping(params = "page")
	public ResponseEntity<PageImpl<NhaCungCapDTO>> getAdminSuppliers(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(required = false) String keyword,
			@RequestParam(defaultValue = "newest") String sort) {
		if (page < 0 || size < 1 || size > 100) return ResponseEntity.badRequest().build();
		var pageable = PageRequest.of(page, size,
				"oldest".equals(sort) ? Sort.by("id").ascending() : Sort.by("id").descending());
		if (keyword == null || keyword.isBlank()) {
			return ResponseEntity.ok(new PageImpl<>(
					nhacungcapService.findAll(pageable), pageable, nhacungcapService.getTotalItem()));
		}
		String query = keyword.trim().toLowerCase();
		List<NhaCungCapDTO> filtered = nhacungcapService.selectAll().stream()
				.filter(item -> item.getTenNhaCungCap() != null
						&& item.getTenNhaCungCap().toLowerCase().contains(query)
						|| item.getEmail() != null && item.getEmail().toLowerCase().contains(query)
						|| item.getSoDienThoai() != null && item.getSoDienThoai().contains(query))
				.sorted((left, right) -> "oldest".equals(sort)
						? left.getId().compareTo(right.getId()) : right.getId().compareTo(left.getId()))
				.toList();
		List<NhaCungCapDTO> content = filtered.stream().skip((long) page * size).limit(size).toList();
		return ResponseEntity.ok(new PageImpl<>(content, pageable, filtered.size()));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PostMapping
	public ResponseEntity<?> createSupplier(@RequestBody NhaCungCapDTO request) {
		String validationError = supplierValidationError(request);
		if (validationError != null) {
			return ResponseEntity.badRequest().body(Map.of("message", validationError));
		}
		trimSupplierFields(request);
		if (nhacungcapService.checkNewValue(request.getTenNhaCungCap())) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
		request.setId(null);
		request.setTrash("active");
		if (request.getStatus() == null) request.setStatus(1);
		return ResponseEntity.status(HttpStatus.CREATED).body(nhacungcapService.save(request));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/{id}")
	public ResponseEntity<NhaCungCapDTO> getSupplier(@PathVariable int id) {
		NhaCungCapDTO supplier = nhacungcapService.findById(id);
		return supplier == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(supplier);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PutMapping("/{id}")
	public ResponseEntity<?> updateSupplier(
			@PathVariable int id, @RequestBody NhaCungCapDTO request) {
		NhaCungCapDTO existing = nhacungcapService.findById(id);
		if (existing == null) return ResponseEntity.notFound().build();
		String validationError = supplierValidationError(request);
		if (validationError != null) {
			return ResponseEntity.badRequest().body(Map.of("message", validationError));
		}
		trimSupplierFields(request);
		if (!request.getTenNhaCungCap().equalsIgnoreCase(existing.getTenNhaCungCap())
				&& nhacungcapService.checkNewValue(request.getTenNhaCungCap())) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
		request.setId((long) id);
		request.setTrash(existing.getTrash());
		if (request.getStatus() == null) request.setStatus(existing.getStatus());
		return ResponseEntity.ok(nhacungcapService.save(request));
	}

	private String supplierValidationError(NhaCungCapDTO request) {
		if (request == null) return "Vui lòng nhập đầy đủ thông tin nhà cung cấp.";
		if (!hasTextWithin(request.getTenNhaCungCap(), 255)) {
			return "Tên nhà cung cấp là bắt buộc và tối đa 255 ký tự.";
		}
		if (!hasTextWithin(request.getEmail(), 255)) {
			return "Email là bắt buộc và tối đa 255 ký tự.";
		}
		if (!request.getEmail().trim().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
			return "Email không đúng định dạng.";
		}
		if (!hasTextWithin(request.getSoDienThoai(), 30)) {
			return "Số điện thoại là bắt buộc và tối đa 30 ký tự.";
		}
		String phone = request.getSoDienThoai().trim();
		int phoneDigits = phone.replaceAll("\\D", "").length();
		if (!phone.matches("^\\+?[0-9\\s().-]+$") || phoneDigits < 9 || phoneDigits > 11) {
			return "Số điện thoại phải có từ 9 đến 11 chữ số.";
		}
		if (!hasTextWithin(request.getDiaChi(), 255)) {
			return "Địa chỉ là bắt buộc và tối đa 255 ký tự.";
		}
		return null;
	}

	private boolean hasTextWithin(String value, int maxLength) {
		return value != null && !value.isBlank() && value.trim().length() <= maxLength;
	}

	private void trimSupplierFields(NhaCungCapDTO request) {
		request.setTenNhaCungCap(request.getTenNhaCungCap().trim());
		request.setDiaChi(request.getDiaChi().trim());
		request.setEmail(request.getEmail().trim());
		request.setSoDienThoai(request.getSoDienThoai().trim());
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PatchMapping("/{id}/status")
	public ResponseEntity<Map<String, Object>> updateSupplierStatus(
			@PathVariable int id, @RequestBody Map<String, Boolean> request) {
		if (nhacungcapService.findById(id) == null) return ResponseEntity.notFound().build();
		boolean active = Boolean.TRUE.equals(request.get("isActive"));
		nhacungcapService.updateStatus(id, active ? 1 : 0);
		return ResponseEntity.ok(Map.of("id", id, "isActive", active));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Map<String, String>> deleteSupplier(@PathVariable int id) {
		if (nhacungcapService.findById(id) == null) return ResponseEntity.notFound().build();
		nhacungcapService.updateTrash(id, "disable");
		return ResponseEntity.ok(Map.of("message", "Đã xóa nhà cung cấp."));
	}

	@DeleteMapping
	public ResponseEntity<String> deleteNCC(@RequestParam("id") int id) {
		try {
			nhacungcapService.updateTrash(id, "disable");
			return ResponseEntity.ok("Delete Success");
		} catch (Exception exception) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Lỗi khi xóa sản phẩm");
		}
	}

	@RequestMapping(value = "/check-NCC-name", method = RequestMethod.POST)
	@ResponseBody
	public Map<String, Object> checkSupplierName(@RequestParam("new") String newValue) {
		Map<String, Object> response = new HashMap<>();
		response.put("exists", nhacungcapService.checkNewValue(newValue));
		return response;
	}

	@RequestMapping(value = "/edit_NCC", method = RequestMethod.GET)
	@ResponseBody
	public Map<String, Object> editSupplier(@RequestParam("id") Integer id) {
		Map<String, Object> response = new HashMap<>();
		response.put("exists", nhacungcapService.findById(id));
		return response;
	}
}
