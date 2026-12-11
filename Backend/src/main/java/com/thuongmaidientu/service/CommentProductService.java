package com.thuongmaidientu.service;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

import com.thuongmaidientu.dto.CommentProductDTO;
import com.thuongmaidientu.dto.request.CommentProductRequest;
import com.thuongmaidientu.dto.request.ProductFilterRequest;
import com.thuongmaidientu.dto.request.ReviewFilter;
import com.thuongmaidientu.dto.response.CommentProductResponse;
import com.thuongmaidientu.dto.response.ProductResponse;

public interface CommentProductService {
	List<CommentProductDTO> findAll(Pageable pageable);

	List<CommentProductDTO> selectAll();

	CommentProductDTO findById(int id);

	CommentProductDTO save(CommentProductDTO ncc);

	int getTotalItem();

	List<CommentProductDTO> findAllByRateAndStatus(Integer rate, Integer st, Pageable pageable);

	Integer countOffindAllByRateAndStatus(Integer rate, Integer st);

	int getTotalItemByRateAndStatus(Integer rate, Integer st);

	void updateFeeback(CommentProductDTO dto);

	void updateReview(CommentProductDTO dto);

	List<CommentProductDTO> findByProductId(Integer id);

	void deleteComment(Integer maPB);

	CommentProductDTO getExistCommentByMaspAndOrderId(Integer masp, Integer orderId, Integer clientId);

	//
	Page<CommentProductResponse> findCommentsByProductFilter(String slug, Integer rating, String aspect,
			Pageable pageable);

	CommentProductResponse saveComment(CommentProductRequest request, MultipartFile file, String email);

	CommentProductResponse fetchExistComment(Integer orderId, Integer productVariantId, String email);

	Page<CommentProductResponse> getReviews(ReviewFilter filter);

	CommentProductResponse getDetail(int id);

	CommentProductResponse reply(int id, String content, String staffEmail);

	CommentProductResponse updateReply(int id, String content, String staffEmail);

	void delete(int id);
}
