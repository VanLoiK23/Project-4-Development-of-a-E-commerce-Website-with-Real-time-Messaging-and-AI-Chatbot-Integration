package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.CategoryMapper;
import com.thuongmaidientu.mapper.CommentProductMapper;
import com.thuongmaidientu.mapper.KhuVucKhoMapper;
import com.thuongmaidientu.mapper.ProductVariantMapper;
import com.thuongmaidientu.mapper.ProductMapper;
import com.thuongmaidientu.mapper.XuatXuMapper;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.LongStream;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

import com.thuongmaidientu.dto.CategoryDTO;
import com.thuongmaidientu.dto.KhuVucKhoDTO;
import com.thuongmaidientu.dto.PhienBanSanPhamDTO;
import com.thuongmaidientu.dto.ProductDTO;
import com.thuongmaidientu.dto.ThongKeSellingProductDTO;
import com.thuongmaidientu.dto.XuatXuDTO;
import com.thuongmaidientu.dto.request.ProductFilter;
import com.thuongmaidientu.dto.request.ProductFilterRequest;
import com.thuongmaidientu.dto.request.ProductImportRequest;
import com.thuongmaidientu.dto.request.ProductRequest;
import com.thuongmaidientu.dto.request.ProductVariantRequest;
import com.thuongmaidientu.dto.response.ProductImportResponse;
import com.thuongmaidientu.dto.response.ProductRatingSumary;
import com.thuongmaidientu.dto.response.ProductResponse;
import com.thuongmaidientu.entity.ProductVariantEntity;
import com.thuongmaidientu.entity.RamEntity;
import com.thuongmaidientu.entity.RomEntity;
import com.thuongmaidientu.entity.XuatXuEntity;
import com.thuongmaidientu.exception.DuplicateResourceException;
import com.thuongmaidientu.exception.InvalidOperationException;
import com.thuongmaidientu.exception.ResourceNotFoundException;
import com.thuongmaidientu.entity.CTPhieuNhap;
import com.thuongmaidientu.entity.CTPhieuNhapKey;
import com.thuongmaidientu.entity.CategoryEntity;
import com.thuongmaidientu.entity.ColorEntity;
import com.thuongmaidientu.entity.KhuVucKhoEntity;
import com.thuongmaidientu.entity.NhaCungCapEntity;
import com.thuongmaidientu.entity.NhanVienEntity;
import com.thuongmaidientu.entity.PhieuNhapEntity;
import com.thuongmaidientu.entity.ProductAspectScoreEntity;
import com.thuongmaidientu.entity.ProductEntity;
import com.thuongmaidientu.entity.ProductItemFeatureEntity;
import com.thuongmaidientu.repository.CategoryRepository;
import com.thuongmaidientu.repository.KhuVucKhoRepository;
import com.thuongmaidientu.repository.NhanvienRepository;
import com.thuongmaidientu.repository.ProductItemFeatureRepository;
import com.thuongmaidientu.repository.ProductAspectScoreRepository;
import com.thuongmaidientu.repository.ProductRepository;
import com.thuongmaidientu.repository.XuatxuRepository;
import com.thuongmaidientu.service.CartService;
import com.thuongmaidientu.service.CategoryService;
import com.thuongmaidientu.service.CloudinaryService;
import com.thuongmaidientu.service.CTPhieuNhapService;
import com.thuongmaidientu.service.CTPhieuXuatService;
import com.thuongmaidientu.service.CTSanPhamService;
import com.thuongmaidientu.service.CommentProductService;
import com.thuongmaidientu.service.KhuVucKhoService;
import com.thuongmaidientu.service.ProductVariantService;
import com.thuongmaidientu.service.ProductService;
import com.thuongmaidientu.service.XuatxuService;
import com.thuongmaidientu.service.spec.ProductManagementSpecifications;
import com.thuongmaidientu.service.spec.ProductSpecifications;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

	private static final int MAX_IMAGES = 3;
	private static final int MAX_PAGE_SIZE = 100;
	private static final int IMEI_IN_CHUNK = 1000;
	private static final int IMEI_INSERT_CHUNK = 500;
	private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of("image/jpeg", "image/jpg", "image/png", "image/webp",
			"image/gif");

	private static final String TRASH_ACTIVE = ProductManagementSpecifications.TRASH_ACTIVE;
	private static final String TRASH_DISABLE = ProductManagementSpecifications.TRASH_DISABLE;

	private static final int PRODUCT_PAGE_SIZE = 8;

	private final NhanvienRepository nhanvienRepository;
	private final ProductMapper productMapper;
	private final ProductVariantMapper pBanSanPhamMapper;
	private final CommentProductMapper commentProductMapper;
	private final ProductRepository productRepository;
	private final ProductVariantService phienbansanphamService;
	private final CartService cartService;
	private final CTPhieuNhapService chitietPNService;
	private final CTPhieuXuatService chitietPXService;
	private final CTSanPhamService chitietSPService;
	private final CommentProductService commentAndRateService;
	private final XuatxuRepository xuatxuRepository;
	private final KhuVucKhoRepository khoRepository;
	private final CategoryRepository categoryRepository;
	private final ProductItemFeatureRepository productItemFeatureRepository;
	private final ProductAspectScoreRepository productAspectScoreRepository;
	private final CloudinaryService cloudinaryService;
	private final TransactionTemplate transactionTemplate;

	@PersistenceContext
	private EntityManager em;

	@Override
	public List<ProductDTO> findAll(Pageable pageable) {
		/*
		 * List<ProductEntity> entities =
		 * productRepository.findAll(pageable).getContent(); return
		 * entities.stream().map(this::convertToDTO).collect(Collectors.toList());
		 */

		List<ProductEntity> entities = productRepository.findByTrash("active", pageable).getContent();
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public ProductDTO save(ProductDTO sanphammoi) {
		ProductEntity entity = convertToEntity(sanphammoi);
		ProductEntity savedEntity = productRepository.save(entity);
		return convertToDTO(savedEntity);
	}

	@Override
	public int getTotalItem() {
		int numTotal = (int) productRepository.count();
		int numTrash = (int) productRepository.countByTrash("disable");

		return (int) (numTotal - numTrash);
	}

	@Override
	public int getTotalItemTrash() {
		return (int) productRepository.countByTrash("disable");
	}

	// Convert Entity -> DTO
	public ProductDTO convertToDTO(ProductEntity entity) {
		ProductDTO dto = productMapper.toDTO(entity);
		if (dto == null) {
			return null;
		}

		// Compatibility fields for Web / Admin
		dto.setDungLuongPin(dto.getBatteryMah());
		dto.setManHinh(dto.getScreenInch() != null ? dto.getScreenInch() + " inch" : null);
		dto.setHeDieuHanh(dto.getOs() != null ? dto.getOs() : "Không có hệ điều hành");
		dto.setCameraSau(dto.getRearMainMp() != null ? dto.getRearMainMp() + " MP" : null);

		if (entity.getSoLuongNhap() != null && entity.getSoLuongBan() != null) {
			dto.setSoLuongCon(entity.getSoLuongNhap() - entity.getSoLuongBan());
		}
		dto.setCreatedDate(entity.getCreated());
		if (entity.getListPhienBanSP() != null) {
			dto.setPbspList(entity.getListPhienBanSP().stream().map(pBanSanPhamMapper::toDTO)
					.collect(Collectors.toList()));
		}

		return dto;
	}

	// Convert DTO -> Entity
	public ProductEntity convertToEntity(ProductDTO dto) {
		ProductEntity entity = productMapper.toEntity(dto);
		if (entity == null) {
			return null;
		}

		Date date = new Date();

		if (dto.getXuatXuId() != null) {
			Optional<XuatXuEntity> xuatXu = xuatxuRepository.findById((long) dto.getXuatXuId());
			entity.setXuatXu(xuatXu.get());
		}
		if (dto.getThuongHieuId() != null) {
			Optional<CategoryEntity> thuongHieu = categoryRepository.findById((long) dto.getThuongHieuId());
			entity.setThuongHieu(thuongHieu.get());
		}
		if (dto.getKhuVucKhoId() != null) {
			Optional<KhuVucKhoEntity> kho = khoRepository.findById((long) dto.getKhuVucKhoId());
			entity.setKhuVucKho(kho.get());
		}

		// Fallback từ các trường cũ nếu specs chưa có
		java.util.Map<String, Object> specs = entity.getSpecs() != null ? new java.util.HashMap<>(entity.getSpecs())
				: new java.util.HashMap<>();
		if (!specs.containsKey("battery_mah") && dto.getDungLuongPin() != null) {
			specs.put("battery_mah", dto.getDungLuongPin());
		}
		if (!specs.containsKey("os") && dto.getHeDieuHanh() != null) {
			specs.put("os", dto.getHeDieuHanh());
		}
		entity.setSpecs(specs);

		entity.setModified(date);
		entity.setModifiedBy("Huy");
		entity.setCreated(date);
		entity.setCreatedBy("Huy");

		if (dto.getStatus() == null) {
			entity.setStatus(1);
		} else {
			entity.setStatus(dto.getStatus());
		}

		return entity;
	}

	@Override
	public void updateStatus(int id, int status) {
		productRepository.updateStatusById(id, status);
	}

	@Override
	public void updateTrash(int id, String trash) {
		productRepository.updateTrashById(id, trash);
	}

	@Override
	@Transactional
	public void delete(int id) {

		Optional<ProductEntity> productEntity = productRepository.findById((long) id);

		List<ProductVariantEntity> phienBanSanPhamEntities = productEntity.get().getListPhienBanSP();

		phienBanSanPhamEntities.forEach(pb -> {
			cartService.deleteCart(pb.getMaPhienBanSP().intValue());
			chitietSPService.deleteCTSP(pb.getMaPhienBanSP().intValue());

			chitietPNService.deletePN(pb.getMaPhienBanSP().intValue());
			chitietPXService.deletePX(pb.getMaPhienBanSP().intValue());
			commentAndRateService.deleteComment(id);

			phienbansanphamService.deletePhienBanSP(pb.getMaPhienBanSP().intValue());
		});

		productRepository.deleteById(Long.valueOf(id));
	}

	@Override
	public ProductDTO findById(int masp) {
		Optional<ProductEntity> entity = productRepository.findById((long) masp);
		return entity.map(this::convertToDTO).orElse(null);
	}

	@Override
	public List<ProductDTO> searchLikeName(String name) {
		List<ProductEntity> entities = productRepository.searchByName(name);
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public boolean checkExistTenSanPham(String tensp) {
		return productRepository.existsByTenSanPhamAllIgnoreCase(tensp);
	}

	@Override
	public String selectImages(Integer masp) {
		return productRepository.findHinhAnhById(masp);
	}

	@Override
	public void updateSLProduct(Integer Nhap, Integer Ban, Integer masp) {

		productRepository.updateSLProduct(Nhap, Ban, Long.valueOf(masp));

	}

	@Override
	public List<ProductDTO> findTrash() {
		List<ProductEntity> entities = productRepository.findByTrash("disable");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<ProductDTO> getALlProducts() {
		List<ProductEntity> entities = productRepository.findByTrash("active");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	@Transactional(readOnly = true)
	public List<ProductDTO> findByKho(Integer makv) {
		List<ProductEntity> entities = productRepository.getListSPFromKho(makv);
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<Object[]> findChiTietPhienBanSanPhamByPhieuNhap(Integer mapb, Integer mapn) {
		return productRepository.findChiTietPhienBanSanPhamByPhieuNhap(mapb, mapn);
	}

	@Override
	public List<Object[]> findChiTietPhienBanSanPhamByPhieuXuat(Integer mapb, Integer mapx) {
		return productRepository.findChiTietPhienBanSanPhamByPhieuXuat(mapb, mapx);
	}

	@Override
	public ProductDTO findProductByIDtosForAndroid(Integer mapb) {

		List<Object[]> results = productRepository.findInfoSP(mapb);

		ProductDTO dto = new ProductDTO();

		for (Object[] record : results) {

			dto.setTenSanPham((String) record[0]);
			dto.setKichThuocRam((Integer) record[1]);
			dto.setKichThuocRom((Integer) record[2]);
			dto.setColor((String) record[3]);
			dto.setHinhAnh((String) record[4]);
			dto.setMap((Integer) record[5]);
			;
		}

		return dto;
	}

	@Override
	public void updateReviewProductAll(Integer total, Double totalRate, Long masp) {
		productRepository.updateReviewAllProduct(total, totalRate, masp);
	}

	@Override
	public void updateReviewProduct(Integer total, Double totalRate, Long masp) {
		productRepository.updateReviewProduct(total, totalRate, masp);
	}

	@Override
	public List<ThongKeSellingProductDTO> getTopSellingProduct() {
		List<Object[]> results = productRepository.getStatisticalBuySellingProduct();

		List<ThongKeSellingProductDTO> thongKeSellingProductDTOs = new ArrayList<>();

		for (Object[] record : results) {
			ThongKeSellingProductDTO dto = new ThongKeSellingProductDTO();
			dto.setName((String) record[0]);
			dto.setSoluongban(((Number) record[1]).intValue());

			thongKeSellingProductDTOs.add(dto);
		}

		return thongKeSellingProductDTOs;
	}

	@Override
	public List<ProductDTO> getProductDTOByHighlight(String highlight, Boolean isFull) {
		List<ProductEntity> entities = isFull
				? productRepository.getProductByHighlight(highlight, Pageable.unpaged()).getContent()
				: productRepository.getProductByHighlight(highlight, PageRequest.of(0, 5)).getContent();

		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<ProductDTO> getProductDTO_TopRated(Integer minRate, Boolean isFull) {

		List<ProductEntity> entities = isFull
				? productRepository.getProductTopRate(minRate, Pageable.unpaged()).getContent()
				: productRepository.getProductTopRate(minRate, PageRequest.of(0, 5)).getContent();
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<ProductDTO> getProductDTOUnder2M(Boolean isFull) {
		List<ProductEntity> entities = isFull
				? productRepository.findProductsWithPriceSaleUnder2Million(Pageable.unpaged()).getContent()
				: productRepository.findProductsWithPriceSaleUnder2Million(PageRequest.of(0, 5)).getContent();

		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<ProductDTO> getProductDTO_NewRelease(Boolean isFull) {
		List<ProductEntity> entities = isFull
				? productRepository.getProductNewlyReleasedWithinTwoWeeks(Pageable.unpaged()).getContent()
				: productRepository.getProductNewlyReleasedWithinTwoWeeks(PageRequest.of(0, 5)).getContent();

		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public ProductDTO getDetailProductDTOByAlias(String alias, Integer idPBSP) {
		List<Object[]> results = productRepository.findProductByAlias(alias, idPBSP);

		ProductDTO dto = new ProductDTO();

		for (Object[] record : results) {

			dto.setKichThuocRam((Integer) record[0]);
			dto.setKichThuocRom((Integer) record[1]);
			dto.setColor((String) record[2]);
			dto.setGiaXuat(((Number) record[3]).doubleValue());
			dto.setPriceSale(((Number) record[4]).doubleValue());
		}

		return dto;
	}

	@Override
	public List<String> findByAlphabet(String keyword) {
		return productRepository.findListProductByAlphabet("%" + keyword + "%");
	}

	@Override
	public List<ProductDTO> filterProducts(String promo, Integer star, Double minPrice, Double maxPrice,
			Integer company, String search, Pageable pageable) {
		List<ProductEntity> entities = productRepository
				.findAllByOptionalFilters(promo, star, minPrice, maxPrice, company, search, pageable).getContent();
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public Integer countFilterProducts(String promo, Integer star, Double minPrice, Double maxPrice, Integer company,
			String search) {
		Long totalCount = productRepository.countFilteredProducts(promo, star, minPrice, maxPrice, company, search);
		return totalCount.intValue();
	}

	@Override
	public List<ProductDTO> findByAlias(String alias) {
		// List<ProductEntity> entities = productRepository.findByAlias(alias);
		// return
		// entities.stream().map(this::convertToDTO).collect(Collectors.toList());

		return List.of();
	}

	@Override
	public ProductDTO getProductByIdVersionProduct(Integer maPB) {
		List<ProductEntity> productEntities = productRepository.findProductByIdVersionProduct(maPB);

		return (productEntities != null) ? convertToDTO(productEntities.get(0)) : null;
	}

	@Override
	public ProductDTO findInfoProductForOrderInWeb(Integer maPB) {

		List<Object[]> results = productRepository.findInfoProductForOrderInWeb(maPB);

		ProductDTO dto = new ProductDTO();

		for (Object[] record : results) {

			dto.setTenSanPham((String) record[0]);
			dto.setKichThuocRam((Integer) record[1]);
			dto.setKichThuocRom((Integer) record[2]);
			dto.setColor((String) record[3]);
			dto.setHinhAnh((String) record[4]);
			dto.setMap((Integer) record[5]);
			;
			dto.setSortDesc((String) record[6]);
			;
			dto.setGiaXuat(((Number) record[7]).doubleValue());
			;
			dto.setPriceSale(((Number) record[8]).doubleValue());
			;

		}

		return dto;
	}

	@Override
	@Transactional(readOnly = true)
	public Page<ProductResponse> getProductsPage(ProductFilterRequest filter) {
		Pageable pageable = PageRequest.of(Math.max(filter.getPage(), 0), PRODUCT_PAGE_SIZE,
				resolveSort(filter.getSort()));

		Page<ProductEntity> page = productRepository.findAll(ProductSpecifications.byFilter(filter), pageable);

		// Lấy điểm ABSA của cả trang bằng 1 query để tránh N+1
		List<Integer> ids = page.getContent().stream().map(ProductEntity::getId).toList();
		Map<Integer, List<ProductItemFeatureEntity>> featuresByProduct = ids.isEmpty() ? Map.of()
				: productItemFeatureRepository.findSmoothByProductIds(ids).stream()
						.collect(Collectors.groupingBy(f -> f.getId().getIdSp()));

		return page.map(e -> productMapper.toResponse(e, featuresByProduct.getOrDefault(e.getId(), List.of())));
	}

	private Sort resolveSort(String sort) {
		String s = sort == null ? "" : sort.trim().toLowerCase();
		return switch (s) {
			case ProductSpecifications.SORT_PRICE_ASC, ProductSpecifications.SORT_PRICE_DESC -> Sort.unsorted();
			case "newest" -> Sort.by(Sort.Direction.DESC, "created").and(Sort.by(Sort.Direction.ASC, "id"));
			case "reviews" -> Sort.by(Sort.Direction.DESC, "soLuongDanhGia").and(Sort.by(Sort.Direction.ASC, "id"));
			default -> Sort.by(Sort.Direction.DESC, "soLuongBan").and(Sort.by(Sort.Direction.ASC, "id")); // popular
		};
	}

	@Override
	@Transactional(readOnly = true)
	public List<ProductResponse> fetchProductForCompare(String slugs, List<Integer> variantIds) {
		String[] slugStrings = slugs.split("-vs-");

		if (slugStrings.length < 2 || slugStrings.length > 3) {
			throw new IllegalArgumentException(
					"Chỉ được so sánh từ 2 đến 3 sản phẩm");
		}

		Set<String> uniqueSlugs = new HashSet<>(
				Arrays.asList(slugStrings));

		if (uniqueSlugs.size() != slugStrings.length) {
			throw new IllegalArgumentException(
					"Sản phẩm cần so sánh không được trùng lặp");
		}

		if (!variantIds.isEmpty() && variantIds.size() != slugStrings.length) {
			throw new IllegalArgumentException(
					"Số lượng Version ID phải tương ứng với số lượng sản phẩm");
		}

		List<ProductEntity> productEntities = productRepository.findByAliasIn(
				Arrays.asList(slugStrings));

		Map<String, ProductEntity> productMap = productEntities.stream()
				.collect(Collectors.toMap(
						ProductEntity::getAlias,
						Function.identity())); // select productEntity self

		// Sort by order URL
		List<ProductEntity> orderedProducts = new ArrayList<>();

		for (String slug : slugStrings) {
			ProductEntity product = productMap.get(slug);

			if (product == null) {
				throw new IllegalArgumentException(
						"Không tìm thấy sản phẩm: " + slug);
			}

			orderedProducts.add(product);
		}

		List<ProductResponse> result = new ArrayList<>();

		for (int i = 0; i < orderedProducts.size(); i++) {
			ProductEntity product = orderedProducts.get(i);

			Integer variantId = variantIds.isEmpty()
					? null
					: variantIds.get(i);

			List<ProductVariantEntity> variants = new ArrayList<>(
					product.getListPhienBanSP());

			// display product variants first
			if (variantId != null) {
				int selectedIndex = -1;

				for (int j = 0; j < variants.size(); j++) {
					if (variants.get(j).getMaPhienBanSP().equals(variantId)) {
						selectedIndex = j;
						break;
					}
				}

				if (selectedIndex != -1) {
					ProductVariantEntity selectedVariant = variants.remove(selectedIndex);
					variants.add(0, selectedVariant);
				}
			}

			product.setListPhienBanSP(variants);

			ProductResponse dto = productMapper.toResponse(
					product,
					List.of(), variantId);

			result.add(dto);
		}

		return result;
	}

	@Override
	@Transactional(readOnly = true)
	public ProductResponse findProductBySlug(String slug) {
		ProductEntity product = productRepository.findByAlias(slug)
				.orElseThrow(() -> new IllegalArgumentException("Không tìm thấy sản phẩm: " + slug));

		Map<String, Integer> mentionByAspect = productAspectScoreRepository
				.findById_IdSp(product.getId())
				.stream()
				.collect(Collectors.toMap(
						s -> s.getId().getAspect(),
						s -> s.getNMentions() != null ? s.getNMentions() : 0,
						(existing, replacement) -> existing));

		List<ProductItemFeatureEntity> featuresByProduct = productItemFeatureRepository
				.findSmoothByProductIds(product.getId().intValue())
				.stream()
				.peek(item -> {
					String aspect = item.getId().getAspect();
					item.setMentionCount(mentionByAspect.getOrDefault(aspect, 0));
				})
				.collect(Collectors.toList());

		ProductResponse result = productMapper.toResponse(product, featuresByProduct);

		// result.setListcomment(
		// product.getListcomment()
		// .stream()
		// .map(commentProductMapper::toResponse)
		// .collect(Collectors.toList()));
		result.setRatingSumary(productRepository.getProductRatingSummary(slug)
            .stream()
            .map(item -> ProductRatingSumary.builder()
                    .rate(item.getRate())
                    .number(item.getNumber())
                    .build())
            .toList());

		return result;
	}

	@Override
	@Transactional(readOnly = true)
	public Page<ProductResponse> getProducts(ProductFilter filter) {
		if (filter.getStatus() != null) {
			requireStatus(filter.getStatus());
		}
		int size = Math.min(Math.max(filter.getSize(), 1), MAX_PAGE_SIZE);
		Pageable pageable = PageRequest.of(Math.max(filter.getPage(), 0), size, resolveSortMangement(filter.getSort()));

		return productRepository.findAll(ProductManagementSpecifications.byFilter(filter), pageable)
				.map(p -> productMapper.toResponse(p, List.of()));
	}

	private Sort resolveSortMangement(String sort) {
		String s = sort == null ? "" : sort.trim().toLowerCase(Locale.ROOT);
		return switch (s) {
			case "oldest" -> Sort.by(Sort.Direction.ASC, "created").and(Sort.by(Sort.Direction.ASC, "id"));
			case "name_asc" -> Sort.by(Sort.Direction.ASC, "tenSanPham").and(Sort.by(Sort.Direction.ASC, "id"));
			case "name_desc" -> Sort.by(Sort.Direction.DESC, "tenSanPham").and(Sort.by(Sort.Direction.ASC, "id"));
			case "sold_desc" -> Sort.by(Sort.Direction.DESC, "soLuongBan").and(Sort.by(Sort.Direction.ASC, "id"));
			default -> Sort.by(Sort.Direction.DESC, "created").and(Sort.by(Sort.Direction.DESC, "id")); // newest
		};
	}

	@Override
	@Transactional(readOnly = true)
	public ProductResponse getProductDetail(Integer id) {
		return productMapper.toResponse(loadOrThrow(id), List.of());
	}

	@Override
	public ProductResponse createProduct(ProductRequest req, List<MultipartFile> images, String actor) {
		validateBasic(req, true);

		if (req.getVariants() == null || req.getVariants().isEmpty()) {
			throw new IllegalArgumentException("Sản phẩm phải có ít nhất 1 phiên bản");
		}

		req.getVariants().forEach(v -> computePricing(null, null, null, v));

		List<MultipartFile> files = cleanFiles(images);
		if (files.isEmpty()) {
			throw new IllegalArgumentException("Vui lòng chọn ít nhất 1 ảnh sản phẩm");
		}
		if (files.size() > MAX_IMAGES) {
			throw new IllegalArgumentException("Chỉ được tải lên tối đa " + MAX_IMAGES + " ảnh");
		}
		validateImageTypes(files);

		final String name = req.getTenSanPham().trim();
		final String alias = slugify(isBlank(req.getAlias()) ? name : req.getAlias());

		if (productRepository.existsByTenSanPhamAllIgnoreCase(name)) {
			throw new DuplicateResourceException("Tên sản phẩm \"" + name + "\" đã tồn tại");
		}
		if (productRepository.existsByAlias(alias)) {
			throw new DuplicateResourceException("Alias \"" + alias + "\" đã tồn tại");
		}

		final List<String> urls = uploadImages(files, alias);
		final String who = actorOrDefault(actor);
		try {
			return transactionTemplate.execute(status -> persistNew(req, name, alias, urls, who));
		} catch (RuntimeException ex) {
			logOrphanImages(urls);
			throw ex;
		}
	}

	private ProductResponse persistNew(ProductRequest req, String name, String alias, List<String> urls,
			String actor) {
		ProductEntity p = productMapper.toEntity(req);

		p.setId(null);
		p.setTenSanPham(name);
		p.setAlias(alias);
		p.setHinhAnh(String.join(",", urls));
		p.setSoLuongNhap(0);
		p.setSoLuongBan(0);
		p.setTongSao(0.0);
		p.setSoLuongDanhGia(0);
		p.setStatus(req.getStatus() == null ? 1 : requireStatus(req.getStatus()));
		p.setTrash(TRASH_ACTIVE);
		p.setDeletedAt(null);
		if (p.getSortDesc() == null) {
			p.setSortDesc("");
		}
		if (p.getDetail() == null) {
			p.setDetail("");
		}
		if (p.getSpecs() == null) {
			p.setSpecs(new HashMap<>());
		}
		if (p.getCollections() == null) {
			p.setCollections(new ArrayList<>());
		}
		Date now = new Date();
		p.setCreated(now);
		p.setCreatedBy(actor);
		p.setModified(now);
		p.setModifiedBy(actor);

		applyProductRefs(p, req, true);
		productRepository.save(p);

		List<ProductVariantEntity> variants = new ArrayList<>();
		for (ProductVariantRequest vr : req.getVariants()) {
			ProductVariantEntity v = ProductVariantEntity.builder().sanPham(p).soLuongTon(0).build();
			applyVariantRefs(v, vr, true);
			applyPricing(v, computePricing(null, null, null, vr));
			variants.add(v);
		}
		assertNoDuplicateCombos(variants);
		variants.forEach(em::persist);
		p.setListPhienBanSP(variants);

		em.flush();
		return productMapper.toResponse(p, List.of());
	}

	@Override
	public ProductResponse updateProduct(Integer id, ProductRequest req, List<MultipartFile> images, String actor) {
		validateBasic(req, false);

		ProductEntity current = loadOrThrow(id);

		final String name = req.getTenSanPham().trim();
		final String alias = isBlank(req.getAlias()) ? current.getAlias() : slugify(req.getAlias());

		if (productRepository.existsByTenSanPhamIgnoreCaseAndIdNot(name, id)) {
			throw new DuplicateResourceException("Tên sản phẩm \"" + name + "\" đã tồn tại");
		}
		if (productRepository.existsByAliasAndIdNot(alias, id)) {
			throw new DuplicateResourceException("Alias \"" + alias + "\" đã tồn tại");
		}

		List<String> currentUrls = parseUrls(current.getHinhAnh());
		List<String> keepUrls;
		if (req.getHinhAnh() == null) {
			keepUrls = currentUrls;
		} else {
			keepUrls = parseUrls(req.getHinhAnh());
			for (String u : keepUrls) {
				if (!currentUrls.contains(u)) {
					throw new IllegalArgumentException("Ảnh giữ lại không thuộc sản phẩm này: " + u);
				}
			}
		}
		List<MultipartFile> files = cleanFiles(images);
		int total = keepUrls.size() + files.size();
		if (total > MAX_IMAGES) {
			throw new IllegalArgumentException("Tổng số ảnh tối đa là " + MAX_IMAGES + " (đang giữ "
					+ keepUrls.size() + ", tải thêm " + files.size() + ")");
		}
		if (total == 0) {
			throw new IllegalArgumentException("Sản phẩm phải có ít nhất 1 ảnh");
		}
		validateImageTypes(files);

		final List<String> uploaded = uploadImages(files, alias);
		final List<String> finalUrls = new ArrayList<>(keepUrls);
		finalUrls.addAll(uploaded);
		final String who = actorOrDefault(actor);

		try {
			return transactionTemplate.execute(status -> applyUpdate(id, req, name, alias, finalUrls, who));
		} catch (RuntimeException ex) {
			logOrphanImages(uploaded);
			throw ex;
		}
	}

	private ProductResponse applyUpdate(Integer id, ProductRequest req, String name, String alias,
			List<String> finalUrls, String actor) {
		ProductEntity p = loadOrThrow(id);

		p.setTenSanPham(name);
		p.setAlias(alias);
		p.setHinhAnh(String.join(",", finalUrls));
		if (req.getPromo() != null) {
			p.setPromo(req.getPromo());
		}
		if (req.getSortDesc() != null) {
			p.setSortDesc(req.getSortDesc());
		}
		if (req.getDetail() != null) {
			p.setDetail(req.getDetail());
		}
		if (req.getStatus() != null) {
			p.setStatus(requireStatus(req.getStatus()));
		}

		ProductEntity tmp = productMapper.toEntity(req);
		Map<String, Object> merged = new HashMap<>();
		if (p.getSpecs() != null) {
			merged.putAll(p.getSpecs());
		}
		if (tmp.getSpecs() != null) {
			merged.putAll(tmp.getSpecs());
		}
		if (tmp.getCollections() != null && !tmp.getCollections().isEmpty()) {
			p.setCollections(tmp.getCollections());
		}
		p.setSpecs(merged);

		applyProductRefs(p, req, false);
		p.setModified(new Date());
		p.setModifiedBy(actor);

		syncVariants(p, req.getVariants());

		em.flush();
		return productMapper.toResponse(p, List.of());
	}

	private void syncVariants(ProductEntity p, List<ProductVariantRequest> reqs) {
		List<ProductVariantEntity> existing = new ArrayList<>(p.getListPhienBanSP());
		if (reqs == null || reqs.isEmpty()) {
			return;
		}
		Map<Integer, ProductVariantEntity> byId = existing.stream()
				.collect(Collectors.toMap(ProductVariantEntity::getMaPhienBanSP, Function.identity()));

		List<ProductVariantEntity> created = new ArrayList<>();
		Set<Integer> touched = new HashSet<>();

		for (ProductVariantRequest vr : reqs) {
			if (vr.getMaPhienBanSP() != null) {
				ProductVariantEntity v = byId.get(vr.getMaPhienBanSP());
				if (v == null) {
					throw new IllegalArgumentException(
							"Phiên bản id=" + vr.getMaPhienBanSP() + " không thuộc sản phẩm này");
				}
				if (!touched.add(v.getMaPhienBanSP())) {
					throw new IllegalArgumentException(
							"Phiên bản id=" + v.getMaPhienBanSP() + " bị lặp trong yêu cầu");
				}
				applyVariantRefs(v, vr, false);
				applyPricing(v, computePricing(v.getGiaNhap(), v.getGiaXuat(), v.getPriceSale(), vr));
			} else {
				ProductVariantEntity v = ProductVariantEntity.builder().sanPham(p).soLuongTon(0).build();
				applyVariantRefs(v, vr, true);
				applyPricing(v, computePricing(null, null, null, vr));
				created.add(v);
			}
		}

		List<ProductVariantEntity> all = new ArrayList<>(existing);
		all.addAll(created);
		assertNoDuplicateCombos(all);

		for (ProductVariantEntity v : created) {
			em.persist(v);
			p.getListPhienBanSP().add(v);
		}
	}

	@Override
	@Transactional
	public void updateStatus(Integer id, Integer status, String actor) {
		int s = requireStatus(status);
		ProductEntity p = loadOrThrow(id);
		p.setStatus(s);
		touch(p, actor);
	}

	@Override
	@Transactional
	public void softDelete(Integer id, String actor) {
		ProductEntity p = loadOrThrow(id);
		if (TRASH_DISABLE.equals(p.getTrash())) {
			throw new InvalidOperationException("Sản phẩm đã nằm trong thùng rác");
		}
		p.setTrash(TRASH_DISABLE);
		p.setDeletedAt(new Date());
		touch(p, actor);
	}

	@Override
	@Transactional
	public void restore(Integer id, String actor) {
		ProductEntity p = loadOrThrow(id);
		if (TRASH_ACTIVE.equals(p.getTrash())) {
			throw new InvalidOperationException("Sản phẩm không nằm trong thùng rác");
		}
		p.setTrash(TRASH_ACTIVE);
		p.setDeletedAt(null);
		touch(p, actor);
	}

	private void touch(ProductEntity p, String actor) {
		p.setModified(new Date());
		p.setModifiedBy(actorOrDefault(actor));
	}

	private record ImportPlan(ProductVariantEntity variant, ProductEntity product, ProductImportRequest.Item item,
			List<Long> imeis) {
	}

	@Override
	@Transactional
	public ProductImportResponse importProduct(ProductImportRequest req, String actorEmail) {
		NhaCungCapEntity supplier = findRef(NhaCungCapEntity.class, req.getSupplierId(), "nhà cung cấp",
				s -> usable(s.getStatus(), s.getTrash()));

		NhanVienEntity staff = nhanvienRepository.findByEmail(actorEmail)
				.orElseThrow(() -> new InvalidOperationException(
						"Tài khoản " + actorEmail + " chưa có hồ sơ nhân viên nên không thể lập phiếu nhập"));

		List<ImportPlan> plans = new ArrayList<>();
		Set<Integer> variantIds = new HashSet<>();
		Set<Long> allImeis = new HashSet<>();
		BigDecimal totalAmount = BigDecimal.ZERO;
		int totalQuantity = 0;

		for (ProductImportRequest.Item it : req.getItems()) {
			if (!variantIds.add(it.getVariantId())) {
				throw new IllegalArgumentException(
						"Phiên bản id=" + it.getVariantId() + " xuất hiện nhiều lần trong phiếu nhập");
			}
			ProductVariantEntity variant = findRef(ProductVariantEntity.class, it.getVariantId(),
					"phiên bản sản phẩm", v -> true);
			ProductEntity product = variant.getSanPham();
			if (!TRASH_ACTIVE.equals(product.getTrash())) {
				throw new InvalidOperationException(
						"Sản phẩm \"" + product.getTenSanPham() + "\" đang ở thùng rác, không thể nhập hàng");
			}

			List<Long> imeis = resolveImeis(it);
			for (Long imei : imeis) {
				if (!allImeis.add(imei)) {
					throw new IllegalArgumentException("IMEI " + imei + " bị trùng trong phiếu nhập");
				}
			}
			plans.add(new ImportPlan(variant, product, it, imeis));
			totalAmount = totalAmount.add(BigDecimal.valueOf((long) it.getQuantity() * it.getUnitPrice()));
			totalQuantity += it.getQuantity();
		}
		assertImeisNotExist(allImeis);

		PhieuNhapEntity pn = new PhieuNhapEntity();
		pn.setNhaCungCap(supplier);
		pn.setNguoiTaoPhieu(staff);
		pn.setTongTien(totalAmount);
		pn.setSave("active");
		em.persist(pn);

		for (ImportPlan plan : plans) {
			CTPhieuNhap ct = new CTPhieuNhap();
			ct.setId(new CTPhieuNhapKey(pn.getId(), plan.variant().getMaPhienBanSP()));
			ct.setPhieunhap(pn);
			ct.setPhienBanSanPhamNhap(plan.variant());
			ct.setSoLuong(plan.item().getQuantity());
			ct.setDonGia(plan.item().getUnitPrice());
			em.persist(ct);
		}
		em.flush();

		for (ImportPlan plan : plans) {
			insertImeis(plan.imeis(), plan.variant().getMaPhienBanSP(), pn.getId());
		}

		List<ProductImportResponse.Item> itemResponses = new ArrayList<>();
		for (ImportPlan plan : plans) {
			Integer variantId = plan.variant().getMaPhienBanSP();
			em.createNativeQuery(
					"UPDATE phienbansanpham SET soluongton = COALESCE(soluongton, 0) + :q WHERE maphienbansp = :id")
					.setParameter("q", plan.item().getQuantity()).setParameter("id", variantId).executeUpdate();

			Number stockAfter = (Number) em
					.createNativeQuery("SELECT soluongton FROM phienbansanpham WHERE maphienbansp = :id")
					.setParameter("id", variantId).getSingleResult();

			itemResponses.add(ProductImportResponse.Item.builder().variantId(variantId)
					.productId(plan.product().getId()).productName(plan.product().getTenSanPham())
					.quantity(plan.item().getQuantity()).unitPrice(plan.item().getUnitPrice())
					.imeiCount(plan.imeis().size()).stockAfter(stockAfter.intValue()).build());
		}

		Set<Integer> productIds = plans.stream().map(pl -> pl.product().getId())
				.collect(Collectors.toCollection(LinkedHashSet::new));
		for (Integer productId : productIds) {
			int inStock = nz(chitietSPService.getQuantityProductByStatus(productId, 0));
			int sold = nz(chitietSPService.getQuantityProductByStatus(productId, 1));
			productRepository.updateSLProduct(inStock + sold, sold, Long.valueOf(productId));
		}

		return ProductImportResponse.builder().phieuNhapId(pn.getId()).supplierId(supplier.getId())
				.supplierName(supplier.getTenNhaCungCap()).totalAmount(totalAmount).totalQuantity(totalQuantity)
				.items(itemResponses).build();
	}

	@Override
	@Transactional(readOnly = true)
	public List<ProductResponse> findProductsForRecommendation(List<Integer> ids) {
		if (ids == null || ids.isEmpty()) {
			return List.of();
		}
		List<Integer> uniqueIds = ids.stream().filter(id -> id != null && id > 0).distinct().toList();
		if (uniqueIds.isEmpty()) {
			return List.of();
		}

		Map<Integer, ProductEntity> productById = productRepository.findRecommendationProductsByIds(uniqueIds)
				.stream().collect(Collectors.toMap(ProductEntity::getId, Function.identity(), (a, b) -> a));
		Map<Integer, List<ProductItemFeatureEntity>> featuresByProduct = productItemFeatureRepository
				.findSmoothByProductIds(uniqueIds).stream()
				.collect(Collectors.groupingBy(f -> f.getId().getIdSp()));

		// Giữ nguyên thứ tự xếp hạng từ FastAPI, không phụ thuộc thứ tự DB trả về.
		return uniqueIds.stream()
				.map(productById::get)
				.filter(java.util.Objects::nonNull)
				.map(product -> productMapper.toResponse(
						product,
						featuresByProduct.getOrDefault(product.getId(), List.of())))
				.toList();
	}

	@Override
	public List<ProductRatingSumary> fetchProductRatingSumary(String slug) {
		return productRepository.getProductRatingSummary(slug)
            .stream()
            .map(item -> ProductRatingSumary.builder()
                    .rate(item.getRate())
                    .number(item.getNumber())
                    .build())
            .toList();
	}

	private List<Long> resolveImeis(ProductImportRequest.Item it) {
		int qty = it.getQuantity();
		List<Long> imeis;
		if (it.getStartImei() != null) {
			long start = it.getStartImei();
			imeis = LongStream.range(start, start + qty).boxed().toList();
		} else {
			throw new IllegalArgumentException(
					"Phiên bản id=" + it.getVariantId() + " cần cung cấp 'imeis' hoặc 'startImei'");
		}
		if (imeis.stream().anyMatch(i -> i == null || i <= 0)) {
			throw new IllegalArgumentException("IMEI phải là số dương (phiên bản id=" + it.getVariantId() + ")");
		}
		if (new HashSet<>(imeis).size() != imeis.size()) {
			throw new IllegalArgumentException(
					"Danh sách IMEI của phiên bản id=" + it.getVariantId() + " có giá trị trùng nhau");
		}
		return imeis;
	}

	private void assertImeisNotExist(Collection<Long> imeis) {
		List<Long> all = new ArrayList<>(imeis);
		for (int i = 0; i < all.size(); i += IMEI_IN_CHUNK) {
			List<Long> chunk = all.subList(i, Math.min(i + IMEI_IN_CHUNK, all.size()));
			List<?> dup = em.createNativeQuery("SELECT maimei FROM ctsanpham WHERE maimei IN (:ids)")
					.setParameter("ids", chunk).getResultList();
			if (!dup.isEmpty()) {
				String sample = dup.stream().limit(5).map(String::valueOf).collect(Collectors.joining(", "));
				throw new DuplicateResourceException(
						"IMEI đã tồn tại trong hệ thống: " + sample + (dup.size() > 5 ? ", ..." : ""));
			}
		}
	}

	private void insertImeis(List<Long> imeis, int variantId, int phieuNhapId) {
		for (int i = 0; i < imeis.size(); i += IMEI_INSERT_CHUNK) {
			int end = Math.min(i + IMEI_INSERT_CHUNK, imeis.size());
			StringBuilder sb = new StringBuilder(
					"INSERT INTO ctsanpham (maimei, maphienbansp, maphieunhap, tinhtrang) VALUES ");
			for (int j = i; j < end; j++) {
				if (j > i) {
					sb.append(',');
				}
				sb.append('(').append(imeis.get(j).longValue()).append(',').append(variantId).append(',')
						.append(phieuNhapId).append(",0)");
			}
			em.createNativeQuery(sb.toString()).executeUpdate();
		}
	}

	private void applyProductRefs(ProductEntity p, ProductRequest req, boolean isNew) {
		Integer curBrand = p.getThuongHieu() == null ? null : p.getThuongHieu().getMaThuongHieu();
		if (req.getThuongHieuId() != null && (isNew || !req.getThuongHieuId().equals(curBrand))) {
			p.setThuongHieu(findRef(CategoryEntity.class, req.getThuongHieuId(), "thương hiệu",
					c -> usable(c.getStatus(), c.getTrash())));
		}
		Integer curOrigin = p.getXuatXu() == null ? null : p.getXuatXu().getMaXuatXu();
		if (req.getXuatXuId() != null && (isNew || !req.getXuatXuId().equals(curOrigin))) {
			p.setXuatXu(findRef(XuatXuEntity.class, req.getXuatXuId(), "xuất xứ",
					x -> usable(x.getStatus(), x.getTrash())));
		}
		Integer curWarehouse = p.getKhuVucKho() == null ? null : p.getKhuVucKho().getMaKhuVuc();
		if (req.getKhuVucKhoId() != null && (isNew || !req.getKhuVucKhoId().equals(curWarehouse))) {
			p.setKhuVucKho(findRef(KhuVucKhoEntity.class, req.getKhuVucKhoId(), "khu vực kho",
					k -> usable(k.getStatus(), k.getTrash())));
		}
	}

	private void applyVariantRefs(ProductVariantEntity v, ProductVariantRequest r, boolean isNew) {
		Integer curRam = v.getRam() == null ? null : v.getRam().getMaDungLuongRam();
		if (r.getRamId() != null && (isNew || !r.getRamId().equals(curRam))) {
			v.setRam(findRef(RamEntity.class, r.getRamId(), "RAM", e -> usable(e.getStatus(), e.getTrash())));
		}
		Integer curRom = v.getRom() == null ? null : v.getRom().getMaDungLuongRom();
		if (r.getRomId() != null && (isNew || !r.getRomId().equals(curRom))) {
			v.setRom(findRef(RomEntity.class, r.getRomId(), "ROM", e -> usable(e.getStatus(), e.getTrash())));
		}
		Integer curColor = v.getMauSac() == null ? null : v.getMauSac().getMaMauSac();
		if (r.getMausacId() != null && (isNew || !r.getMausacId().equals(curColor))) {
			v.setMauSac(findRef(ColorEntity.class, r.getMausacId(), "màu sắc",
					e -> usable(e.getStatus(), e.getTrash())));
		}
	}

	private void assertNoDuplicateCombos(Collection<ProductVariantEntity> variants) {
		Set<String> seen = new HashSet<>();
		for (ProductVariantEntity v : variants) {
			String key = (v.getRam() == null ? "-" : v.getRam().getMaDungLuongRam()) + "|"
					+ (v.getRom() == null ? "-" : v.getRom().getMaDungLuongRom()) + "|"
					+ (v.getMauSac() == null ? "-" : v.getMauSac().getMaMauSac());
			if (!seen.add(key)) {
				throw new IllegalArgumentException("Có 2 phiên bản trùng cấu hình RAM / ROM / màu sắc");
			}
		}
	}

	private record Pricing(int giaNhap, int giaXuat, double sale, int priceSale) {
	}

	private Pricing computePricing(Integer curGiaNhap, Integer curGiaXuat, Integer curPriceSale,
			ProductVariantRequest r) {
		Integer giaXuat = r.getGiaXuat() != null ? r.getGiaXuat() : curGiaXuat;
		if (giaXuat == null || giaXuat <= 0) {
			throw new IllegalArgumentException("Giá xuất phải lớn hơn 0");
		}
		Integer giaNhap = r.getGiaNhap() != null ? r.getGiaNhap() : (curGiaNhap != null ? curGiaNhap : 0);
		if (giaNhap < 0) {
			throw new IllegalArgumentException("Giá nhập không được âm");
		}
		Double saleIn = r.getSale();
		if (saleIn != null && (saleIn < 0 || saleIn > 1)) {
			throw new IllegalArgumentException("Phần trăm giảm giá phải nằm trong khoảng 0 - 1");
		}

		Integer priceSale = r.getPriceSale();
		boolean derivedFromSale = false;
		if (priceSale == null) {
			if (saleIn != null) {
				priceSale = (int) Math.round(giaXuat * (1 - saleIn));
				derivedFromSale = true;
			} else {
				priceSale = curPriceSale != null ? curPriceSale : giaXuat;
			}
		}
		if (priceSale < 0 || priceSale > giaXuat) {
			throw new IllegalArgumentException("Giá bán phải nằm trong khoảng từ 0 đến giá xuất");
		}
		double sale = derivedFromSale
				? saleIn
				: Math.round(((double) (giaXuat - priceSale) / giaXuat) * 10000.0) / 10000.0;
		return new Pricing(giaNhap, giaXuat, sale, priceSale);
	}

	private void applyPricing(ProductVariantEntity v, Pricing pr) {
		v.setGiaNhap(pr.giaNhap());
		v.setGiaXuat(pr.giaXuat());
		v.setSale(pr.sale());
		v.setPriceSale(pr.priceSale());
	}

	private List<String> uploadImages(List<MultipartFile> files, String alias) {
		List<String> urls = new ArrayList<>();
		String batch = Long.toString(System.currentTimeMillis(), 36);
		for (int i = 0; i < files.size(); i++) {
			// public_id duy nhất cho từng ảnh: CloudinaryService dùng overwrite=true nên
			// nếu đặt
			// trùng tên thì ảnh sau sẽ đè ảnh trước.
			String publicId = "products/" + alias + "-" + batch + "-" + (i + 1);
			String url = cloudinaryService.uploadFile(files.get(i), publicId);
			if (url == null || url.isBlank()) {
				logOrphanImages(urls);
				throw new IllegalStateException("Upload ảnh thất bại: " + files.get(i).getOriginalFilename());
			}
			urls.add(url);
		}
		return urls;
	}

	private void logOrphanImages(List<String> urls) {
		if (!urls.isEmpty()) {
			log.warn("Lưu DB thất bại, các ảnh đã upload lên Cloudinary không còn được dùng: {}", urls);
		}
	}

	private List<MultipartFile> cleanFiles(List<MultipartFile> files) {
		if (files == null) {
			return List.of();
		}
		return files.stream().filter(f -> f != null && !f.isEmpty()).toList();
	}

	private void validateImageTypes(List<MultipartFile> files) {
		for (MultipartFile f : files) {
			String type = f.getContentType() == null ? "" : f.getContentType().toLowerCase(Locale.ROOT);
			if (!ALLOWED_IMAGE_TYPES.contains(type)) {
				throw new IllegalArgumentException(
						"File \"" + f.getOriginalFilename() + "\" không hợp lệ (chỉ nhận JPG, JPEG, PNG, WEBP, GIF)");
			}
		}
	}

	private List<String> parseUrls(String csv) {
		if (isBlank(csv)) {
			return new ArrayList<>();
		}
		return Arrays.stream(csv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).distinct()
				.collect(Collectors.toCollection(ArrayList::new));
	}

	private void validateBasic(ProductRequest req, boolean isNew) {
		if (req == null || isBlank(req.getTenSanPham())) {
			throw new IllegalArgumentException("Tên sản phẩm không được để trống");
		}
		if (isNew && req.getThuongHieuId() == null) {
			throw new IllegalArgumentException("Vui lòng chọn thương hiệu");
		}
	}

	private int requireStatus(Integer status) {
		if (status == null || (status != 0 && status != 1)) {
			throw new IllegalArgumentException("Trạng thái chỉ nhận 0 (ngừng bán) hoặc 1 (đang bán)");
		}
		return status;
	}

	private ProductEntity loadOrThrow(Integer id) {
		return productRepository.findDetailById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm id=" + id));
	}

	private <T> T findRef(Class<T> type, Integer id, String label, Predicate<T> isUsable) {
		T entity = em.find(type, id);
		if (entity == null) {
			throw new ResourceNotFoundException("Không tìm thấy " + label + " id=" + id);
		}
		if (!isUsable.test(entity)) {
			throw new InvalidOperationException(
					"Không thể dùng " + label + " id=" + id + " vì đang bị ẩn hoặc nằm trong thùng rác");
		}
		return entity;
	}

	private boolean usable(Integer status, String trash) {
		return Integer.valueOf(1).equals(status) && TRASH_ACTIVE.equals(trash);
	}

	private static String slugify(String input) {
		String s = input.trim().toLowerCase(Locale.ROOT).replace('đ', 'd');
		s = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
		s = s.replaceAll("[^a-z0-9]+", "-").replaceAll("(^-+)|(-+$)", "");
		if (s.isEmpty()) {
			throw new IllegalArgumentException("Không tạo được alias từ giá trị \"" + input + "\"");
		}
		return s;
	}

	private static boolean isBlank(String s) {
		return s == null || s.isBlank();
	}

	private static int nz(Integer n) {
		return n == null ? 0 : n;
	}

	private static String actorOrDefault(String actor) {
		return isBlank(actor) ? "system" : actor;
	}
}
