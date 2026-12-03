package com.thuongmaidientu.api.admin;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.thuongmaidientu.service.CloudinaryService;
import com.thuongmaidientu.util.CloudinaryImageValidator;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/quan-tri/uploads")
@RequiredArgsConstructor
public class AdminImageUploadAPI {
	private static final long MAX_IMAGE_SIZE_BYTES = 5L * 1024 * 1024;

	private final CloudinaryService cloudinaryService;

	@PreAuthorize("hasRole('ADMIN')")
	@PostMapping(value = "/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<Map<String, String>> uploadImage(@RequestParam("file") MultipartFile file)
			throws IOException {
		if (file == null || file.isEmpty()) {
			return ResponseEntity.badRequest().body(Map.of("message", "Vui lòng chọn ảnh để tải lên."));
		}
		if (file.getSize() > MAX_IMAGE_SIZE_BYTES) {
			return ResponseEntity.badRequest()
					.body(Map.of("message", "Ảnh không được vượt quá 5 MB."));
		}
		if (!CloudinaryImageValidator.isSupportedImage(file.getBytes())) {
			return ResponseEntity.badRequest().body(Map.of(
					"message", "File phải là ảnh JPEG, PNG, GIF hoặc WEBP hợp lệ."));
		}

		String imageUrl = cloudinaryService.uploadFile(file, "admin/" + UUID.randomUUID());
		if (!CloudinaryImageValidator.isValidUrl(imageUrl)) {
			return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
					.body(Map.of("message", "Cloudinary không trả về URL ảnh hợp lệ."));
		}
		return ResponseEntity.ok(Map.of("url", imageUrl));
	}
}
