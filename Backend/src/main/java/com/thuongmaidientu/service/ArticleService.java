package com.thuongmaidientu.service;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.thuongmaidientu.dto.ArticleDTO;
import com.thuongmaidientu.dto.RamDTO;
import com.thuongmaidientu.dto.response.ArticleResponse;
import com.thuongmaidientu.dto.response.BlogCategoryResponse;

public interface ArticleService {
	List<ArticleDTO> findAll(Pageable pageable);

	List<ArticleDTO> selectAll();

	List<ArticleDTO> selectAllForAdmin();
	
	ArticleDTO findById(int id);
	
	List<ArticleDTO> findTrash();
	
	ArticleDTO save(ArticleDTO r);
	
	int getTotalItem();
	
	int getTotalItemTrash();
	
	int getIdByValue(String value);
	
	void updateStatus(int id,int status);
	
	void updateTrash(int id,String status);
	
	void delete(int id);
	
	boolean checkNewValue(String value);
	
	Integer getNextId(Integer id);
	
	Integer getPreviousId(Integer id);

	Page<ArticleResponse> fetchAritcles(Pageable pageable);

	Page<ArticleResponse> getPublicArticles(Pageable pageable);

	ArticleResponse getFeaturedArticle();

	ArticleResponse getArticleBySlug(String slug);

	List<BlogCategoryResponse> getCategories();

	Page<ArticleResponse> getArticlesByCategory(String category, Pageable pageable);

	Page<ArticleResponse> searchArticles(String keyword, Pageable pageable);
}
