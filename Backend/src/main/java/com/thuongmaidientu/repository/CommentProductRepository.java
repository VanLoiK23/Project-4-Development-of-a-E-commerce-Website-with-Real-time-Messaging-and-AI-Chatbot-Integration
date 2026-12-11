package com.thuongmaidientu.repository;

import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.thuongmaidientu.entity.CommentProductEntity;
import com.thuongmaidientu.entity.ProductEntity;

import jakarta.transaction.Transactional;

public interface CommentProductRepository extends JpaRepository<CommentProductEntity, Integer> {

	@Query("""
			    SELECT p FROM CommentProductEntity p
			    WHERE (:rate IS NULL OR (p.rate >= :rate AND p.rate < (:rate + 1)))
			    AND (:st IS NULL OR p.feedback = :st)
			""")
	List<CommentProductEntity> findAllByOptionalFilters(@Param("rate") Integer rate, @Param("st") Integer st,
			Pageable pageable);

	@Query("""
			    SELECT COUNT(p) FROM CommentProductEntity p
			    WHERE (:rate IS NULL OR (p.rate >= :rate AND p.rate < (:rate + 1)))
			    AND (:st IS NULL OR p.feedback = :st)
			""")
	Long coundOfFindAllByOptionalFilters(@Param("rate") Integer rate, @Param("st") Integer st);

	@Query("""
			    SELECT COUNT(p) FROM CommentProductEntity p
			    WHERE (:rate IS NULL OR (p.rate >= :rate AND p.rate < (:rate + 1)))
			    AND (:st IS NULL OR p.feedback = :st)
			""")
	int countByOptionalFilters(@Param("rate") Integer rate, @Param("st") Integer st);

	@Modifying
	@Transactional
	@Query(value = "UPDATE comment_and_rate p SET p.feeback = :feeback,p.feeback_content = :feeback_content,p.nhanvien = :nhanvien,p.ngayphanhoi = :ngayphanhoi WHERE p.id = :id", nativeQuery = true)
	int updateFeeback(@Param("id") int id, @Param("feeback") Integer feeback,
			@Param("feeback_content") String feeback_content, @Param("nhanvien") String nhanvien,
			@Param("ngayphanhoi") Date ngayphanhoi);

	@Modifying
	@Transactional
	@Query(value = "UPDATE comment_and_rate p SET p.content = :content,p.rate = :rate,p.img = :img  WHERE p.id = :id", nativeQuery = true)
	int updateReview(@Param("id") int id, @Param("content") String content, @Param("rate") Double rate,
			@Param("img") String img);

	List<CommentProductEntity> findByProduct(ProductEntity product);

	Page<CommentProductEntity> findByProduct_Id(Long productId, Pageable pageable);

	@Query(value = """
			SELECT c.*
			FROM comment_and_rate c
			JOIN sanpham p ON p.masp = c.id_sp
			WHERE p.alias = :alias
			  AND c.is_valid = TRUE
			  AND (:rating IS NULL OR ROUND(c.rate) = :rating)
			  AND (
			      :aspect IS NULL
			      OR EXISTS (
			          SELECT 1
			          FROM jsonb_array_elements(
			              COALESCE(c.absa_aspects, '[]'::jsonb)
			          ) AS a
			          WHERE a ->> 'a' = :aspect
			      )
			  )
			ORDER BY c.ngay_danhgia DESC
			""", countQuery = """
			SELECT COUNT(*)
			FROM comment_and_rate c
			JOIN sanpham p ON p.masp = c.id_sp
			WHERE p.alias = :alias
			  AND c.is_valid = TRUE
			           AND (:rating IS NULL OR ROUND(c.rate) = :rating)
			  AND (
			      :aspect IS NULL
			      OR EXISTS (
			          SELECT 1
			          FROM jsonb_array_elements(
			              COALESCE(c.absa_aspects, '[]'::jsonb)
			          ) AS a
			          WHERE a ->> 'a' = :aspect
			      )
			  )
			""", nativeQuery = true)
	Page<CommentProductEntity> findByProductAliasAndFilters(
			@Param("alias") String alias,
			@Param("rating") Double rating,
			@Param("aspect") String aspect,
			Pageable pageable);

	@Modifying
	@Transactional
	void deleteByProduct(ProductEntity product);

	@Query(value = """
			   SELECT cm.*
			              FROM comment_and_rate as cm
			              WHERE cm.id_sp = ?1 AND cm.order_id = ?2 AND cm.id_user = ?3
			""", nativeQuery = true)
	List<CommentProductEntity> findByProductIdAndOrderId(Integer masp, Integer orderId, Integer clientId);

	Optional<CommentProductEntity> findByUser_MaKhachHangAndOrder_IdAndProduct_Id(
			Integer khachHangId,
			Integer phieuXuatId,
			Integer productId);

	@Query(value = """
			SELECT c.*
			FROM comment_and_rate c
			JOIN sanpham p ON p.masp = c.id_sp
			LEFT JOIN khachhang u ON u.makh = c.id_user
			WHERE (CAST(:productId AS integer) IS NULL OR c.id_sp = CAST(:productId AS integer))
			  AND (CAST(:rating AS integer) IS NULL OR ROUND(c.rate) = CAST(:rating AS integer))
			  AND (CAST(:feeback AS integer) IS NULL OR c.feeback = CAST(:feeback AS integer))
			  AND (
			      CAST(:aspect AS text) IS NULL
			      OR EXISTS (
			          SELECT 1
			          FROM jsonb_array_elements(COALESCE(c.absa_aspects, '[]'::jsonb)) AS a
			          WHERE a ->> 'a' = CAST(:aspect AS text)
			            AND (CAST(:sentiment AS integer) IS NULL
			                 OR CAST((a ->> 's') AS integer) = CAST(:sentiment AS integer))
			      )
			  )
			  AND (
			      CAST(:keyword AS text) IS NULL
			      OR c.content ILIKE CAST(:keyword AS text)
			      OR p.tensp ILIKE CAST(:keyword AS text)
			      OR u.hoten ILIKE CAST(:keyword AS text)
			      OR u.email ILIKE CAST(:keyword AS text)
			      OR u.sdt ILIKE CAST(:keyword AS text)
			      OR c.user_hash ILIKE CAST(:keyword AS text)
			  )
			ORDER BY
			  CASE WHEN CAST(:sortBy AS text) = 'rate' AND CAST(:dir AS text) = 'ASC' THEN c.rate END ASC,
			  CASE WHEN CAST(:sortBy AS text) = 'rate' AND CAST(:dir AS text) = 'DESC' THEN c.rate END DESC,
			  CASE WHEN CAST(:sortBy AS text) = 'helpfulCount' AND CAST(:dir AS text) = 'ASC' THEN c.helpful_count END ASC,
			  CASE WHEN CAST(:sortBy AS text) = 'helpfulCount' AND CAST(:dir AS text) = 'DESC' THEN c.helpful_count END DESC,
			  CASE WHEN CAST(:sortBy AS text) = 'ngayDanhGia' AND CAST(:dir AS text) = 'ASC' THEN c.ngay_danhgia END ASC,
			  CASE WHEN CAST(:sortBy AS text) = 'ngayDanhGia' AND CAST(:dir AS text) = 'DESC' THEN c.ngay_danhgia END DESC,
			  CASE WHEN CAST(:sortBy AS text) = 'id' AND CAST(:dir AS text) = 'ASC' THEN c.id END ASC,
			  c.id DESC
			""", countQuery = """
			SELECT COUNT(*)
			FROM comment_and_rate c
			JOIN sanpham p ON p.masp = c.id_sp
			LEFT JOIN khachhang u ON u.makh = c.id_user
			WHERE (CAST(:productId AS integer) IS NULL OR c.id_sp = CAST(:productId AS integer))
			  AND (CAST(:rating AS integer) IS NULL OR ROUND(c.rate) = CAST(:rating AS integer))
			  AND (CAST(:feeback AS integer) IS NULL OR c.feeback = CAST(:feeback AS integer))
			  AND (
			      CAST(:aspect AS text) IS NULL
			      OR EXISTS (
			          SELECT 1
			          FROM jsonb_array_elements(COALESCE(c.absa_aspects, '[]'::jsonb)) AS a
			          WHERE a ->> 'a' = CAST(:aspect AS text)
			            AND (CAST(:sentiment AS integer) IS NULL
			                 OR CAST((a ->> 's') AS integer) = CAST(:sentiment AS integer))
			      )
			  )
			  AND (
			      CAST(:keyword AS text) IS NULL
			      OR c.content ILIKE CAST(:keyword AS text)
			      OR p.tensp ILIKE CAST(:keyword AS text)
			      OR u.hoten ILIKE CAST(:keyword AS text)
			      OR u.email ILIKE CAST(:keyword AS text)
			      OR u.sdt ILIKE CAST(:keyword AS text)
			      OR c.user_hash ILIKE CAST(:keyword AS text)
			  )
			""", nativeQuery = true)
	Page<CommentProductEntity> searchForAdmin(
			@Param("productId") Integer productId,
			@Param("rating") Integer rating,
			@Param("feeback") Integer feeback,
			@Param("aspect") String aspect,
			@Param("sentiment") Integer sentiment,
			@Param("keyword") String keyword,
			@Param("sortBy") String sortBy,
			@Param("dir") String dir,
			Pageable pageable);

	@Query("""
			SELECT c FROM CommentProductEntity c
			JOIN FETCH c.product
			LEFT JOIN FETCH c.user
			WHERE c.id IN :ids
			""")
	List<CommentProductEntity> findAllWithRefs(@Param("ids") Collection<Integer> ids);
}
