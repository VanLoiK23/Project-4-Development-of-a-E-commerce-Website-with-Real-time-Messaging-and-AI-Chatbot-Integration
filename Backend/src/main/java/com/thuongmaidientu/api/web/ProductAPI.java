package com.thuongmaidientu.api.web;

import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cloudinary.http44.api.Response;
import com.thuongmaidientu.dto.CartDTO;
import com.thuongmaidientu.dto.CartItemDTO;
import com.thuongmaidientu.dto.CommentProductDTO;
import com.thuongmaidientu.dto.PhienBanSanPhamDTO;
import com.thuongmaidientu.dto.ProductDTO;
import com.thuongmaidientu.dto.UserDTO;
import com.thuongmaidientu.dto.response.CommentProductResponse;
import com.thuongmaidientu.dto.response.ProductResponse;
import com.thuongmaidientu.service.CartService;
import com.thuongmaidientu.service.CommentProductService;
import com.thuongmaidientu.service.ProductVariantService;
import com.thuongmaidientu.statusEnum.CartStatus;
import com.thuongmaidientu.service.ProductService;

import jakarta.servlet.http.HttpSession;

@RestController(value = "productController")
@RequestMapping("/api/products")
public class ProductAPI {
	@Autowired
	private ProductService productService;

	@Autowired
	private ProductVariantService phienbanspService;

	@Autowired
	private CartService cartService;

	@Autowired
	private CommentProductService commentAndRateService;

	@GetMapping("/{slug}")
	public ResponseEntity<ProductResponse> fetchProductBySlug(@PathVariable(name = "slug") String slug) {
		return ResponseEntity.ok(productService.findProductBySlug(slug));
	}

	@GetMapping("/{slug}/reviews")
	public ResponseEntity<Page<CommentProductResponse>> fetchCommentsByProduct(
			@PathVariable(name = "slug") String slug,
			@RequestParam(name = "page", defaultValue = "1") int page,
			@RequestParam(name = "limit", defaultValue = "5") int limit,
			@RequestParam(name = "sortBy", defaultValue = "ngay_danhgia") String sortBy,
			@RequestParam(name = "rating", required = false) Integer rating,
			@RequestParam(name = "aspect", required = false) String aspect) {

		Pageable pageable = PageRequest.of(
				Math.max(0, page - 1),
				Math.max(1, limit),
				Sort.by(Sort.Direction.DESC, sortBy));

		return ResponseEntity.ok(
				commentAndRateService.findCommentsByProductFilter(
						slug, rating, aspect, pageable));
	}

	@PostMapping("/addToCart")
	public ResponseEntity<?> addCart(@RequestParam("masp") Integer masp, @RequestParam("alias") String alias,
			@RequestParam(value = "ram", required = false) Integer ram,
			@RequestParam(value = "rom", required = false) Integer rom,
			@RequestParam(value = "color", required = false) String color, @RequestParam("num") Integer numberPurchase,
			@RequestParam("isWithoutCart") Boolean isWithoutCart, HttpSession session) {
		try {
			Map<String, String> mapResultMap = new HashMap<String, String>();
			PhienBanSanPhamDTO phienBanSanPhamDTO = new PhienBanSanPhamDTO();
			ProductDTO productDTO = productService.findById(masp);
			Integer numberVersionInCar = null;
			Integer quantityInStock = null;

			UserDTO userDTO = (UserDTO) session.getAttribute("user");

			if (productDTO.getStatus() != 1) {
				mapResultMap.put("Result", "Sản phẩm đã ngừng kinh doanh!");

				return ResponseEntity.ok(mapResultMap);
			}

			if (ram == null) {
				// List<PhienBanSanPhamDTO> phienBanSanPhamDTOs =
				// phienbanspService.findAll(masp);

				phienBanSanPhamDTO = (productDTO.getPbspList() != null) ? productDTO.getPbspList().get(0) : null;
			} else {
				for (PhienBanSanPhamDTO item : productDTO.getPbspList()) {
					boolean matchExact = ram != null && rom != null && color != null
							&& item.getRam().equals(ram.toString()) && item.getRom().equals(rom.toString())
							&& item.getColor().trim().equalsIgnoreCase(color.trim());
					if (matchExact) {
						phienBanSanPhamDTO = item;
					}
				}
				// phienBanSanPhamDTO = phienbanspService.findByConfig(masp, ram, rom, color);
			}

			// numberVersionInCar = cartService
			// .getNumberVersionProductInCartClient(phienBanSanPhamDTO.getMaPhienbansanpham().intValue());
			quantityInStock = phienBanSanPhamDTO.getSoLuongTon();

			if (numberPurchase > quantityInStock) {
				mapResultMap.put("Result", "Số lượng sản phẩm còn " + quantityInStock + " không đủ để mua hàng!!");

				return ResponseEntity.ok(mapResultMap);
			}

			if (isWithoutCart) {
				Integer totalInteger = phienBanSanPhamDTO.getPriceSale() * numberPurchase;

				Map<String, String> mapAttribute = new HashMap<String, String>();
				mapAttribute.put("maphienbansp", phienBanSanPhamDTO.getMaPhienbansanpham().toString());
				mapAttribute.put("total", (totalInteger).toString());
				mapAttribute.put("price_sale", phienBanSanPhamDTO.getPriceSale().toString());
				mapAttribute.put("soluong", numberPurchase.toString());
				mapAttribute.put("idClient", userDTO.getId().toString());

				session.setAttribute("purchaseWithoutCart", mapAttribute);
			} else {
				Date today = new Date();
				CartDTO cartDTO = new CartDTO();
				Integer idCartIsExist = cartService.getIdCartActiveByClient(userDTO.getId().intValue());

				if (idCartIsExist == null) {
					cartDTO.setIdkh(userDTO.getId().intValue());

					cartDTO.setUpdatedAt(today);
					cartDTO.setStatus(CartStatus.ACTIVE);

					cartDTO = cartService.updateCart(cartDTO);

					idCartIsExist = cartDTO.getId();
				}

				CartItemDTO cartItemDTO = new CartItemDTO();
				cartItemDTO.setCart_id(idCartIsExist);
				cartItemDTO.setMaphienbansp(phienBanSanPhamDTO.getMaPhienbansanpham().intValue());
				cartItemDTO.setMasp(productDTO.getId().intValue());
				cartItemDTO.setSoluong(numberPurchase);

				Integer existQuantityVersionProduct = cartService.getQuantityExistInCartByIdVersionAndClientId(
						phienBanSanPhamDTO.getMaPhienbansanpham().intValue(), userDTO.getId().intValue());

				if (existQuantityVersionProduct != null) {
					cartItemDTO.setSoluong(numberPurchase + existQuantityVersionProduct);
					cartService.updateExistProductInCartItem(phienBanSanPhamDTO.getMaPhienbansanpham().intValue(),
							userDTO.getId().intValue(), cartItemDTO.getSoluong());
				} else {
					cartService.updateCartItem(idCartIsExist, cartItemDTO);
				}
			}

			mapResultMap.put("Result", "Sản phẩm đã được thêm vào giỏ hàng!");

			return ResponseEntity.ok(mapResultMap);

		} catch (Exception e) {
			e.printStackTrace(); // ✅ In ra lỗi đầy đủ
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Lỗi server: " + e.getMessage());
		}
	}

}
