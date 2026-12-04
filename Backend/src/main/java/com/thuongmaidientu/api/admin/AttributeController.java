package com.thuongmaidientu.api.admin;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.response.NhaCungCapResponse;
import com.thuongmaidientu.service.CategoryService;
import com.thuongmaidientu.service.ColorService;
import com.thuongmaidientu.service.NhacungcapService;
import com.thuongmaidientu.service.RamService;
import com.thuongmaidientu.service.RomService;
import com.thuongmaidientu.service.XuatxuService;

import lombok.RequiredArgsConstructor;

@RestController(value = "AttributeApiOfAdmin")
@RequestMapping("/api/admin/attributes")
@RequiredArgsConstructor
public class AttributeController {

	private final CategoryService categoryService;

	private final XuatxuService xuatxuService;

	private final ColorService colorService;

	private final RamService ramService;

	private final RomService romService;

	@GetMapping
	public ResponseEntity<?> fetchAttributes(@RequestParam(name = "type", defaultValue = "") String type) {
		switch (type) {
			case "thuonghieu":
				return ResponseEntity.ok(categoryService.fetchCategories());
			case "xuatxu":
				return ResponseEntity.ok(xuatxuService.fetchXuatxus());
			case "mausac":
				return ResponseEntity.ok(colorService.fetchColors());
			case "ram":
				return ResponseEntity.ok(ramService.fetchRams());
			default:
				return ResponseEntity.ok(romService.fetchRoms());
		}
	}
}
