package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.CommentProductMapper;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.thuongmaidientu.dto.CommentProductDTO;
import com.thuongmaidientu.dto.request.CommentProductRequest;
import com.thuongmaidientu.dto.request.ReviewFilter;
import com.thuongmaidientu.dto.response.AspectSentimentResponse;
import com.thuongmaidientu.dto.response.CommentProductResponse;
import com.thuongmaidientu.entity.CommentProductEntity;
import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.entity.ProductEntity;
import com.thuongmaidientu.entity.ProductVariantEntity;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.exception.InvalidOperationException;
import com.thuongmaidientu.exception.ResourceNotFoundException;
import com.thuongmaidientu.repository.CommentProductRepository;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.repository.PhieuXuatRepository;
import com.thuongmaidientu.repository.ProductRepository;
import com.thuongmaidientu.repository.ProductVariantRepository;
import com.thuongmaidientu.repository.UserRepository;
import com.thuongmaidientu.service.CloudinaryService;
import com.thuongmaidientu.service.CommentProductService;
import com.thuongmaidientu.statusEnum.ReviewSentiment;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CommentProductServiceImpl implements CommentProductService {
	private static final int MAX_PAGE_SIZE = 50;
	private static final int MAX_REPLY_LENGTH = 255;
	private static final String DEFAULT_SORT = "ngayDanhGia";
	private static final Set<String> SORTABLE = Set.of("ngayDanhGia", "rate", "helpfulCount", "id");
	private static final Pattern ASPECT_PATTERN = Pattern.compile("^[A-Z0-9_]{1,40}$");
	private final CommentProductMapper commentAndRateMapper;

	private final CommentProductRepository commentAndRateRepository;

	private final CommentProductRepository commentProductRepository;
	private final KhachHangRepository khachHangRepository;
	private final UserRepository userRepository;
	private final PhieuXuatRepository phieuXuatRepository;
	private final CommentProductMapper commentProductMapper;
	private final ProductRepository productRepository;
	private final ProductVariantRepository productVariantRepository;

	private final CloudinaryService cloudinaryService;

	private CommentProductDTO convertToDTO(CommentProductEntity entity) {
		CommentProductDTO dto = commentAndRateMapper.toDTO(entity);
		if (dto == null) {
			return null;
		}

		if (entity.getUser() == null) {
			dto.setId_user(null);
			if (entity.getUserHash() != null && !entity.getUserHash().isEmpty()) {
				dto.setHoten(
						"Khách hàng " + entity.getUserHash().substring(0, Math.min(6, entity.getUserHash().length())));
			} else {
				dto.setHoten("Người dùng ẩn danh");
			}
		}

		SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd", Locale.getDefault());
		SimpleDateFormat sdf1 = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault());

		if (entity.getNgayPhanHoi() != null && dto.getNgayPH() != null) {
			dto.setNgayphanhoi(sdf1.format(dto.getNgayPH()));
		}
		if (dto.getNgayDanhGia() != null) {
			dto.setNgay_đanhgia(sdf.format(dto.getNgayDanhGia()));
		}

		return dto;
	}

	public CommentProductEntity convertToEntity(CommentProductDTO dto) {
		CommentProductEntity entity = commentAndRateMapper.toEntity(dto);
		if (entity == null) {
			return null;
		}

		if (entity.getNgayDanhGia() == null) {
			entity.setNgayDanhGia(new Date());
		}
		if (dto.getImg() != null && !dto.getImg().trim().isEmpty()) {
			entity.setHasMedia(1);
		} else if (dto.getHasMedia() != null) {
			entity.setHasMedia(dto.getHasMedia());
		} else {
			entity.setHasMedia(0);
		}

		if (dto.getId_user() != null) {
			KhachHangEntity userEntity = new KhachHangEntity();
			userEntity.setMaKhachHang(dto.getId_user());
			entity.setUser(userEntity);
		} else {
			entity.setUser(null);
		}

		if (dto.getId_sp() != null) {
			ProductEntity productEntity = new ProductEntity();
			productEntity.setId(dto.getId_sp());
			entity.setProduct(productEntity);
		}

		if (dto.getOrder_id() != null) {
			PhieuXuatEntity phieuXuatEntity = new PhieuXuatEntity();
			phieuXuatEntity.setId(dto.getOrder_id());
			entity.setOrder(phieuXuatEntity);
		} else {
			entity.setOrder(null);
		}

		return entity;
	}

	@Override
	public List<CommentProductDTO> findAll(Pageable pageable) {
		List<CommentProductEntity> entities = commentAndRateRepository.findAll(pageable).getContent();
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<CommentProductDTO> selectAll() {
		List<CommentProductEntity> entities = commentAndRateRepository.findAll();
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public CommentProductDTO findById(int id) {
		Optional<CommentProductEntity> entity = commentAndRateRepository.findById(id);
		return entity.map(this::convertToDTO).orElse(null);
	}

	@Override
	public CommentProductDTO save(CommentProductDTO ncc) {
		CommentProductEntity entity = convertToEntity(ncc);
		CommentProductEntity savedEntity = commentAndRateRepository.save(entity);
		return convertToDTO(savedEntity);
	}

	@Override
	public int getTotalItem() {
		return (int) commentAndRateRepository.count();
	}

	@Override
	public List<CommentProductDTO> findAllByRateAndStatus(Integer rate, Integer st, Pageable pageable) {
		List<CommentProductEntity> entities = commentAndRateRepository.findAllByOptionalFilters(rate, st, pageable);
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public Integer countOffindAllByRateAndStatus(Integer rate, Integer st) {
		return commentAndRateRepository.countByOptionalFilters(rate, st);
	}

	@Override
	public int getTotalItemByRateAndStatus(Integer rate, Integer st) {
		return commentAndRateRepository.countByOptionalFilters(rate, st);
	}

	@Override
	public void updateFeeback(CommentProductDTO dto) {
		commentAndRateRepository.updateFeeback(dto.getId().intValue(), dto.getFeeback(), dto.getFeedbackContent(),
				dto.getNhanvien(), dto.getNgayPH());
	}

	@Override
	public void updateReview(CommentProductDTO dto) {
		commentAndRateRepository.updateReview(dto.getId().intValue(), dto.getContent(), dto.getRate(), dto.getImg());
	}

	@Override
	public List<CommentProductDTO> findByProductId(Integer id) {
		ProductEntity productEntity = new ProductEntity();
		productEntity.setId(id);
		List<CommentProductEntity> entities = commentAndRateRepository.findByProduct(productEntity);
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public void deleteComment(Integer maPB) {
		ProductEntity productEntity = new ProductEntity();
		productEntity.setId(maPB);
		commentAndRateRepository.deleteByProduct(productEntity);
	}

	@Override
	public CommentProductDTO getExistCommentByMaspAndOrderId(Integer masp, Integer orderID, Integer clientId) {
		List<CommentProductEntity> entities = commentAndRateRepository.findByProductIdAndOrderId(masp, orderID,
				clientId);
		return (entities != null && !entities.isEmpty()) ? convertToDTO(entities.get(0)) : null;
	}

	@Override
	public Page<CommentProductResponse> findCommentsByProductFilter(String slug, Integer rating, String aspect,
			Pageable pageable) {
		Page<CommentProductEntity> comments = commentAndRateRepository.findByProductAliasAndFilters(slug,
				rating != null ? rating.doubleValue() : null, aspect, pageable);

		return comments.map(commentAndRateMapper::toResponse);
	}

	@Override
	@Transactional
	public CommentProductResponse saveComment(CommentProductRequest request, MultipartFile file, String email) {
		KhachHangEntity customer = khachHangRepository.findByEmail(email)
				.orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản khách hàng"));

		PhieuXuatEntity order = phieuXuatRepository.findById(request.getOrderId().longValue())
				.orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng"));

		if (order.getKhachHangMua() == null
				|| !order.getKhachHangMua().getMaKhachHang().equals(customer.getMaKhachHang())) {
			throw new IllegalArgumentException("Bạn không có quyền đánh giá đơn hàng này");
		}

		if (order.getStatus() == null || order.getStatus() != 4) {
			throw new IllegalStateException("Chỉ có thể đánh giá sản phẩm sau khi đơn hàng đã giao thành công");
		}

		ProductVariantEntity variant = productVariantRepository.findById((long) request.getMaphienbansp())
				.orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phiên bản sản phẩm"));

		ProductEntity product = variant.getSanPham();
		if (product == null) {
			throw new IllegalArgumentException("Không tìm thấy thông tin sản phẩm");
		}

		boolean hasPurchased = order.getPhieuxuatList() != null
				&& order.getPhieuxuatList().stream()
						.anyMatch(detail -> detail.getPhienBanSanPhamXuat() != null
								&& detail.getPhienBanSanPhamXuat().getMaPhienBanSP().equals(variant.getMaPhienBanSP()));

		if (!hasPurchased) {
			throw new IllegalArgumentException("Sản phẩm này không thuộc đơn hàng của bạn");
		}

		CommentProductEntity commentEntity = commentProductRepository
				.findByUser_MaKhachHangAndOrder_IdAndProduct_Id(
						customer.getMaKhachHang(),
						order.getId(),
						product.getId())
				.orElseGet(() -> {
					CommentProductEntity newComment = new CommentProductEntity();
					newComment.setUser(customer);
					newComment.setOrder(order);
					newComment.setProduct(product);
					newComment.setNgayDanhGia(new Date());
					return newComment;
				});

		boolean isAddComment = commentEntity.getId() != null;

		if (isAddComment) {
			product.setSoLuongDanhGia(product.getSoLuongDanhGia() + 1);
			product.setTongSao(product.getTongSao() + request.getRate());
		} else {
			double newRate = product.getTongSao() - commentEntity.getRate() + request.getRate();
			product.setTongSao(newRate);
		}

		productRepository.save(product);
		String imgUrl = commentEntity.getImg() != null ? commentEntity.getImg() : "";
		if (request.getImg() != null && !request.getImg().isBlank()) {
			imgUrl = request.getImg().trim();
		}

		if (file != null && !file.isEmpty()) {
			String publicId = "review_" + order.getId() + "_" + variant.getMaPhienBanSP() + "_"
					+ System.currentTimeMillis();
			String uploadedUrl = cloudinaryService.uploadFile(file, publicId);
			if (uploadedUrl == null || uploadedUrl.isBlank()) {
				throw new RuntimeException("Upload ảnh đánh giá lên Cloudinary thất bại");
			}
			imgUrl = uploadedUrl;
		}

		commentEntity.setRate(request.getRate() != null ? request.getRate().doubleValue() : 0.0);
		commentEntity.setContent(request.getContent() != null ? request.getContent().trim() : "");
		commentEntity.setImg(imgUrl);
		commentEntity.setHasMedia(imgUrl.isEmpty() ? 0 : 1);
		commentEntity.setVerified(1);
		commentEntity.setNgayDanhGia(new Date());

		CommentProductEntity saved = commentProductRepository.save(commentEntity);
		return commentProductMapper.toResponse(saved);
	}

	@Override
	@Transactional(readOnly = true)
	public CommentProductResponse fetchExistComment(Integer orderId, Integer productVariantId, String email) {
		if (orderId == null || productVariantId == null) {
			throw new IllegalArgumentException("Thiếu orderId hoặc productVariantId");
		}

		KhachHangEntity customer = khachHangRepository.findByEmail(email)
				.orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản khách hàng"));

		ProductVariantEntity variant = productVariantRepository.findById((long) productVariantId)
				.orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phiên bản sản phẩm"));

		ProductEntity product = variant.getSanPham();
		if (product == null) {
			return null;
		}

		return commentProductRepository
				.findByUser_MaKhachHangAndOrder_IdAndProduct_Id(customer.getMaKhachHang(), orderId, product.getId())
				.map(commentProductMapper::toResponse)
				.orElse(null);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<CommentProductResponse> getReviews(ReviewFilter f) {
		if (f.getRating() != null && (f.getRating() < 1 || f.getRating() > 5)) {
			throw new IllegalArgumentException("rating phải từ 1 đến 5");
		}

		int page = Math.max(0, f.getPage());
		int size = Math.min(Math.max(1, f.getSize()), MAX_PAGE_SIZE);

		String sortBy = DEFAULT_SORT;
		boolean asc = false;
		if (f.getSort() != null && !f.getSort().isBlank()) {
			String[] parts = f.getSort().split(",");
			if (SORTABLE.contains(parts[0].trim())) {
				sortBy = parts[0].trim();
			}
			asc = parts.length > 1 && "asc".equalsIgnoreCase(parts[1].trim());
		}

		String aspect = normalizeAspect(f.getAspect());
		Integer sentiment = aspect != null && f.getSentiment() != null ? f.getSentiment().getCode() : null;

		Page<CommentProductEntity> result = commentProductRepository.searchForAdmin(
				f.getProductId(),
				f.getRating(),
				f.getReplyStatus() != null ? f.getReplyStatus().getDbValue() : null,
				aspect,
				sentiment,
				toLikePattern(f.getKeyword()),
				sortBy,
				asc ? "ASC" : "DESC",
				PageRequest.of(page, size));

		List<Integer> ids = result.getContent().stream().map(CommentProductEntity::getId).toList();
		Map<Integer, CommentProductEntity> withRefs = ids.isEmpty() ? Map.of()
				: commentProductRepository.findAllWithRefs(ids).stream()
						.collect(Collectors.toMap(CommentProductEntity::getId, Function.identity()));

		return result.map(e -> toResponse(withRefs.getOrDefault(e.getId(), e)));
	}

	private String normalizeAspect(String aspect) {
		if (aspect == null || aspect.isBlank()) {
			return null;
		}
		String a = aspect.trim().toUpperCase();
		if (!ASPECT_PATTERN.matcher(a).matches()) {
			throw new IllegalArgumentException("aspect không hợp lệ: " + aspect);
		}
		return a;
	}

	private String toLikePattern(String keyword) {
		if (keyword == null || keyword.isBlank()) {
			return null;
		}
		String escaped = keyword.trim()
				.replace("\\", "\\\\")
				.replace("%", "\\%")
				.replace("_", "\\_");
		return "%" + escaped + "%";
	}

	@Override
	@Transactional(readOnly = true)
	public CommentProductResponse getDetail(int id) {
		return toResponse(load(id));
	}

	@Override
	@Transactional
	public CommentProductResponse reply(int id, String content, String staffEmail) {
		CommentProductEntity review = load(id);
		if (isReplied(review)) {
			throw new InvalidOperationException("Bình luận đã được phản hồi, hãy dùng chức năng sửa phản hồi");
		}
		return saveReply(review, content, staffEmail);
	}

	@Override
	@Transactional
	public CommentProductResponse updateReply(int id, String content, String staffEmail) {
		CommentProductEntity review = load(id);
		if (!isReplied(review)) {
			throw new InvalidOperationException("Bình luận chưa có phản hồi để chỉnh sửa");
		}
		return saveReply(review, content, staffEmail);
	}

	private CommentProductResponse saveReply(CommentProductEntity review, String content, String staffEmail) {
		if (content == null || content.isBlank()) {
			throw new IllegalArgumentException("Nội dung phản hồi không được để trống");
		}
		String text = content.trim();
		if (text.length() > MAX_REPLY_LENGTH) {
			throw new IllegalArgumentException("Nội dung phản hồi tối đa " + MAX_REPLY_LENGTH + " ký tự");
		}
		review.setFeedback(1);
		review.setFeedbackContent(text);
		review.setNhanVien(resolveStaffName(staffEmail));
		review.setNgayPhanHoi(new Date());
		return toResponse(commentProductRepository.save(review));
	}

	private boolean isReplied(CommentProductEntity review) {
		return review.getFeedback() != null && review.getFeedback() == 1;
	}

	private String resolveStaffName(String email) {
		if (email == null || email.isBlank()) {
			return "Admin";
		}
		String name = userRepository.findByEmail(email).map(UserEntity::getName).orElse(email);
		return name.length() <= 255 ? name : name.substring(0, 255);
	}

	@Override
	@Transactional
	public void delete(int id) {
		CommentProductEntity commentProductEntity = load(id);

		ProductEntity productEntity = productRepository.findById((long) commentProductEntity.getProduct().getId())
				.get();

		productEntity.setSoLuongDanhGia(productEntity.getSoLuongDanhGia() - 1);
		productEntity.setTongSao(productEntity.getTongSao() - commentProductEntity.getRate());

		productRepository.save(productEntity);
		commentProductRepository.deleteById(id);
	}

	private CommentProductEntity load(int id) {
		return commentProductRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bình luận id=" + id));
	}

	private CommentProductResponse toResponse(CommentProductEntity e) {
		CommentProductResponse r = commentProductMapper.toResponse(e);

		KhachHangEntity user = e.getUser();
		if (user != null) {
			r.setCustomerName(user.getHoTen());
			r.setCustomerEmail(user.getEmail());
			r.setCustomerPhone(user.getSoDienThoai());
		} else {
			r.setCustomerName(
					e.getUserHash() == null || e.getUserHash().isBlank() ? "Ẩn danh" : "Khách hàng " + e.getUserHash());
		}
		if (e.getProduct() != null) {
			r.setProductName(e.getProduct().getTenSanPham());
		}
		r.setAspectSentiments(parseAspects(e.getAbsaAspects()));
		return r;
	}

	private List<AspectSentimentResponse> parseAspects(Object raw) {
		List<AspectSentimentResponse> out = new ArrayList<>();
		if (!(raw instanceof Collection<?> items)) {
			return out;
		}
		for (Object item : items) {
			if (!(item instanceof Map<?, ?> m) || m.get("a") == null) {
				continue;
			}
			Integer code = m.get("s") instanceof Number n ? n.intValue() : null;
			ReviewSentiment sentiment = ReviewSentiment.fromCode(code);
			Double confidence = m.get("pm") instanceof Number n ? n.doubleValue() : null;
			out.add(AspectSentimentResponse.builder()
					.aspect(String.valueOf(m.get("a")))
					.code(code)
					.sentiment(sentiment != null ? sentiment.name() : null)
					.confidence(confidence)
					.build());
		}
		return out;
	}
}
