package com.thuongmaidientu.api.web;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.response.ArticleResponse;
import com.thuongmaidientu.dto.response.BlogCategoryResponse;
import com.thuongmaidientu.service.ArticleService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/articles")
@RequiredArgsConstructor
public class PublicArticleAPI {

	private final ArticleService articleService;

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
}
