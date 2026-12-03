package com.thuongmaidientu.api.admin;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.ArticleDTO;
import com.thuongmaidientu.service.ArticleService;
import com.thuongmaidientu.service.CloudinaryImageCleanupService;
import com.thuongmaidientu.service.CloudinaryImageDeletionException;
import com.thuongmaidientu.service.CommentArticleService;
import com.thuongmaidientu.util.CloudinaryImageValidator;

@RestController(value = "ArticleApiOfAdmin")
@RequestMapping("/quan-tri/bai-viet")
public class ArticleAPI {
	@Autowired
	private ArticleService articleService;
	
	@Autowired
	private CommentArticleService commentArticleService;

	@Autowired
	private CloudinaryImageCleanupService cloudinaryImageCleanupService;

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/categories")
	public ResponseEntity<List<String>> getAdminArticleCategories() {
		List<String> categories = articleService.selectAllForAdmin().stream()
				.map(ArticleDTO::getCategory)
				.filter(category -> category != null && !category.isBlank())
				.map(String::trim)
				.distinct()
				.sorted(String.CASE_INSENSITIVE_ORDER)
				.toList();
		return ResponseEntity.ok(categories);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping(params = "page")
	public ResponseEntity<PageImpl<ArticleDTO>> getAdminArticles(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(required = false) String keyword,
			@RequestParam(required = false) Integer status,
			@RequestParam(defaultValue = "newest") String sort) {
		if (page < 0 || size < 1 || size > 100) return ResponseEntity.badRequest().build();
		var pageable = PageRequest.of(page, size,
				"oldest".equals(sort) ? Sort.by("id").ascending() : Sort.by("id").descending());
		if ((keyword == null || keyword.isBlank()) && status == null) {
			return ResponseEntity.ok(new PageImpl<>(
					articleService.findAll(pageable), pageable, articleService.getTotalItem()));
		}
		String query = keyword == null ? "" : keyword.trim().toLowerCase();
		List<ArticleDTO> filtered = articleService.selectAllForAdmin().stream()
				.filter(item -> (query.isBlank()
						|| item.getTitle() != null && item.getTitle().toLowerCase().contains(query)
						|| item.getCategory() != null && item.getCategory().toLowerCase().contains(query))
						&& (status == null || status.equals(item.getStatus())))
				.sorted((left, right) -> "oldest".equals(sort)
						? left.getId().compareTo(right.getId()) : right.getId().compareTo(left.getId()))
				.toList();
		List<ArticleDTO> content = filtered.stream().skip((long) page * size).limit(size).toList();
		return ResponseEntity.ok(new PageImpl<>(content, pageable, filtered.size()));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PostMapping
	public ResponseEntity<ArticleDTO> createArticle(@RequestBody ArticleDTO request) {
		if (!isValidArticle(request)) {
			return ResponseEntity.badRequest().build();
		}
		trimArticleFields(request);
		if (articleService.checkNewValue(request.getTitle())) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
		request.setId(null);
		request.setTrash("active");
		if (request.getStatus() == null) request.setStatus(1);
		return ResponseEntity.status(HttpStatus.CREATED).body(articleService.save(request));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/{id}")
	public ResponseEntity<ArticleDTO> getAdminArticle(@PathVariable int id) {
		ArticleDTO article = articleService.findById(id);
		return article == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(article);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PutMapping("/{id}")
	public ResponseEntity<ArticleDTO> updateArticle(
			@PathVariable int id, @RequestBody ArticleDTO request) {
		ArticleDTO existing = articleService.findById(id);
		if (existing == null) return ResponseEntity.notFound().build();
		if (!isValidArticle(request)) {
			return ResponseEntity.badRequest().build();
		}
		trimArticleFields(request);
		if (!request.getTitle().equalsIgnoreCase(existing.getTitle())
				&& articleService.checkNewValue(request.getTitle())) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
		request.setId((long) id);
		request.setTrash(existing.getTrash());
		if (request.getStatus() == null) request.setStatus(existing.getStatus());
		return ResponseEntity.ok(articleService.save(request));
	}

	private boolean isValidArticle(ArticleDTO request) {
		return request != null
				&& hasTextWithin(request.getTitle(), 255)
				&& hasTextWithin(request.getCategory(), 100)
				&& request.getSortDesc() != null && !request.getSortDesc().isBlank()
				&& request.getDetails() != null && !request.getDetails().isBlank()
				&& CloudinaryImageValidator.isValidUrl(request.getImage());
	}

	private boolean hasTextWithin(String value, int maxLength) {
		return value != null && !value.isBlank() && value.trim().length() <= maxLength;
	}

	private void trimArticleFields(ArticleDTO request) {
		request.setTitle(request.getTitle().trim());
		request.setCategory(request.getCategory().trim());
		request.setSortDesc(request.getSortDesc().trim());
		request.setDetails(request.getDetails().trim());
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PatchMapping("/{id}/status")
	public ResponseEntity<Map<String, Object>> updateArticleStatus(
			@PathVariable int id, @RequestBody Map<String, Boolean> request) {
		if (articleService.findById(id) == null) return ResponseEntity.notFound().build();
		boolean active = Boolean.TRUE.equals(request.get("isActive"));
		articleService.updateStatus(id, active ? 1 : 0);
		return ResponseEntity.ok(Map.of("id", id, "isActive", active));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Map<String, String>> deleteAdminArticle(@PathVariable int id) {
		ArticleDTO article = articleService.findById(id);
		if (article == null) return ResponseEntity.notFound().build();
		try {
			cloudinaryImageCleanupService.deleteIfCloudinaryImage(article.getImage());
		} catch (CloudinaryImageDeletionException exception) {
			return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
					.body(Map.of("message", "Không thể xóa ảnh trên Cloudinary; bài viết chưa bị xóa."));
		}
		articleService.updateTrash(id, "disable");
		return ResponseEntity.ok(Map.of("message", "Đã xóa bài viết."));
	}

	@DeleteMapping
	public ResponseEntity<String> deleteBlog(@RequestParam("id") int id) {
		try {
			ArticleDTO article = articleService.findById(id);
			if (article != null) {
				cloudinaryImageCleanupService.deleteIfCloudinaryImage(article.getImage());
			}
			articleService.updateTrash(id, "disable");

			return ResponseEntity.ok("Delete Success");
		} catch (CloudinaryImageDeletionException exception) {
			return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
					.body("Không thể xóa ảnh trên Cloudinary; bài viết chưa bị xóa.");
		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Lỗi khi xóa sản phẩm");
		}
	}
	
	
	@DeleteMapping("/deleteComment")
	public ResponseEntity<String> deleteComment(@RequestParam("idComment") int idComment) {
		try {
			commentArticleService.delete(idComment);

			return ResponseEntity.ok("Delete Success");
		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Lỗi khi xóa sản phẩm");
		}
	}


}
