package com.thuongmaidientu.api.admin;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PagedModel;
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

import com.thuongmaidientu.dto.DiscountDTO;
import com.thuongmaidientu.service.DiscountService;

@RestController(value = "DiscountApiOfAdmin")
@RequestMapping("/quan-tri/ma-giam-gia")
public class DiscountAPI {

	@Autowired
	private DiscountService discountService;

	@GetMapping(params = "id")
	public ResponseEntity<List<DiscountDTO>> getAllDiscount(@RequestParam("id") int id) {
		try {
			List<DiscountDTO> discounts = discountService.selectAll();
			if (discounts == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			return ResponseEntity.ok(discounts);
		} catch (Exception exception) {
			exception.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping(params = "page")
	public ResponseEntity<PagedModel<DiscountDTO>> getAdminDiscounts(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(required = false) String keyword,
			@RequestParam(required = false) Integer status,
			@RequestParam(defaultValue = "newest") String sort) {
		if (page < 0 || size < 1 || size > 100) return ResponseEntity.badRequest().build();
		var pageable = PageRequest.of(page, size,
				"oldest".equals(sort) ? Sort.by("id").ascending() : Sort.by("id").descending());
		if ((keyword == null || keyword.isBlank()) && status == null) {
			return ResponseEntity.ok(new PagedModel<>(new PageImpl<>(
					discountService.findAll(pageable), pageable, discountService.getTotalItem())));
		}
		String query = keyword == null ? "" : keyword.trim().toLowerCase();
		List<DiscountDTO> filtered = discountService.selectAll().stream()
				.filter(item -> (query.isBlank()
						|| item.getCode() != null && item.getCode().toLowerCase().contains(query)
						|| item.getDescription() != null && item.getDescription().toLowerCase().contains(query))
						&& (status == null || status.equals(item.getStatus())))
				.sorted((left, right) -> "oldest".equals(sort)
						? left.getId().compareTo(right.getId()) : right.getId().compareTo(left.getId()))
				.toList();
		List<DiscountDTO> content = filtered.stream().skip((long) page * size).limit(size).toList();
		return ResponseEntity.ok(new PagedModel<>(new PageImpl<>(content, pageable, filtered.size())));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PostMapping
	public ResponseEntity<?> createDiscount(@RequestBody DiscountDTO request) {
		if (!isValidDiscount(request)) return ResponseEntity.badRequest().build();
		request.setCode(request.getCode().trim());
		request.setDescription(request.getDescription().trim());
		if (discountService.checkNewCode(request.getCode())) {
			return ResponseEntity.status(HttpStatus.CONFLICT)
					.body(Map.of("message", "Mã giảm giá đã tồn tại. Hãy chọn mã khác."));
		}
		request.setId(null);
		request.setTrash("active");
		if (request.getStatus() == null) request.setStatus(1);
		return ResponseEntity.status(HttpStatus.CREATED).body(discountService.save(request));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/{id}")
	public ResponseEntity<DiscountDTO> getAdminDiscount(@PathVariable int id) {
		DiscountDTO discount = discountService.findById(id);
		return discount == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(discount);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PutMapping("/{id}")
	public ResponseEntity<?> updateDiscount(
			@PathVariable int id, @RequestBody DiscountDTO request) {
		DiscountDTO existing = discountService.findById(id);
		if (existing == null) return ResponseEntity.notFound().build();
		if (!isValidDiscount(request)) return ResponseEntity.badRequest().build();
		request.setCode(request.getCode().trim());
		request.setDescription(request.getDescription().trim());
		if (!request.getCode().equalsIgnoreCase(existing.getCode())
				&& discountService.checkNewCode(request.getCode())) {
			return ResponseEntity.status(HttpStatus.CONFLICT)
					.body(Map.of("message", "Mã giảm giá đã tồn tại. Hãy chọn mã khác."));
		}
		request.setId((long) id);
		request.setTrash(existing.getTrash());
		if (request.getStatus() == null) request.setStatus(existing.getStatus());
		return ResponseEntity.ok(discountService.save(request));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PatchMapping("/{id}/status")
	public ResponseEntity<Map<String, Object>> updateDiscountStatus(
			@PathVariable int id, @RequestBody Map<String, Boolean> request) {
		if (discountService.findById(id) == null) return ResponseEntity.notFound().build();
		boolean active = Boolean.TRUE.equals(request.get("isActive"));
		discountService.updateStatus(id, active ? 1 : 0);
		return ResponseEntity.ok(Map.of("id", id, "isActive", active));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Map<String, String>> deleteAdminDiscount(@PathVariable int id) {
		if (discountService.findById(id) == null) return ResponseEntity.notFound().build();
		discountService.updateTrash(id, "disable");
		return ResponseEntity.ok(Map.of("message", "Đã xóa mã giảm giá."));
	}

	private boolean isValidDiscount(DiscountDTO request) {
		return request != null
				&& request.getCode() != null && !request.getCode().isBlank()
				&& request.getCode().trim().length() <= 255
				&& request.getDiscountAmount() != null && request.getDiscountAmount() > 0
				&& request.getNumberUsed() != null && request.getNumberUsed() >= 0
				&& request.getPaymentLimit() != null && request.getPaymentLimit() >= 0
				&& request.getExpirationDate() != null
				&& request.getDescription() != null && !request.getDescription().isBlank()
				&& request.getDescription().trim().length() <= 255;
	}

	@DeleteMapping
	public ResponseEntity<String> deleteDiscount(@RequestParam("id") int id) {
		try {
			discountService.updateTrash(id, "disable");
			return ResponseEntity.ok("Delete Success");
		} catch (Exception exception) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Lỗi khi xóa sản phẩm");
		}
	}

	@RequestMapping(value = "/check-Discount-name", method = RequestMethod.POST)
	@ResponseBody
	public Map<String, Object> checkDiscountName(@RequestParam("new") String newValue) {
		Map<String, Object> response = new HashMap<>();
		response.put("exists", discountService.checkNewCode(newValue));
		return response;
	}

	@RequestMapping(value = "/edit_Discount", method = RequestMethod.GET)
	@ResponseBody
	public Map<String, Object> editDiscount(@RequestParam("id") Integer id) {
		Map<String, Object> response = new HashMap<>();
		response.put("exists", discountService.findById(id));
		return response;
	}
}
