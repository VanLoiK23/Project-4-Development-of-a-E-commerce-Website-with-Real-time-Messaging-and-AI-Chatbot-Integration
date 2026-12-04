package com.thuongmaidientu.api.admin;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.KhuVucKhoDTO;
import com.thuongmaidientu.dto.response.KhuVucKhoResponse;
import com.thuongmaidientu.service.CategoryService;
import com.thuongmaidientu.service.ColorService;
import com.thuongmaidientu.service.KhuVucKhoService;
import com.thuongmaidientu.service.RamService;
import com.thuongmaidientu.service.RomService;
import com.thuongmaidientu.service.XuatxuService;

import lombok.RequiredArgsConstructor;

@RestController(value = "WarehouseApiOfAdmin")
@RequestMapping("/api/admin/warehouses")
@RequiredArgsConstructor
public class KhuVucKhoController {
	private final KhuVucKhoService khoService;

	@GetMapping
	public ResponseEntity<List<KhuVucKhoResponse>> fetchWareHouses() {
		return ResponseEntity.ok(khoService.fetchWareHouses());
	}
}
