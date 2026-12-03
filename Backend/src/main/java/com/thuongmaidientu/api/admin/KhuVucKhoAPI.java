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

import com.thuongmaidientu.dto.KhuVucKhoDTO;
import com.thuongmaidientu.service.CategoryService;
import com.thuongmaidientu.service.ColorService;
import com.thuongmaidientu.service.KhuVucKhoService;
import com.thuongmaidientu.service.RamService;
import com.thuongmaidientu.service.RomService;
import com.thuongmaidientu.service.XuatxuService;

@RestController(value = "KhoApiOfAdmin")
@RequestMapping("/quan-tri/khu-vuc-kho")
public class KhuVucKhoAPI {
	@Autowired
	private KhuVucKhoService khoService;

	@DeleteMapping
	public ResponseEntity<String> deleteKho(@RequestParam("id") int id) {
		try {
			khoService.updateTrash(id, "disable");

			return ResponseEntity.ok("Delete Success");
		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Lỗi khi xóa sản phẩm");
		}
	}

	@RequestMapping(value = "/check-kho-name", method = RequestMethod.POST)
	@ResponseBody
	public Map<String, Object> checkAttributeName(@RequestParam("new") String newValue) {
		Map<String, Object> response = new HashMap<>();
		boolean exists = false;

		exists = khoService.checkNewValue(newValue);

		response.put("exists", exists);

		return response;
	}

	@RequestMapping(value = "/edit_Kho", method = RequestMethod.GET)
	@ResponseBody
	public Map<String, Object> edit_Attribute(@RequestParam("id") Integer id) {
		Map<String, Object> response = new HashMap<>();

		response.put("exists", khoService.findById(id));

		return response;
	}
	
	@GetMapping(params = "!page")
	public ResponseEntity<List<KhuVucKhoDTO>> getKho() {
		try {
			List<KhuVucKhoDTO> pDto = khoService.selectAll();
			if (pDto == null) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			}
			return ResponseEntity.ok(pDto);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping(params = "page")
	public ResponseEntity<PageImpl<KhuVucKhoDTO>> getAdminWarehouses(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(required = false) String keyword,
			@RequestParam(defaultValue = "newest") String sort) {
		if (page < 0 || size < 1 || size > 100) return ResponseEntity.badRequest().build();
		var pageable = PageRequest.of(page, size,
				"oldest".equals(sort)
						? Sort.by("maKhuVuc").ascending()
						: Sort.by("maKhuVuc").descending());
		if (keyword == null || keyword.isBlank()) {
			return ResponseEntity.ok(new PageImpl<>(
					khoService.findAll(pageable), pageable, khoService.getTotalItem()));
		}
		String query = keyword.trim().toLowerCase();
		List<KhuVucKhoDTO> filtered = khoService.selectAll().stream()
				.filter(item -> item.getTenKhuVuc() != null && item.getTenKhuVuc().toLowerCase().contains(query)
						|| item.getGhiChu() != null && item.getGhiChu().toLowerCase().contains(query))
				.sorted((left, right) -> "oldest".equals(sort)
						? left.getId().compareTo(right.getId()) : right.getId().compareTo(left.getId()))
				.toList();
		List<KhuVucKhoDTO> content = filtered.stream().skip((long) page * size).limit(size).toList();
		return ResponseEntity.ok(new PageImpl<>(content, pageable, filtered.size()));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PostMapping
	public ResponseEntity<KhuVucKhoDTO> createWarehouse(@RequestBody KhuVucKhoDTO request) {
		if (!isValidWarehouse(request)) {
			return ResponseEntity.badRequest().build();
		}
		request.setTenKhuVuc(request.getTenKhuVuc().trim());
		if (request.getGhiChu() != null) request.setGhiChu(request.getGhiChu().trim());
		if (khoService.checkNewValue(request.getTenKhuVuc())) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
		request.setId(null);
		request.setTrash("active");
		if (request.getStatus() == null) request.setStatus(1);
		return ResponseEntity.status(HttpStatus.CREATED).body(khoService.save(request));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/{id}")
	public ResponseEntity<KhuVucKhoDTO> getWarehouse(@PathVariable int id) {
		KhuVucKhoDTO warehouse = khoService.findById(id);
		return warehouse == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(warehouse);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PutMapping("/{id}")
	public ResponseEntity<KhuVucKhoDTO> updateWarehouse(
			@PathVariable int id, @RequestBody KhuVucKhoDTO request) {
		KhuVucKhoDTO existing = khoService.findById(id);
		if (existing == null) return ResponseEntity.notFound().build();
		if (!isValidWarehouse(request)) {
			return ResponseEntity.badRequest().build();
		}
		request.setTenKhuVuc(request.getTenKhuVuc().trim());
		if (request.getGhiChu() != null) request.setGhiChu(request.getGhiChu().trim());
		if (!request.getTenKhuVuc().equalsIgnoreCase(existing.getTenKhuVuc())
				&& khoService.checkNewValue(request.getTenKhuVuc())) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
		request.setId((long) id);
		request.setTrash(existing.getTrash());
		if (request.getStatus() == null) request.setStatus(existing.getStatus());
		return ResponseEntity.ok(khoService.save(request));
	}

	private boolean isValidWarehouse(KhuVucKhoDTO request) {
		return request != null
				&& request.getTenKhuVuc() != null
				&& !request.getTenKhuVuc().isBlank()
				&& request.getTenKhuVuc().trim().length() <= 255
				&& (request.getGhiChu() == null || request.getGhiChu().length() <= 255);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PatchMapping("/{id}/status")
	public ResponseEntity<Map<String, Object>> updateWarehouseStatus(
			@PathVariable int id, @RequestBody Map<String, Boolean> request) {
		if (khoService.findById(id) == null) return ResponseEntity.notFound().build();
		boolean active = Boolean.TRUE.equals(request.get("isActive"));
		khoService.updateStatus(id, active ? 1 : 0);
		return ResponseEntity.ok(Map.of("id", id, "isActive", active));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Map<String, String>> deleteWarehouse(@PathVariable int id) {
		if (khoService.findById(id) == null) return ResponseEntity.notFound().build();
		khoService.updateTrash(id, "disable");
		return ResponseEntity.ok(Map.of("message", "Đã xóa khu vực kho."));
	}
}
