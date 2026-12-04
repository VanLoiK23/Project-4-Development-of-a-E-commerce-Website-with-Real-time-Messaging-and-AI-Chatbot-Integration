package com.thuongmaidientu.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.thuongmaidientu.entity.ArticleEntity;

import jakarta.transaction.Transactional;

public interface ArticleRepository extends JpaRepository<ArticleEntity, Long> {

	Page<ArticleEntity> findByTrash(String trash, Pageable pageable);

	List<ArticleEntity> findByTrash(String trash);

	long countByTrash(String trash);

	Page<ArticleEntity> findByStatusAndTrash(Integer status, String trash, Pageable pageable);

	Optional<ArticleEntity> findBySlugAndStatusAndTrash(String slug, Integer status, String trash);

	boolean existsBySlug(String slug);

	boolean existsBySlugAndIdNot(String slug, Integer id);

	Page<ArticleEntity> findByCategoryIgnoreCaseAndStatusAndTrash(String category, Integer status, String trash, Pageable pageable);

	@Query("SELECT a FROM ArticleEntity a WHERE a.status = :status AND a.trash = :trash AND (LOWER(a.category) = LOWER(:category) OR LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(a.category, 'à','a'), 'á','a'), 'ả','a'), 'ã','a'), 'ạ','a'), 'ă','a'), 'ằ','a'), 'ắ','a'), 'ẳ','a'), 'ẵ','a'), 'ặ','a'), 'â','a'), 'ầ','a'), 'ấ','a'), 'ẩ','a'), 'ẫ','a'), 'ậ','a')) LIKE LOWER(CONCAT('%', :category, '%')))")
	Page<ArticleEntity> filterByCategoryFlexible(@Param("category") String category, @Param("status") Integer status, @Param("trash") String trash, Pageable pageable);

	@Query("SELECT a FROM ArticleEntity a WHERE a.status = :status AND a.trash = :trash AND (LOWER(a.title) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(a.sortDesc) LIKE LOWER(CONCAT('%', :keyword, '%')))")
	Page<ArticleEntity> searchArticles(@Param("keyword") String keyword, @Param("status") Integer status, @Param("trash") String trash, Pageable pageable);

	@Query("SELECT DISTINCT a.category FROM ArticleEntity a WHERE a.status = :status AND a.trash = :trash AND a.category IS NOT NULL AND TRIM(a.category) != ''")
	List<String> findDistinctCategories(@Param("status") Integer status, @Param("trash") String trash);

	@Query("SELECT a.category, COUNT(a) FROM ArticleEntity a WHERE a.status = :status AND a.trash = :trash AND a.category IS NOT NULL AND TRIM(a.category) != '' GROUP BY a.category")
	List<Object[]> countArticlesByCategory(@Param("status") Integer status, @Param("trash") String trash);

	@Query("SELECT p.id FROM ArticleEntity p WHERE p.title = :title")
	Integer selectIdByValue(@Param("title") String title);

	@Modifying
	@Transactional
	@Query("UPDATE ArticleEntity p SET p.status = :status WHERE p.id = :id")
	int updateStatusById(@Param("id") int id, @Param("status") int status);

	@Modifying
	@Transactional
	@Query("UPDATE ArticleEntity p SET p.trash = :trash WHERE p.id = :id")
	int updateTrashById(@Param("id") int id, @Param("trash") String status);

	Integer findIdByTitle(String title);

	List<ArticleEntity> findByTitleContaining(String keyword);

	boolean existsByTitleAllIgnoreCase(String title);

	@Query(value = "SELECT MIN(id) FROM articles WHERE id > :id AND status=1 AND trash='active'", nativeQuery = true)
	Integer getNextIdArticle(@Param("id") Integer id);

	@Query(value = "SELECT MAX(id) FROM articles WHERE id < :id AND status=1 AND trash='active'", nativeQuery = true)
	Integer getPreviousIdArticle(@Param("id") Integer id);

	@Query(value = "SELECT MIN(id) FROM articles  WHERE status=1 AND trash='active'", nativeQuery = true)
	Integer getMinID();

	@Query(value = "SELECT MAX(id) FROM articles  WHERE status=1 AND trash='active'", nativeQuery = true)
	Integer getMaxID();
}
