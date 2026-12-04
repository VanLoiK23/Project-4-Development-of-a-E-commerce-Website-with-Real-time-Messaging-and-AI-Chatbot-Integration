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

import com.thuongmaidientu.dto.SlideDTO;
import com.thuongmaidientu.service.CloudinaryImageCleanupService;
import com.thuongmaidientu.service.CloudinaryImageDeletionException;
import com.thuongmaidientu.service.SlideService;
import com.thuongmaidientu.util.CloudinaryImageValidator;

@RestController(value = "SlideApiOfAdmin")
@RequestMapping("/quan-tri/banner")
public class SlideAPI {

	@Autowired
	private SlideService slideService;

	@Autowired
	private CloudinaryImageCleanupService cloudinaryImageCleanupService;

	@GetMapping(params = "!page")
	public ResponseEntity<List<SlideDTO>> getAllSlide() {
		try {
			List<SlideDTO> slides = slideService.selectAll();
			if (slides == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			return ResponseEntity.ok(slides);
		} catch (Exception exception) {
			exception.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping(params = "page")
	public ResponseEntity<PageImpl<SlideDTO>> getAdminSlides(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(defaultValue = "newest") String sort) {
		if (page < 0 || size < 1 || size > 100) return ResponseEntity.badRequest().build();
		var pageable = PageRequest.of(page, size,
				"oldest".equals(sort) ? Sort.by("id").ascending() : Sort.by("id").descending());
		return ResponseEntity.ok(new PageImpl<>(
				slideService.findAll(pageable), pageable, slideService.getTotalItem()));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PostMapping
	public ResponseEntity<SlideDTO> createSlide(@RequestBody SlideDTO request) {
		if (!CloudinaryImageValidator.isValidUrl(request.getImage())) {
			return ResponseEntity.badRequest().body(null);
		}
		request.setId(null);
		request.setTrash("active");
		if (request.getStatus() == null) request.setStatus(1);
		return ResponseEntity.status(HttpStatus.CREATED).body(slideService.save(request));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/{id}")
	public ResponseEntity<SlideDTO> getSlide(@PathVariable int id) {
		SlideDTO slide = slideService.findById(id);
		return slide == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(slide);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PutMapping("/{id}")
	public ResponseEntity<SlideDTO> updateSlide(@PathVariable int id, @RequestBody SlideDTO request) {
		SlideDTO existing = slideService.findById(id);
		if (existing == null) return ResponseEntity.notFound().build();
		if (!CloudinaryImageValidator.isValidUrl(request.getImage())) {
			return ResponseEntity.badRequest().body(null);
		}
		request.setId((long) id);
		request.setTrash(existing.getTrash());
		if (request.getStatus() == null) request.setStatus(existing.getStatus());
		return ResponseEntity.ok(slideService.save(request));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PatchMapping("/{id}/status")
	public ResponseEntity<Map<String, Object>> updateSlideStatus(
			@PathVariable int id, @RequestBody Map<String, Boolean> request) {
		if (slideService.findById(id) == null) return ResponseEntity.notFound().build();
		boolean active = Boolean.TRUE.equals(request.get("isActive"));
		slideService.updateStatus(id, active ? 1 : 0);
		return ResponseEntity.ok(Map.of("id", id, "isActive", active));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Map<String, String>> deleteAdminSlide(@PathVariable int id) {
		SlideDTO slide = slideService.findById(id);
		if (slide == null) return ResponseEntity.notFound().build();
		try {
			cloudinaryImageCleanupService.deleteIfCloudinaryImage(slide.getImage());
		} catch (CloudinaryImageDeletionException exception) {
			return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
					.body(Map.of("message", "Không thể xóa ảnh trên Cloudinary; slide chưa bị xóa."));
		}
		slideService.updateTrash(id, "disable");
		return ResponseEntity.ok(Map.of("message", "Đã xóa slide."));
	}

	@DeleteMapping
	public ResponseEntity<String> deleteSlide(@RequestParam("id") int id) {
		try {
			SlideDTO slide = slideService.findById(id);
			if (slide != null) {
				cloudinaryImageCleanupService.deleteIfCloudinaryImage(slide.getImage());
			}
			slideService.updateTrash(id, "disable");
			return ResponseEntity.ok("Delete Success");
		} catch (CloudinaryImageDeletionException exception) {
			return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
					.body("Không thể xóa ảnh trên Cloudinary; slide chưa bị xóa.");
		} catch (Exception exception) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Lỗi khi xóa sản phẩm");
		}
	}

	@RequestMapping(value = "/edit_Slide", method = RequestMethod.GET)
	@ResponseBody
	public Map<String, Object> editSlide(@RequestParam("id") Integer id) {
		Map<String, Object> response = new HashMap<>();
		response.put("exists", slideService.findById(id));
		return response;
	}
}
