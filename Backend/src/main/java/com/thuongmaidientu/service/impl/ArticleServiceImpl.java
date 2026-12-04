package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.ArticleMapper;

import java.lang.reflect.Array;
import java.util.Arrays;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import com.thuongmaidientu.dto.ArticleDTO;
import com.thuongmaidientu.dto.response.ArticleResponse;
import com.thuongmaidientu.entity.ArticleEntity;
import com.thuongmaidientu.repository.ArticleRepository;
import com.thuongmaidientu.service.ArticleService;

import com.thuongmaidientu.dto.response.BlogCategoryResponse;
import com.thuongmaidientu.exception.ResourceNotFoundException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.regex.Pattern;

@Service
public class ArticleServiceImpl implements ArticleService {
	@Autowired
	private ArticleMapper articleMapper;

	@Autowired
	private ArticleRepository articleRepository;

	@Autowired
	private CommentArticleServiceImpl commentArticleService;

	@Override
	public List<ArticleDTO> findAll(Pageable pageable) {
		List<ArticleEntity> entities = articleRepository.findByTrash("active", pageable).getContent();
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	@Transactional(readOnly = true)
	public List<ArticleDTO> selectAll() {
		List<ArticleEntity> entities = articleRepository.findByTrash("active");
		return entities.stream().map(this::convertToDTOWithComments).collect(Collectors.toList());
	}

	@Override
	public List<ArticleDTO> selectAllForAdmin() {
		List<ArticleEntity> entities = articleRepository.findByTrash("active");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	private ArticleDTO convertToDTO(ArticleEntity entity) {
		ArticleDTO dto = articleMapper.toDTO(entity);
		if (dto == null) {
			return null;
		}
		dto.setNum_trash(getTotalItemTrash());
		dto.setListComment(Collections.emptyList());
		return dto;
	}

	private ArticleDTO convertToDTOWithComments(ArticleEntity entity) {
		ArticleDTO dto = convertToDTO(entity);
		if (dto != null && entity.getListComment() != null) {
			dto.setListComment(
					entity.getListComment().stream().map(commentArticleService::convertToDTO)
							.collect(Collectors.toList()));
		}
		return dto;
	}

	public ArticleEntity convertToEntity(ArticleDTO dto) {
		ArticleEntity entity = articleMapper.toEntity(dto);
		if (entity == null) {
			return null;
		}
		if (entity.getCreateAt() == null) {
			entity.setCreateAt(new Date());
		}
		ArticleEntity existing = entity.getId() == null
				? null
				: articleRepository.findById(entity.getId().longValue()).orElse(null);
		if (existing != null && entity.getTitle() != null
				&& entity.getTitle().equalsIgnoreCase(existing.getTitle())
				&& existing.getSlug() != null && !existing.getSlug().isBlank()) {
			entity.setSlug(existing.getSlug());
		} else {
			entity.setSlug(createUniqueSlug(entity.getTitle(), entity.getId()));
		}
		return entity;
	}

	private String createUniqueSlug(String title, Integer articleId) {
		String baseSlug = toSlug(title);
		if (baseSlug.isBlank()) {
			baseSlug = "bai-viet";
		}
		if (baseSlug.length() > 240) {
			baseSlug = baseSlug.substring(0, 240);
		}
		String slug = baseSlug;
		int suffix = 2;
		while (articleId == null
				? articleRepository.existsBySlug(slug)
				: articleRepository.existsBySlugAndIdNot(slug, articleId)) {
			String suffixText = "-" + suffix++;
			slug = baseSlug.substring(0, Math.min(baseSlug.length(), 255 - suffixText.length()))
					+ suffixText;
		}
		return slug;
	}

	@Override
	public void updateStatus(int id, int status) {
		articleRepository.updateStatusById(id, status);
	}

	@Override
	public void updateTrash(int id, String trash) {
		articleRepository.updateTrashById(id, trash);
	}

	@Override
	public void delete(int id) {
		articleRepository.deleteById(Long.valueOf(id));
	}

	@Override
	@Transactional(readOnly = true)
	public ArticleDTO findById(int masp) {

		Optional<ArticleEntity> entity = articleRepository.findById((long) masp);
		return entity.map(this::convertToDTOWithComments).orElse(null);
	}

	@Override
	public int getTotalItem() {
		int numTotal = (int) articleRepository.count();
		int numTrash = (int) articleRepository.countByTrash("disable");

		return (int) (numTotal - numTrash);
	}

	@Override
	public int getTotalItemTrash() {
		return (int) articleRepository.countByTrash("disable");
	}

	@Override
	public ArticleDTO save(ArticleDTO ncc) {
		ArticleEntity entity = convertToEntity(ncc);
		ArticleEntity savedEntity = articleRepository.save(entity);
		return convertToDTO(savedEntity);
	}

	@Override
	public int getIdByValue(String value) {
		return articleRepository.selectIdByValue(value);
	}

	@Override
	public boolean checkNewValue(String value) {
		return articleRepository.existsByTitleAllIgnoreCase(value);
	}

	@Override
	public List<ArticleDTO> findTrash() {
		List<ArticleEntity> entities = articleRepository.findByTrash("disable");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public Integer getNextId(Integer id) {
		Integer idNextInteger = articleRepository.getNextIdArticle(id);
		return (idNextInteger != null) ? idNextInteger : articleRepository.getMinID();
	}

	@Override
	public Integer getPreviousId(Integer id) {
		Integer idPreInteger = articleRepository.getPreviousIdArticle(id);

		return (idPreInteger != null) ? idPreInteger : articleRepository.getMaxID();
	}

	@Override
	public Page<ArticleResponse> fetchAritcles(Pageable pageable) {
		Page<ArticleEntity> entities = articleRepository.findAll(pageable);

		return entities.map(articleMapper::toResponse);
	}

	@Override
	public Page<ArticleResponse> getPublicArticles(Pageable pageable) {
		Page<ArticleEntity> entities = articleRepository.findByStatusAndTrash(1, "active", pageable);
		return entities.map(articleMapper::toResponse);
	}

	@Override
	public ArticleResponse getFeaturedArticle() {
		Pageable topOne = PageRequest.of(0, 1, Sort.by(Sort.Direction.DESC, "createAt", "id"));
		Page<ArticleEntity> page = articleRepository.findByStatusAndTrash(1, "active", topOne);
		if (page.hasContent()) {
			return articleMapper.toResponse(page.getContent().get(0));
		}
		throw new ResourceNotFoundException("No featured article found");
	}

	@Override
	public ArticleResponse getArticleBySlug(String slug) {
		ArticleEntity entity = articleRepository.findBySlugAndStatusAndTrash(slug, 1, "active")
				.orElseThrow(() -> new ResourceNotFoundException("Article not found with slug: " + slug));
		return articleMapper.toResponse(entity);
	}

	public static String toSlug(String input) {
		if (input == null) return "";
		String normalized = Normalizer.normalize(input, Normalizer.Form.NFD);
		Pattern pattern = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
		String result = pattern.matcher(normalized).replaceAll("")
				.replace('đ', 'd').replace('Đ', 'D')
				.toLowerCase()
				.replaceAll("[^a-z0-9]+", "-")
				.replaceAll("^-|-$", "");
		return result;
	}

	@Override
	public List<BlogCategoryResponse> getCategories() {
		List<Object[]> counts = articleRepository.countArticlesByCategory(1, "active");
		return counts.stream().map(row -> {
			String name = (String) row[0];
			Long count = (Long) row[1];
			String slug = toSlug(name);
			return BlogCategoryResponse.builder()
					.name(name)
					.slug(slug)
					.count(count)
					.build();
		}).collect(Collectors.toList());
	}

	@Override
	public Page<ArticleResponse> getArticlesByCategory(String category, Pageable pageable) {
		// 1. Try exact/case-insensitive match first (e.g. category="Đánh giá chi tiết")
		Page<ArticleEntity> entities = articleRepository.findByCategoryIgnoreCaseAndStatusAndTrash(category, 1, "active", pageable);
		if (entities.hasContent()) {
			return entities.map(articleMapper::toResponse);
		}

		// 2. If no direct match (e.g. user passed slug like "danh-gia-chi-tiet"), find category by matching slug
		List<String> distinctCategories = articleRepository.findDistinctCategories(1, "active");
		String targetCategory = null;
		for (String cat : distinctCategories) {
			if (toSlug(cat).equalsIgnoreCase(category) || cat.equalsIgnoreCase(category)) {
				targetCategory = cat;
				break;
			}
		}

		if (targetCategory != null) {
			entities = articleRepository.findByCategoryIgnoreCaseAndStatusAndTrash(targetCategory, 1, "active", pageable);
		}

		return entities.map(articleMapper::toResponse);
	}

	@Override
	public Page<ArticleResponse> searchArticles(String keyword, Pageable pageable) {
		Page<ArticleEntity> entities = articleRepository.searchArticles(keyword != null ? keyword.trim() : "", 1, "active", pageable);
		return entities.map(articleMapper::toResponse);
	}
}
