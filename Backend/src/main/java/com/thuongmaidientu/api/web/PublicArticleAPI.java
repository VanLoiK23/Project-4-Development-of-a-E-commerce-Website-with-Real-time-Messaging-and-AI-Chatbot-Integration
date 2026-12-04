package com.thuongmaidientu.api.web;

import java.util.List;
import java.util.Date;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import jakarta.validation.Valid;

import com.thuongmaidientu.dto.response.ArticleResponse;
import com.thuongmaidientu.dto.response.BlogCategoryResponse;
import com.thuongmaidientu.dto.CommentArticleDTO;
import com.thuongmaidientu.dto.request.ArticleCommentRequest;
import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.service.ArticleService;
import com.thuongmaidientu.service.CommentArticleService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/articles")
@RequiredArgsConstructor
public class PublicArticleAPI {

	private final ArticleService articleService;
	private final CommentArticleService commentArticleService;
	private final KhachHangRepository khachHangRepository;

	@GetMapping
	public ResponseEntity<Page<ArticleResponse>> getArticles(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "6") int size,
			@RequestParam(defaultValue = "createAt") String sortBy,
			@RequestParam(defaultValue = "desc") String direction) {

		Sort sort = direction.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
		Pageable pageable = PageRequest.of(page, size, sort);
		return ResponseEntity.ok(articleService.getPublicArticles(pageable));
	}

	@GetMapping("/featured")
	public ResponseEntity<ArticleResponse> getFeaturedArticle() {
		return ResponseEntity.ok(articleService.getFeaturedArticle());
	}

	@GetMapping("/categories")
	public ResponseEntity<List<BlogCategoryResponse>> getCategories() {
		return ResponseEntity.ok(articleService.getCategories());
	}

	@GetMapping("/category/{category}")
	public ResponseEntity<Page<ArticleResponse>> getArticlesByCategory(
			@PathVariable String category,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "6") int size,
			@RequestParam(defaultValue = "createAt") String sortBy,
			@RequestParam(defaultValue = "desc") String direction) {

		Sort sort = direction.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
		Pageable pageable = PageRequest.of(page, size, sort);
		return ResponseEntity.ok(articleService.getArticlesByCategory(category, pageable));
	}

	@GetMapping("/search")
	public ResponseEntity<Page<ArticleResponse>> searchArticles(
			@RequestParam(defaultValue = "") String keyword,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "6") int size,
			@RequestParam(defaultValue = "createAt") String sortBy,
			@RequestParam(defaultValue = "desc") String direction) {

		Sort sort = direction.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
		Pageable pageable = PageRequest.of(page, size, sort);
		return ResponseEntity.ok(articleService.searchArticles(keyword, pageable));
	}

	@GetMapping("/{slug}")
	public ResponseEntity<ArticleResponse> getArticleBySlug(@PathVariable String slug) {
		return ResponseEntity.ok(articleService.getArticleBySlug(slug));
	}

	@GetMapping("/{slug}/comments")
	public ResponseEntity<List<CommentArticleDTO>> getArticleComments(@PathVariable String slug) {
		ArticleResponse article = articleService.getArticleBySlug(slug);
		if (article == null) {
			return ResponseEntity.notFound().build();
		}
		List<CommentArticleDTO> comments = commentArticleService.findByArticleId(article.getId());
		comments.sort((a, b) -> {
			if (a.getNgayDanhGia() == null) return 1;
			if (b.getNgayDanhGia() == null) return -1;
			return b.getNgayDanhGia().compareTo(a.getNgayDanhGia());
		});
		return ResponseEntity.ok(comments);
	}

	@PreAuthorize("isAuthenticated()")
	@PostMapping("/{slug}/comments")
	public ResponseEntity<?> addArticleComment(
			@PathVariable String slug,
			@Valid @RequestBody ArticleCommentRequest request,
			Authentication authentication) {
		ArticleResponse article = articleService.getArticleBySlug(slug);
		if (article == null) {
			return ResponseEntity.notFound().build();
		}

		KhachHangEntity customer = khachHangRepository.findByEmail(authentication.getName()).orElse(null);
		if (customer == null) {
			return ResponseEntity.status(403).body(Map.of("message", "Tài khoản chưa có hồ sơ khách hàng để bình luận."));
		}

		CommentArticleDTO comment = new CommentArticleDTO();
		comment.setContent(request.getContent().trim());
		comment.setRating(request.getRating().doubleValue());
		comment.setIdClient(customer.getMaKhachHang());
		comment.setNameClient(customer.getHoTen());
		comment.setIdArticle(article.getId());
		comment.setFeedback(0);
		comment.setNgayDanhGia(new Date());

		CommentArticleDTO saved = commentArticleService.save(comment);
		saved.setNameClient(customer.getHoTen());
		return ResponseEntity.ok(saved);
	}
}
