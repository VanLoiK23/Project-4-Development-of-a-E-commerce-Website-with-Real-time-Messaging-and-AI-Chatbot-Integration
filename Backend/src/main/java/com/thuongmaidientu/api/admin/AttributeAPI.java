package com.thuongmaidientu.api.admin;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.CategoryDTO;
import com.thuongmaidientu.dto.ColorDTO;
import com.thuongmaidientu.dto.RamDTO;
import com.thuongmaidientu.dto.RomDTO;
import com.thuongmaidientu.dto.XuatXuDTO;
import com.thuongmaidientu.service.CategoryService;
import com.thuongmaidientu.service.ColorService;
import com.thuongmaidientu.service.CloudinaryImageCleanupService;
import com.thuongmaidientu.service.CloudinaryImageDeletionException;
import com.thuongmaidientu.service.RamService;
import com.thuongmaidientu.service.RomService;
import com.thuongmaidientu.service.XuatxuService;
import com.thuongmaidientu.util.CloudinaryImageValidator;

@RestController(value = "attributeApiOfAdmin")
@RequestMapping("/quan-tri/thuoc-tinh")
public class AttributeAPI {
	@Autowired
	private CategoryService categoryService;

	@Autowired
	private ColorService colorService;

	@Autowired
	private RamService ramService;

	@Autowired
	private RomService romService;

	@Autowired
	private XuatxuService xuatxuService;

	@Autowired
	private CloudinaryImageCleanupService cloudinaryImageCleanupService;

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping(value = "/{type}", params = "page")
	public ResponseEntity<PageImpl<?>> getAdminAttributes(
			@PathVariable String type,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			@RequestParam(required = false) String keyword) {
		if (page < 0 || size < 1 || size > 100) return ResponseEntity.badRequest().build();
		if (!isSupportedAttributeType(type)) return ResponseEntity.badRequest().build();
		List<?> all = getAttributeList(type);
		List<?> filtered = keyword == null || keyword.isBlank()
				? all
				: all.stream().filter(item -> attributeMatches(type, item, keyword.trim())).toList();
		int from = (int) Math.min((long) page * size, filtered.size());
		int to = Math.min(from + size, filtered.size());
		return ResponseEntity.ok(new PageImpl<>(
				filtered.subList(from, to), PageRequest.of(page, size), filtered.size()));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PostMapping("/{type}")
	public ResponseEntity<?> createAdminAttribute(
			@PathVariable String type, @RequestBody Map<String, Object> request) {
		if (!isSupportedAttributeType(type)) return ResponseEntity.badRequest().build();
		if (!isValidAttributeRequest(type, request)) return ResponseEntity.badRequest().build();
		if (!isValidAttributeImage(type, request)) {
			return ResponseEntity.badRequest().body(Map.of("message", "Ảnh thương hiệu phải được tải lên Cloudinary."));
		}
		if (attributeValueExists(type, request)) return ResponseEntity.status(HttpStatus.CONFLICT).build();
		Object saved = saveAttribute(type, null, request);
		return ResponseEntity.status(HttpStatus.CREATED).body(saved);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/{type}/{id}")
	public ResponseEntity<?> getAdminAttribute(@PathVariable String type, @PathVariable int id) {
		if (!isSupportedAttributeType(type)) return ResponseEntity.badRequest().build();
		Object item = findAttribute(type, id);
		return item == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(item);
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PutMapping("/{type}/{id}")
	public ResponseEntity<?> updateAdminAttribute(
			@PathVariable String type, @PathVariable int id, @RequestBody Map<String, Object> request) {
		if (!isSupportedAttributeType(type)) return ResponseEntity.badRequest().build();
		Object existing = findAttribute(type, id);
		if (existing == null) return ResponseEntity.notFound().build();
		if (!isValidAttributeRequest(type, request)) return ResponseEntity.badRequest().build();
		if (!isValidAttributeImage(type, request)) {
			return ResponseEntity.badRequest().body(Map.of("message", "Ảnh thương hiệu phải được tải lên Cloudinary."));
		}
		String currentValue = attributeValue(type, existing);
		String requestedValue = requestedAttributeValue(type, request);
		if ((currentValue == null || !currentValue.equalsIgnoreCase(requestedValue))
				&& attributeValueExists(type, request)) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
		return ResponseEntity.ok(saveAttribute(type, id, request));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PatchMapping("/{type}/{id}/status")
	public ResponseEntity<Map<String, Object>> updateAdminAttributeStatus(
			@PathVariable String type, @PathVariable int id, @RequestBody Map<String, Boolean> request) {
		if (!isSupportedAttributeType(type)) return ResponseEntity.badRequest().build();
		if (findAttribute(type, id) == null) return ResponseEntity.notFound().build();
		boolean active = Boolean.TRUE.equals(request.get("isActive"));
		updateAttributeStatus(type, id, active ? 1 : 0);
		return ResponseEntity.ok(Map.of("id", id, "isActive", active));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@DeleteMapping("/{type}/{id}")
	public ResponseEntity<?> deleteAdminAttribute(
			@PathVariable String type, @PathVariable int id) {
		if (!isSupportedAttributeType(type)) return ResponseEntity.badRequest().build();
		Object item = findAttribute(type, id);
		if (item == null) return ResponseEntity.notFound().build();
		try {
			deleteAttributeImage(type, item);
		} catch (CloudinaryImageDeletionException exception) {
			return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
					.body(Map.of("message", "Không thể xóa ảnh trên Cloudinary; thương hiệu chưa bị xóa."));
		}
		updateAttributeTrash(type, id);
		return ResponseEntity.ok(Map.of("message", "Đã xóa thuộc tính."));
	}

	private void deleteAttributeImage(String type, Object item) {
		if (item != null && "brands".equals(normalizeAttributeType(type))) {
			cloudinaryImageCleanupService.deleteIfCloudinaryImage(((CategoryDTO) item).getImage());
		}
	}

	private List<?> getAttributeList(String type) {
		switch (normalizeAttributeType(type)) {
			case "brands": return categoryService.selectAll();
			case "origins": return xuatxuService.selectAll();
			case "colors": return colorService.selectAll();
			case "ram": return ramService.selectAll();
			case "rom": return romService.selectAll();
			default: throw new IllegalArgumentException("Loại thuộc tính không hợp lệ: " + type);
		}
	}

	private Object findAttribute(String type, int id) {
		switch (normalizeAttributeType(type)) {
			case "brands": return categoryService.findById(id);
			case "origins": return xuatxuService.findById(id);
			case "colors": return colorService.findById(id);
			case "ram": return ramService.findById(id);
			case "rom": return romService.findById(id);
			default: throw new IllegalArgumentException("Loại thuộc tính không hợp lệ: " + type);
		}
	}

	private Object saveAttribute(String type, Integer id, Map<String, Object> request) {
		switch (normalizeAttributeType(type)) {
			case "brands": {
				CategoryDTO dto = new CategoryDTO();
				dto.setId(id == null ? null : id.longValue());
				dto.setTenThuongHieu(stringValue(request, "tenThuongHieu", "tenthuonghieu", "name"));
				dto.setImage(stringValue(request, "image"));
				CategoryDTO existing = id == null ? null : categoryService.findById(id);
				dto.setTrash(existing == null ? "active" : existing.getTrash());
				dto.setStatus(existing == null ? 1 : existing.getStatus());
				return categoryService.save(dto);
			}
			case "origins": {
				XuatXuDTO dto = new XuatXuDTO();
				dto.setId(id == null ? null : id.longValue());
				dto.setTenXuatXu(stringValue(request, "tenXuatXu", "name"));
				XuatXuDTO existing = id == null ? null : xuatxuService.findById(id);
				dto.setTrash(existing == null ? "active" : existing.getTrash());
				dto.setStatus(existing == null ? 1 : existing.getStatus());
				return xuatxuService.save(dto);
			}
			case "colors": {
				ColorDTO dto = new ColorDTO();
				dto.setId(id == null ? null : id.longValue());
				dto.setTenMauSac(stringValue(request, "tenMauSac", "name"));
				ColorDTO existing = id == null ? null : colorService.findById(id);
				dto.setTrash(existing == null ? "active" : existing.getTrash());
				dto.setStatus(existing == null ? 1 : existing.getStatus());
				return colorService.save(dto);
			}
			case "ram": {
				RamDTO dto = new RamDTO();
				dto.setId(id == null ? null : id.longValue());
				dto.setKichThuocRam(integerValue(request, "kichThuocRam", "value"));
				RamDTO existing = id == null ? null : ramService.findById(id);
				dto.setTrash(existing == null ? "active" : existing.getTrash());
				dto.setStatus(existing == null ? 1 : existing.getStatus());
				return ramService.save(dto);
			}
			case "rom": {
				RomDTO dto = new RomDTO();
				dto.setId(id == null ? null : id.longValue());
				dto.setKichThuocRom(integerValue(request, "kichThuocRom", "value"));
				RomDTO existing = id == null ? null : romService.findById(id);
				dto.setTrash(existing == null ? "active" : existing.getTrash());
				dto.setStatus(existing == null ? 1 : existing.getStatus());
				return romService.save(dto);
			}
			default: throw new IllegalArgumentException("Loại thuộc tính không hợp lệ: " + type);
		}
	}

	private void updateAttributeStatus(String type, int id, int status) {
		switch (normalizeAttributeType(type)) {
			case "brands": categoryService.updateStatus(id, status); break;
			case "origins": xuatxuService.updateStatus(id, status); break;
			case "colors": colorService.updateStatus(id, status); break;
			case "ram": ramService.updateStatus(id, status); break;
			case "rom": romService.updateStatus(id, status); break;
			default: throw new IllegalArgumentException("Loại thuộc tính không hợp lệ: " + type);
		}
	}

	private void updateAttributeTrash(String type, int id) {
		switch (normalizeAttributeType(type)) {
			case "brands": categoryService.updateTrash(id, "disable"); break;
			case "origins": xuatxuService.updateTrash(id, "disable"); break;
			case "colors": colorService.updateTrash(id, "disable"); break;
			case "ram": ramService.updateTrash(id, "disable"); break;
			case "rom": romService.updateTrash(id, "disable"); break;
			default: throw new IllegalArgumentException("Loại thuộc tính không hợp lệ: " + type);
		}
	}

	private boolean attributeMatches(String type, Object item, String query) {
		String value = attributeValue(type, item);
		return value != null && value.toLowerCase().contains(query.toLowerCase());
	}

	private boolean isSupportedAttributeType(String type) {
		return List.of("brands", "thuonghieu", "origins", "xuatxu", "colors", "mausac",
				"color", "ram", "dungluongram", "rom", "dungluongrom")
				.contains(type.toLowerCase());
	}

	private boolean isValidAttributeRequest(String type, Map<String, Object> request) {
		if (request == null) return false;
		switch (normalizeAttributeType(type)) {
			case "brands": case "origins": case "colors":
				String text = requestedAttributeValue(type, request);
				int maxLength = "origins".equals(normalizeAttributeType(type)) ? 50 : 255;
				return text != null && !text.isBlank() && text.trim().length() <= maxLength;
			case "ram": case "rom":
				try {
					return Integer.valueOf(requestedAttributeValue(type, request)) > 0;
				} catch (NumberFormatException | NullPointerException exception) {
					return false;
				}
			default: return false;
		}
	}

	private boolean isValidAttributeImage(String type, Map<String, Object> request) {
		if (!"brands".equals(normalizeAttributeType(type))) {
			return true;
		}
		String image = stringValue(request, "image");
		return CloudinaryImageValidator.isValidUrl(image);
	}

	private boolean attributeValueExists(String type, Map<String, Object> request) {
		switch (normalizeAttributeType(type)) {
			case "brands": return categoryService.checkNewValue(requestedAttributeValue(type, request));
			case "origins": return xuatxuService.checkNewValue(requestedAttributeValue(type, request));
			case "colors": return colorService.checkNewValue(requestedAttributeValue(type, request));
			case "ram": return ramService.checkNewValue(Integer.valueOf(requestedAttributeValue(type, request)));
			case "rom": return romService.checkNewValue(Integer.valueOf(requestedAttributeValue(type, request)));
			default: return false;
		}
	}

	private String requestedAttributeValue(String type, Map<String, Object> request) {
		switch (normalizeAttributeType(type)) {
			case "brands": return stringValue(request, "tenThuongHieu", "tenthuonghieu", "name");
			case "origins": return stringValue(request, "tenXuatXu", "name");
			case "colors": return stringValue(request, "tenMauSac", "name");
			case "ram": return stringValue(request, "kichThuocRam", "value");
			case "rom": return stringValue(request, "kichThuocRom", "value");
			default: return null;
		}
	}

	private String attributeValue(String type, Object item) {
		switch (normalizeAttributeType(type)) {
			case "brands": return ((CategoryDTO) item).getTenThuongHieu();
			case "origins": return ((XuatXuDTO) item).getTenXuatXu();
			case "colors": return ((ColorDTO) item).getTenMauSac();
			case "ram": return String.valueOf(((RamDTO) item).getKichThuocRam());
			case "rom": return String.valueOf(((RomDTO) item).getKichThuocRom());
			default: return "";
		}
	}

	private String normalizeAttributeType(String type) {
		switch (type.toLowerCase()) {
			case "brands": case "thuonghieu": return "brands";
			case "origins": case "xuatxu": return "origins";
			case "colors": case "mausac": case "color": return "colors";
			case "ram": case "dungluongram": return "ram";
			case "rom": case "dungluongrom": return "rom";
			default: return type.toLowerCase();
		}
	}

	private String stringValue(Map<String, Object> source, String... keys) {
		for (String key : keys) {
			Object value = source.get(key);
			if (value != null) return value.toString();
		}
		return null;
	}

	private Integer integerValue(Map<String, Object> source, String... keys) {
		String value = stringValue(source, keys);
		return value == null || value.isBlank() ? null : Integer.valueOf(value);
	}

	@DeleteMapping
	public ResponseEntity<String> deleteAttribute(@RequestParam("id") int id, @RequestParam("type") String type) {
		try {
			Object item = findAttribute(type, id);
			deleteAttributeImage(type, item);
			updateAttributeTrash(type, id);
			return ResponseEntity.ok("Delete Success");
		} catch (CloudinaryImageDeletionException exception) {
			return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
					.body("Không thể xóa ảnh trên Cloudinary; thương hiệu chưa bị xóa.");
		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Lỗi khi xóa sản phẩm");
		}
	}

	@GetMapping
	public ResponseEntity<List<CategoryDTO>> getAllCategory() {
		try {
			List<CategoryDTO> pDto = categoryService.selectAll();
			if (pDto == null) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			}
			return ResponseEntity.ok(pDto);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@GetMapping(value = "/ram", params = "!page")
	public ResponseEntity<List<RamDTO>> getRam() {
		try {
			List<RamDTO> pDto = ramService.selectAll();
			if (pDto == null) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			}
			return ResponseEntity.ok(pDto);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@GetMapping(value = "/rom", params = "!page")
	public ResponseEntity<List<RomDTO>> getRom() {
		try {
			List<RomDTO> pDto = romService.selectAll();
			if (pDto == null) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			}
			return ResponseEntity.ok(pDto);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@GetMapping(value = "/color", params = "!page")
	public ResponseEntity<List<ColorDTO>> getColor() {
		try {
			List<ColorDTO> pDto = colorService.selectAll();
			if (pDto == null) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			}
			return ResponseEntity.ok(pDto);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@GetMapping(value = "/xuatxu", params = "!page")
	public ResponseEntity<List<XuatXuDTO>> getXX() {
		try {
			List<XuatXuDTO> pDto = xuatxuService.selectAll();
			if (pDto == null) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			}
			return ResponseEntity.ok(pDto);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@PostMapping
	public ResponseEntity<CategoryDTO> upsertCategory(@RequestBody CategoryDTO categoryDTO) {
		try {
			CategoryDTO pDto = categoryService.save(categoryDTO);
			if (pDto == null) {
				return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
			}
			return ResponseEntity.ok(pDto);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
		}
	}

	@RequestMapping(value = "/check-attribute-name", method = RequestMethod.POST)
	@ResponseBody
	public Map<String, Object> checkAttributeName(@RequestParam("new") String newValue,
			@RequestParam("type") String type) {
		Map<String, Object> response = new HashMap<>();
		boolean exists = false;
		if ("xuatxu".equals(type)) {
			exists = xuatxuService.checkNewValue(newValue);
		} else if ("thuonghieu".equals(type)) {
			exists = categoryService.checkNewValue(newValue);
		} else if ("dungluongram".equals(type)) {
			exists = ramService.checkNewValue(Integer.parseInt(newValue));
		} else if ("dungluongrom".equals(type)) {
			exists = romService.checkNewValue(Integer.parseInt(newValue));
		} else {
			exists = colorService.checkNewValue(newValue);
		}

		response.put("exists", exists);

		return response;
	}

	@RequestMapping(value = "/edit_Attribute", method = RequestMethod.GET)
	@ResponseBody
	public Map<String, Object> edit_Attribute(@RequestParam("id") Integer id, @RequestParam("type") String type) {
		Map<String, Object> response = new HashMap<>();
		if ("xuatxu".equals(type)) {
			response.put("exists", xuatxuService.findById(id));
		} else if ("thuonghieu".equals(type)) {
			response.put("exists", categoryService.findById(id));
		} else if ("dungluongram".equals(type)) {
			response.put("exists", ramService.findById(id));
		} else if ("dungluongrom".equals(type)) {
			response.put("exists", romService.findById(id));
		} else {
			response.put("exists", colorService.findById(id));
		}

		return response;
	}
}
