package com.thuongmaidientu.api.admin;


import org.springframework.data.web.PagedModel;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.request.CommentProductRequest;
import com.thuongmaidientu.dto.request.ReviewFilter;
import com.thuongmaidientu.dto.response.CommentProductResponse;
import com.thuongmaidientu.service.CommentProductService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/reviews")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class ProductCommentController {
	private final CommentProductService reviewService;

	@GetMapping
	public ResponseEntity<PagedModel<CommentProductResponse>> getReviews(@ModelAttribute ReviewFilter filter) {
		return ResponseEntity.ok(new PagedModel<>(reviewService.getReviews(filter)));
	}

	@GetMapping("/{id}")
	public ResponseEntity<CommentProductResponse> getDetail(@PathVariable int id) {
		return ResponseEntity.ok(reviewService.getDetail(id));
	}

	@PostMapping("/{id}/reply")
	public ResponseEntity<CommentProductResponse> reply(
			@PathVariable int id,
			@RequestBody CommentProductRequest request,
			Authentication authentication) {
		return ResponseEntity.ok(reviewService.reply(id, request.getFeedbackContent(), name(authentication)));
	}

	@PutMapping("/{id}/reply")
	public ResponseEntity<CommentProductResponse> updateReply(
			@PathVariable int id,
			@RequestBody CommentProductRequest request,
			Authentication authentication) {
		return ResponseEntity.ok(reviewService.updateReply(id, request.getFeedbackContent(), name(authentication)));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable int id) {
		reviewService.delete(id);
		return ResponseEntity.noContent().build();
	}

	private String name(Authentication authentication) {
		return authentication != null ? authentication.getName() : null;
	}
}
