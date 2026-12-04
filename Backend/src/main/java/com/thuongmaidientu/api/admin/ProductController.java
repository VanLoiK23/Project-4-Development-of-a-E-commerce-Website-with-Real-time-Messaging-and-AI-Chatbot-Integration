package com.thuongmaidientu.api.admin;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.thuongmaidientu.dto.request.ProductFilter;
import com.thuongmaidientu.dto.request.ProductImportRequest;
import com.thuongmaidientu.dto.request.ProductRequest;
import com.thuongmaidientu.dto.response.ProductImportResponse;
import com.thuongmaidientu.dto.response.ProductResponse;
import com.thuongmaidientu.service.ProductService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController(value = "productManagementApiOfAdmin")
@RequestMapping("/api/admin/products")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class ProductController {

	private final ProductService productService;

	@GetMapping
	public ResponseEntity<PagedModel<ProductResponse>> getProducts(@ModelAttribute ProductFilter filter) {
		Page<ProductResponse> page = productService.getProducts(filter);
		return ResponseEntity.ok(new PagedModel<>(page));
	}

	@GetMapping("/{id}")
	public ResponseEntity<ProductResponse> getDetail(@PathVariable Integer id) {
		return ResponseEntity.ok(productService.getProductDetail(id));
	}

	@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<ProductResponse> create(
			@Valid @RequestPart("product") ProductRequest product,
			@RequestPart(value = "img", required = false) List<MultipartFile> img,
			Authentication authentication) {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(productService.createProduct(product, img, authentication.getName()));
	}

	@PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<ProductResponse> update(
			@PathVariable Integer id,
			@Valid @RequestPart("product") ProductRequest product,
			@RequestPart(value = "img", required = false) List<MultipartFile> img,
			Authentication authentication) {
		return ResponseEntity.ok(productService.updateProduct(id, product, img, authentication.getName()));
	}

	@PatchMapping("/{id}/status")
	public ResponseEntity<Map<String, Object>> updateStatus(
			@PathVariable Integer id,
			@RequestParam Integer status,
			Authentication authentication) {
		productService.updateStatus(id, status, authentication.getName());
		return ResponseEntity.ok(Map.of("id", id, "status", status, "message",
				status == 1 ? "Đã chuyển sản phẩm sang trạng thái đang bán" : "Đã chuyển sản phẩm sang ngừng bán"));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Map<String, Object>> softDelete(@PathVariable Integer id, Authentication authentication) {
		productService.softDelete(id, authentication.getName());
		return ResponseEntity.ok(Map.of("id", id, "message", "Đã chuyển sản phẩm vào thùng rác"));
	}

	@PatchMapping("/{id}/restore")
	public ResponseEntity<Map<String, Object>> restore(@PathVariable Integer id, Authentication authentication) {
		productService.restore(id, authentication.getName());
		return ResponseEntity.ok(Map.of("id", id, "message", "Đã khôi phục sản phẩm"));
	}

	@PostMapping("/import")
	public ResponseEntity<ProductImportResponse> importProduct(
			@Valid @RequestBody ProductImportRequest request,
			Authentication authentication) {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(productService.importProduct(request, authentication.getName()));
	}
}
