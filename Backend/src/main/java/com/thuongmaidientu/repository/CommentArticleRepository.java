package com.thuongmaidientu.repository;

import java.util.Date;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.thuongmaidientu.entity.ArticleEntity;
import com.thuongmaidientu.entity.CommentArticleEntity;

import jakarta.transaction.Transactional;

public interface CommentArticleRepository extends JpaRepository<CommentArticleEntity, Integer> {

	@Query("""
			    SELECT p FROM CommentArticleEntity p
			    WHERE (:rate IS NULL OR (p.rating >= :rate AND p.rating < (:rate + 1)))
			    AND (:st IS NULL OR p.feedback = :st)
			""")
	List<CommentArticleEntity> findAllByOptionalFilters(@Param("rate") Integer rate, @Param("st") Integer st,
			Pageable pageable);

	@Query("""
			    SELECT COUNT(p) FROM CommentArticleEntity p
			    WHERE (:rate IS NULL OR (p.rating >= :rate AND p.rating < (:rate + 1)))
			    AND (:st IS NULL OR p.feedback = :st)
			""")
	Long coundOfFindAllByOptionalFilters(@Param("rate") Integer rate, @Param("st") Integer st);

	@Query("""
			    SELECT COUNT(p) FROM CommentArticleEntity p
			    WHERE (:rate IS NULL OR (p.rating >= :rate AND p.rating < (:rate + 1)))
			    AND (:st IS NULL OR p.feedback = :st)
			""")
	int countByOptionalFilters(@Param("rate") Integer rate, @Param("st") Integer st);

	@Modifying
	@Transactional
	@Query(value = "UPDATE commentcomm_for_articles SET feedback = :feedback, content_feedback = :feedbackContent, nhanvien = :employee, ngayphanhoi = :replyDate WHERE id = :id", nativeQuery = true)
	int updateFeeback(@Param("id") int id, @Param("feedback") Integer feedback,
			@Param("feedbackContent") String feedbackContent, @Param("employee") String employee,
			@Param("replyDate") Date replyDate);

	@Modifying
	@Transactional
	@Query(value = "UPDATE commentcomm_for_articles SET content = :content, rating = :rating WHERE id = :id", nativeQuery = true)
	int updateReview(@Param("id") int id, @Param("content") String content, @Param("rating") Double rating);

	List<CommentArticleEntity> findByArticle(ArticleEntity article);

	@Modifying
	@Transactional
	void deleteByArticle(ArticleEntity article);

}
