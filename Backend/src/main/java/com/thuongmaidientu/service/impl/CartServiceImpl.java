package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.dto.CartDTO;
import com.thuongmaidientu.dto.CartItemDTO;
import com.thuongmaidientu.dto.request.CartItemRequest;
import com.thuongmaidientu.dto.response.CartItemResponse;
import com.thuongmaidientu.dto.response.CartResponse;
import com.thuongmaidientu.entity.*;
import com.thuongmaidientu.mapper.CartItemMapper;
import com.thuongmaidientu.mapper.CartMapper;
import com.thuongmaidientu.repository.CartItemRepository;
import com.thuongmaidientu.repository.CartRepository;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.repository.ProductVariantRepository;
import com.thuongmaidientu.repository.UserRepository;
import com.thuongmaidientu.service.CartService;
import com.thuongmaidientu.service.SystemConfigService;
import com.thuongmaidientu.statusEnum.CartStatus;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CartServiceImpl implements CartService {

	private final CartItemMapper cartItemMapper;
	private final CartMapper cartMapper;
	private final CartRepository cartRepository;
	private final CartItemRepository cartItemRepository;
	private final UserRepository userRepository;
	private final KhachHangRepository khachHangRepository;
	private final ProductVariantRepository productVariantRepository;

	private final SystemConfigService systemConfigService;

	private CartResponse buildCartResponse(CartEntity cart) {
		List<CartItemEntity> itemsList = cartItemRepository.findByIdCart(cart);
		List<CartItemResponse> items = itemsList.stream()
				.map(this::buildCartItemResponse)
				.collect(Collectors.toList());

		int totalItems = items.stream()
				.mapToInt(i -> i.getSoluong() != null ? i.getSoluong() : 0)
				.sum();

		int totalPrice = items.stream()
				.mapToInt(i -> i.getSubtotal() != null ? i.getSubtotal() : 0)
				.sum();

		int feeShip = systemConfigService.getShippingFee(totalPrice);

		return CartResponse.builder()
				.id(cart.getId())
				.idkh(cart.getKhachHang() != null ? cart.getKhachHang().getMaKhachHang() : null)
				.createdAt(cart.getCreatedAt())
				.updatedAt(cart.getUpdatedAt())
				.status(cart.getStatus())
				.cartItems(items)
				.totalItems(totalItems)
				.totalPrice(totalPrice)
				.feeShip(feeShip)
				.build();
	}

	private CartItemResponse buildCartItemResponse(CartItemEntity item) {
		ProductVariantEntity variant = item.getPhienbansanpham();
		ProductEntity product = variant != null ? variant.getSanPham() : null;

		Integer priceSale = variant != null ? variant.getPriceSale() : null;
		int qty = item.getSoluong() != null ? item.getSoluong() : 0;

		// Lấy ảnh đầu tiên (chuỗi phân cách bằng dấu phẩy)
		String img = null;
		if (product != null && product.getHinhAnh() != null) {
			String[] imgs = product.getHinhAnh().split(",");
			img = imgs[0].trim();
		}

		return CartItemResponse.builder()
				.id(item.getId())
				.cartId(item.getIdCart() != null ? item.getIdCart().getId() : null)
				.maPhienBanSp(variant != null ? variant.getMaPhienBanSP() : null)
				.soluong(qty)
				.masp(product != null ? product.getId() : null)
				.tensp(product != null ? product.getTenSanPham() : null)
				.img(img)
				.priceSale(priceSale)
				.ramLabel(variant != null && variant.getRam() != null
						? variant.getRam().getKichThuocRam() + " GB"
						: null)
				.romLabel(variant != null && variant.getRom() != null
						? formatStorage(variant.getRom().getKichThuocRom())
						: null)
				.colorName(variant != null && variant.getMauSac() != null
						? variant.getMauSac().getTenMauSac()
						: null)
				.subtotal(priceSale != null ? priceSale * qty : null)
				.build();
	}

	private String formatStorage(Integer gb) {
		if (gb == null)
			return null;
		if (gb >= 1024)
			return (gb / 1024) + " TB";
		return gb + " GB";
	}

	private KhachHangEntity resolveCustomer(String email) {
		UserEntity user = userRepository.findByEmail(email)
				.orElseThrow(() -> new EntityNotFoundException("Không tìm thấy tài khoản: " + email));

		return khachHangRepository.findByEmail(email)
				.orElseGet(() -> {
					KhachHangEntity newKh = new KhachHangEntity();
					newKh.setMaKhachHang(user.getId().intValue());
					newKh.setHoTen(
							user.getName() != null && !user.getName().isBlank() ? user.getName() : user.getUsername());
					newKh.setEmail(user.getEmail());
					newKh.setSoDienThoai(user.getPhone() != null ? user.getPhone() : "");
					newKh.setGioiTinh(user.getGender());
					newKh.setNgaySinh(user.getNgaySinh() != null ? user.getNgaySinh() : new Date());
					newKh.setTrangThai(1);
					return khachHangRepository.save(newKh);
				});
	}

	private CartEntity getOrCreateCart(String email) {
		return cartRepository.findActiveCartByEmail(email)
				.orElseGet(() -> {
					KhachHangEntity kh = resolveCustomer(email);
					CartEntity newCart = new CartEntity();
					newCart.setKhachHang(kh);
					newCart.setStatus(CartStatus.ACTIVE);
					newCart.setCreatedAt(new Date());
					newCart.setUpdatedAt(new Date());
					newCart.setCart(new ArrayList<>());
					return cartRepository.save(newCart);
				});
	}

	@Override
	public List<CartDTO> getAllCarts() {
		List<CartEntity> entities = cartRepository.findByStatus(CartStatus.ACTIVE);
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	private CartDTO convertToDTO(CartEntity entity) {
		CartDTO dto = cartMapper.toDTO(entity);
		if (dto == null)
			return null;
		if (entity.getCart() != null) {
			dto.setCartItems(entity.getCart().stream()
					.map(this::convertToDTOCartItem).collect(Collectors.toList()));
		}
		return dto;
	}

	public CartEntity convertToEntity(CartDTO dto) {
		CartEntity entity = cartMapper.toEntity(dto);
		if (entity == null)
			return null;
		if (dto.getIdkh() != null) {
			KhachHangEntity kh = new KhachHangEntity();
			kh.setMaKhachHang(dto.getIdkh());
			entity.setKhachHang(kh);
		}
		return entity;
	}

	private CartItemDTO convertToDTOCartItem(CartItemEntity entity) {
		return cartItemMapper.toDTO(entity);
	}

	public CartItemEntity convertToCartItemEntity(CartItemDTO dto) {
		CartItemEntity entity = cartItemMapper.toEntity(dto);
		if (entity == null)
			return null;
		if (dto.getCart_id() != null) {
			CartEntity cartEntity = new CartEntity();
			cartEntity.setId(dto.getCart_id());
			entity.setIdCart(cartEntity);
		}
		if (dto.getMaphienbansp() != null) {
			ProductVariantEntity pv = new ProductVariantEntity();
			pv.setMaPhienBanSP(dto.getMaphienbansp());
			entity.setPhienbansanpham(pv);
		}
		return entity;
	}

	@Override
	public CartDTO updateCart(CartDTO cart) {
		return convertToDTO(cartRepository.save(convertToEntity(cart)));
	}

	@Override
	public void updateCartItem(Integer cartId, CartItemDTO cartItemDTO) {
		cartItemDTO.setCart_id(cartId);
		cartItemRepository.save(convertToCartItemEntity(cartItemDTO));
	}

	@Override
	public void deleteCart(Integer maPB) {
		ProductVariantEntity pv = new ProductVariantEntity();
		pv.setMaPhienBanSP(maPB);
		List<CartItemEntity> items = cartItemRepository.getByPhienbansanpham(pv);
		items.forEach(item -> {
			cartItemRepository.deleteByPhienbansanpham(pv);
			CartEntity cart = new CartEntity();
			cart.setId(item.getIdCart().getId());
			if (cartItemRepository.countByIdCart(cart) == 0) {
				cartRepository.delete(cart);
			}
		});
	}

	@Override
	public Integer getNumberVersionProductInCartClient(Integer maPBSP) {
		return cartItemRepository.getNumberInCartClient(maPBSP);
	}

	@Override
	public Integer getIdCartActiveByClient(Integer idClient) {
		return cartRepository.findIdCartActiveByClient(idClient);
	}

	@Override
	public List<CartItemDTO> getCartItemDTOsByClientId(Integer clientID) {
		List<Object[]> resultList = cartItemRepository.getByClientId(clientID);
		List<CartItemDTO> dtos = new ArrayList<>();
		for (Object[] r : resultList) {
			CartItemDTO dto = new CartItemDTO();
			String imgStr = (String) r[1];
			String firstImg = imgStr != null ? imgStr.split(",")[0] : "";
			dto.setTensp((String) r[0]);
			dto.setImg(firstImg);
			dto.setPriceSale(((Number) r[2]).intValue());
			dto.setMaphienbansp((Integer) r[3]);
			dto.setSoluong((Integer) r[4]);
			dto.setCart_id((Integer) r[5]);
			dto.setMasp((Integer) r[6]);
			dtos.add(dto);
		}
		return dtos;
	}

	@Override
	public Boolean deleteByPhienbansanphamAndClientId(Integer maPB, Integer idClient) {
		return cartItemRepository.deleteByPhienbansanphamAndClientId(idClient, maPB) > 0;
	}

	@Override
	public Integer getQuantityExistInCartByIdVersionAndClientId(Integer maPB, Integer idClient) {
		return cartItemRepository.getQuantityExistInCartByIdVersionAndClientId(idClient, maPB);
	}

	@Override
	public CartItemDTO getCartItemDTOsByClientIdAndIdVersion(Integer clientID, Integer idVersion) {
		List<CartItemEntity> items = cartItemRepository.getByPhienbansanphamAndClientId(clientID, idVersion);
		return (items != null && !items.isEmpty()) ? convertToDTOCartItem(items.get(0)) : null;
	}

	@Override
	public Boolean updateExistProductInCartItem(Integer maPB, Integer idClient, Integer quantity) {
		return cartItemRepository.updateQuantityProductExist(idClient, maPB, quantity) > 0;
	}

	@Override
	public CartDTO getCartById(Integer id) {
		return cartRepository.findById((long) id).map(this::convertToDTO).orElse(null);
	}

	@Override
	public CartItemDTO findByCartItemID(Integer cartItemID) {
		return cartItemRepository.findById((long) cartItemID).map(this::convertToDTOCartItem).orElse(null);
	}

	@Override
	public Integer isExistVersionProduct(Integer cartID, Integer maPB) {
		return cartItemRepository.isExistVersionProduct(cartID, maPB);
	}

	@Override
	public List<Integer> getListVerionProductIdByCartId(Integer cartId) {
		return cartItemRepository.getListVerionProductIdByCartId(cartId);
	}

	@Override
	public void deleteAllCartItemByCartId(Integer cartId) {
		CartEntity cart = new CartEntity();
		cart.setId(cartId);
		cartItemRepository.deleteByIdCart(cart);
	}

	@Override
	public void deleteCartItemByVersionId(Integer cartId, Integer versionId) {
		CartEntity cart = new CartEntity();
		cart.setId(cartId);
		ProductVariantEntity pv = new ProductVariantEntity();
		pv.setMaPhienBanSP(versionId);
		cartItemRepository.deleteByPhienbansanphamAndIdCart(pv, cart);
	}

	@Override
	@Transactional(readOnly = true)
	public CartResponse getOrCreateCartByEmail(String email) {
		CartEntity cart = getOrCreateCart(email);
		return buildCartResponse(cart);
	}

	@Override
	@Transactional
	public CartResponse addItemToCart(String email, CartItemRequest request) {
		if (request.getSoluong() == null || request.getSoluong() <= 0) {
			throw new IllegalArgumentException("Số lượng thêm vào giỏ hàng phải lớn hơn 0");
		}

		CartEntity cart = getOrCreateCart(email);

		ProductVariantEntity variant = productVariantRepository.findById((long) request.getMaPhienBanSp())
				.orElseThrow(() -> new EntityNotFoundException("Phiên bản sản phẩm không tồn tại"));

		int stock = variant.getSoLuongTon() != null ? variant.getSoLuongTon() : 0;
		if (stock <= 0) {
			throw new IllegalStateException("Phiên bản sản phẩm đã hết hàng");
		}

		Integer existingCartItemId = cartItemRepository.isExistVersionProduct(
				cart.getId(), request.getMaPhienBanSp());

		if (existingCartItemId != null) {
			CartItemEntity existing = cartItemRepository.findById((long) existingCartItemId)
					.orElseThrow(() -> new EntityNotFoundException("Cart item không tồn tại"));

			int newTotalQty = existing.getSoluong() + request.getSoluong();
			if (newTotalQty > stock) {
				throw new IllegalArgumentException(
						"Số lượng trong giỏ (" + existing.getSoluong() + ") + thêm ("
								+ request.getSoluong() + ") vượt quá tồn kho (" + stock + ")");
			}

			existing.setSoluong(newTotalQty);
			cartItemRepository.save(existing);
		} else {
			if (request.getSoluong() > stock) {
				throw new IllegalArgumentException(
						"Số lượng yêu cầu (" + request.getSoluong() + ") vượt quá tồn kho (" + stock + ")");
			}

			CartItemEntity newItem = new CartItemEntity();
			newItem.setIdCart(cart);
			newItem.setPhienbansanpham(variant);
			newItem.setSoluong(request.getSoluong());
			cartItemRepository.save(newItem);
		}

		cart.setUpdatedAt(new Date());
		cartRepository.save(cart);

		CartEntity updatedCart = cartRepository.findById((long) cart.getId())
				.orElseThrow(() -> new EntityNotFoundException("Giỏ hàng không tồn tại"));
		return buildCartResponse(updatedCart);
	}

	@Override
	@Transactional
	public CartResponse updateItemQuantity(String email, Integer cartItemId, Integer soluong) {
		CartItemEntity item = cartItemRepository.findById((long) cartItemId)
				.orElseThrow(() -> new EntityNotFoundException("Cart item không tồn tại: " + cartItemId));

		CartEntity cart = cartRepository.findByIdAndEmail(item.getIdCart().getId(), email)
				.orElseThrow(() -> new SecurityException("Không có quyền truy cập giỏ hàng này"));

		if (soluong == null || soluong <= 0) {
			cartItemRepository.delete(item);
		} else {
			ProductVariantEntity variant = productVariantRepository
					.findById((long) item.getPhienbansanpham().getMaPhienBanSP())
					.orElseThrow(() -> new EntityNotFoundException("Phiên bản sản phẩm không tồn tại"));

			int stock = variant.getSoLuongTon() != null ? variant.getSoLuongTon() : 0;
			if (soluong > stock) {
				throw new IllegalArgumentException(
						"Số lượng cập nhật (" + soluong + ") vượt quá tồn kho (" + stock + ")");
			}

			item.setSoluong(soluong);
			cartItemRepository.save(item);
		}

		cart.setUpdatedAt(new Date());
		cartRepository.save(cart);

		CartEntity updatedCart = cartRepository.findById((long) cart.getId())
				.orElseThrow(() -> new EntityNotFoundException("Giỏ hàng không tồn tại"));
		return buildCartResponse(updatedCart);
	}

	@Override
	@Transactional
	public CartResponse removeItemFromCart(String email, Integer cartItemId) {
		CartItemEntity item = cartItemRepository.findById((long) cartItemId)
				.orElseThrow(() -> new EntityNotFoundException("Cart item không tồn tại: " + cartItemId));

		CartEntity cart = cartRepository.findByIdAndEmail(item.getIdCart().getId(), email)
				.orElseThrow(() -> new SecurityException("Không có quyền truy cập giỏ hàng này"));

		cartItemRepository.delete(item);

		cart.setUpdatedAt(new Date());
		cartRepository.save(cart);

		CartEntity updatedCart = cartRepository.findById((long) cart.getId())
				.orElseThrow(() -> new EntityNotFoundException("Giỏ hàng không tồn tại"));
		return buildCartResponse(updatedCart);
	}

	@Override
	@Transactional
	public CartResponse clearCart(String email) {
		CartEntity cart = cartRepository.findActiveCartByEmail(email)
				.orElseThrow(() -> new EntityNotFoundException("Không tìm thấy giỏ hàng active"));

		cartItemRepository.deleteByIdCart(cart);

		cart.setUpdatedAt(new Date());
		cart = cartRepository.save(cart);
		cart.setCart(new ArrayList<>());

		return buildCartResponse(cart);
	}

	@Override
	@Transactional(readOnly = true)
	public Integer countTotalItemsByEmail(String email) {
		Optional<CartEntity> cartOpt = cartRepository.findActiveCartByEmail(email);
		if (cartOpt.isEmpty()) {
			return 0;
		}
		CartEntity cart = cartOpt.get();
		Integer idkh = cart.getKhachHang() != null ? cart.getKhachHang().getMaKhachHang() : null;
		if (idkh == null)
			return 0;
		Integer count = cartRepository.countTotalItemsByCustomerId(idkh);
		return count != null ? count : 0;
	}
}