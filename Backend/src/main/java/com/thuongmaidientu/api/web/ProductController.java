package com.thuongmaidientu.api.web;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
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

import com.thuongmaidientu.dto.response.CommentProductResponse;
import com.thuongmaidientu.dto.response.ProductRatingSumary;
import com.thuongmaidientu.dto.response.ProductResponse;
import com.thuongmaidientu.service.CommentProductService;
import com.thuongmaidientu.service.ProductService;

@RestController(value = "productController")
@RequestMapping("/api/products")
public class ProductController {
	@Autowired
	private ProductService productService;

	@Autowired
	private CommentProductService commentAndRateService;

	@GetMapping("/{slug}")
	public ResponseEntity<ProductResponse> fetchProductBySlug(@PathVariable(name = "slug") String slug) {
		return ResponseEntity.ok(productService.findProductBySlug(slug));
	}

	@GetMapping("/{slug}/ratings/summary")
	public ResponseEntity<List<ProductRatingSumary>> fetchProductRatingSumary(@PathVariable(name = "slug") String slug) {
		return ResponseEntity.ok(productService.fetchProductRatingSumary(slug));
	}

	@GetMapping("/{slug}/reviews")
	public ResponseEntity<Page<CommentProductResponse>> fetchCommentsByProduct(
			@PathVariable(name = "slug") String slug,
			@RequestParam(name = "page", defaultValue = "1") int page,
			@RequestParam(name = "limit", defaultValue = "5") int limit,
			@RequestParam(name = "sortBy", defaultValue = "ngay_danhgia") String sortBy,
			@RequestParam(name = "rating", required = false) Integer rating,
			@RequestParam(name = "aspect", required = false) String aspect) {

		Pageable pageable = PageRequest.of(
				Math.max(0, page - 1),
				Math.max(1, limit),
				Sort.by(Sort.Direction.DESC, sortBy));

		return ResponseEntity.ok(
				commentAndRateService.findCommentsByProductFilter(
						slug, rating, aspect, pageable));
	}
}
