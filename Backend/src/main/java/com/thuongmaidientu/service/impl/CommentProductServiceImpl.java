package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.CommentProductMapper;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.thuongmaidientu.dto.CommentProductDTO;
import com.thuongmaidientu.dto.request.CommentProductRequest;
import com.thuongmaidientu.dto.response.CommentProductResponse;
import com.thuongmaidientu.entity.CommentProductEntity;
import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.entity.ProductEntity;
import com.thuongmaidientu.entity.ProductVariantEntity;
import com.thuongmaidientu.repository.CommentProductRepository;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.repository.PhieuXuatRepository;
import com.thuongmaidientu.repository.ProductRepository;
import com.thuongmaidientu.repository.ProductVariantRepository;
import com.thuongmaidientu.service.CloudinaryService;
import com.thuongmaidientu.service.CommentProductService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CommentProductServiceImpl implements CommentProductService {
	private static final int ORDER_STATUS_DELIVERED = 4;

	private final CommentProductMapper commentAndRateMapper;

	private final CommentProductRepository commentAndRateRepository;

	private final CommentProductRepository commentProductRepository;
	private final KhachHangRepository khachHangRepository;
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
	public void delete(int id) {
		commentAndRateRepository.deleteById(id);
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

}
