package com.thuongmaidientu.repository;

import com.thuongmaidientu.entity.CartEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CartRepository extends JpaRepository<CartEntity, Long> {

	List<CartEntity> findByStatus(String status);

	@Query(value = "SELECT id FROM cart WHERE idkh=:idClient AND status ='active'", nativeQuery = true)
	Integer findIdCartActiveByClient(@Param("idClient") Integer idKH);

	@Query("""
			SELECT c FROM CartEntity c
			WHERE c.khachHang.email = :email
			  AND c.status = 'active'
			ORDER BY c.updatedAt DESC
			""")
	Optional<CartEntity> findActiveCartByEmail(@Param("email") String email);

	@Query("""
			SELECT c FROM CartEntity c
			WHERE c.id = :cartId
			  AND c.khachHang.email = :email
			""")
	Optional<CartEntity> findByIdAndEmail(@Param("cartId") Integer cartId, @Param("email") String email);

	@Query(value = """
			SELECT COALESCE(SUM(ci.soluong), 0)
			FROM cartitems ci
			JOIN cart c ON ci.cart_id = c.id
			WHERE c.idkh = :idkh AND c.status = 'active'
			""", nativeQuery = true)
	Integer countTotalItemsByCustomerId(@Param("idkh") Integer idkh);
}