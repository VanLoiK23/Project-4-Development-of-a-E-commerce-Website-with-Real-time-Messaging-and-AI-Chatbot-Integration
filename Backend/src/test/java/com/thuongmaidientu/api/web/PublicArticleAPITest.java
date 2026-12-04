package com.thuongmaidientu.api.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;

import com.thuongmaidientu.dto.CommentArticleDTO;
import com.thuongmaidientu.dto.request.ArticleCommentRequest;
import com.thuongmaidientu.dto.response.ArticleResponse;
import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.service.ArticleService;
import com.thuongmaidientu.service.CommentArticleService;

class PublicArticleAPITest {

	private final ArticleService articleService = mock(ArticleService.class);
	private final CommentArticleService commentArticleService = mock(CommentArticleService.class);
	private final KhachHangRepository khachHangRepository = mock(KhachHangRepository.class);
	private final PublicArticleAPI api = new PublicArticleAPI(
			articleService, commentArticleService, khachHangRepository);

	@Test
	void addCommentUsesCustomerProfileId() {
		ArticleResponse article = new ArticleResponse();
		article.setId(7);
		when(articleService.getArticleBySlug("demo")).thenReturn(article);

		KhachHangEntity customer = new KhachHangEntity();
		customer.setMaKhachHang(42);
		customer.setHoTen("Nguyen Van A");
		when(khachHangRepository.findByEmail("user@example.com")).thenReturn(Optional.of(customer));
		when(commentArticleService.save(any(CommentArticleDTO.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		Authentication authentication = mock(Authentication.class);
		when(authentication.getName()).thenReturn("user@example.com");

		ArticleCommentRequest request = new ArticleCommentRequest();
		request.setContent("Good article");
		request.setRating(4);
		var response = api.addArticleComment("demo", request, authentication);

		assertEquals(HttpStatus.OK, response.getStatusCode());
		verify(commentArticleService).save(org.mockito.ArgumentMatchers.argThat(comment ->
				comment.getIdClient().equals(42)
						&& comment.getIdArticle().equals(7)
						&& comment.getRating().equals(4.0)
						&& comment.getNameClient().equals("Nguyen Van A")));
	}

	@Test
	void addCommentRejectsAccountWithoutCustomerProfile() {
		ArticleResponse article = new ArticleResponse();
		article.setId(7);
		when(articleService.getArticleBySlug("demo")).thenReturn(article);
		when(khachHangRepository.findByEmail("user@example.com")).thenReturn(Optional.empty());

		Authentication authentication = mock(Authentication.class);
		when(authentication.getName()).thenReturn("user@example.com");

		ArticleCommentRequest request = new ArticleCommentRequest();
		request.setContent("Good article");
		request.setRating(5);
		var response = api.addArticleComment("demo", request, authentication);

		assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
		verify(commentArticleService, never()).save(any(CommentArticleDTO.class));
	}
}
