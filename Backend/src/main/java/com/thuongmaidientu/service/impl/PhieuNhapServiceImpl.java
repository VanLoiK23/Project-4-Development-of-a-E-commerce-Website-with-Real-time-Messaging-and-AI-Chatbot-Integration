package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.PhieuNhapMapper;

import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.dto.NhaCungCapDTO;
import com.thuongmaidientu.dto.NhanVienDTO;
import com.thuongmaidientu.dto.PhieuNhapDTO;
import com.thuongmaidientu.dto.ProductDTO;
import com.thuongmaidientu.dto.request.ImportReceiptFilter;
import com.thuongmaidientu.dto.response.CTPhieuNhapResponse;
import com.thuongmaidientu.dto.response.PhieuNhapResponse;
import com.thuongmaidientu.entity.CTPhieuNhap;
import com.thuongmaidientu.entity.PhieuNhapEntity;
import com.thuongmaidientu.entity.ProductEntity;
import com.thuongmaidientu.entity.ProductVariantEntity;
import com.thuongmaidientu.exception.InvalidOperationException;
import com.thuongmaidientu.exception.ResourceNotFoundException;
import com.thuongmaidientu.repository.CTPhieuNhapRepository;
import com.thuongmaidientu.repository.PhieuNhapRepository;
import com.thuongmaidientu.service.PhieuNhapService;
import com.thuongmaidientu.service.spec.PhieuNhapSpecifications;
import com.thuongmaidientu.util.DateRangeUtil;
import com.thuongmaidientu.util.ImportReceiptWordExporter;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PhieuNhapServiceImpl implements PhieuNhapService {

	private static final String ACTIVE = "active";
	private static final String DISABLED = "disable";

	private static final Set<String> SORTABLE = Set.of("id", "thoiGian", "tongTien");
	private static final int MAX_PAGE_SIZE = 50;
	private static final DateTimeFormatter FILE_TS = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss");

	private final ImportReceiptWordExporter wordExporter;

	private final PhieuNhapMapper phieuNhapMapper;

	private final PhieuNhapRepository phieuNhapRepository;

	private final CTPhieuNhapRepository ctPhieuNhapRepository;

	private final NhacungcapServiceImpl nhacungcapRepository;

	private final NhanvienServiceImpl nhanvienRepository;

	@Override
	public PhieuNhapDTO save(PhieuNhapDTO pn) {
		PhieuNhapEntity entity = convertToEntity(pn);
		PhieuNhapEntity savedEntity = phieuNhapRepository.save(entity);
		return convertToDTO(savedEntity);
	}

	// Convert Entity -> DTO
	private PhieuNhapDTO convertToDTO(PhieuNhapEntity entity) {
		return phieuNhapMapper.toDTO(entity);
	}

	// Convert DTO -> Entity
	public PhieuNhapEntity convertToEntity(PhieuNhapDTO dto) {
		PhieuNhapEntity entity = phieuNhapMapper.toEntity(dto);
		if (entity == null) {
			return null;
		}

		if (entity.getThoiGian() == null) {
			entity.setThoiGian(new Date());
		}

		Optional.ofNullable(dto.getNguoiTaoPhieuId()).ifPresent(id -> {
			NhanVienDTO productDTO = nhanvienRepository.findById(id);
			if (productDTO != null) {
				entity.setNguoiTaoPhieu(nhanvienRepository.convertToEntity(productDTO));
			}
		});

		Optional.ofNullable(dto.getNhaCungCapID()).ifPresent(id -> {
			NhaCungCapDTO productDTO = nhacungcapRepository.findById(id);
			if (productDTO != null) {
				entity.setNhaCungCap(nhacungcapRepository.convertToEntity(productDTO));
			}
		});

		return entity;
	}

	@Override
	public List<PhieuNhapDTO> findTrash() {
		List<PhieuNhapEntity> entities = phieuNhapRepository.findBySave("disable");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public PhieuNhapDTO findById(int masp) {
		Optional<PhieuNhapEntity> entity = phieuNhapRepository.findById((long) masp);
		return entity.map(this::convertToDTO).orElse(null);
	}

	@Override
	public List<PhieuNhapDTO> findAll(Pageable pageable) {
		List<PhieuNhapEntity> entities = phieuNhapRepository.findBySave("active", pageable).getContent();
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public int getTotalItem() {
		int numTotal = (int) phieuNhapRepository.count();
		int numTrash = (int) phieuNhapRepository.countBySave("disable");

		return (int) (numTotal - numTrash);
	}

	public int getAllTotal() {
		int numTotal = (int) phieuNhapRepository.count();

		return (int) (numTotal);
	}

	@Override
	public int getTotalItemTrash() {
		return (int) phieuNhapRepository.countBySave("disable");
	}

	@Override
	public void updateTrash(int id, String trash) {
		phieuNhapRepository.updateSaveById(id, trash);
	}

	@Override
	public List<PhieuNhapDTO> findAllByDate(Date fromDate, Pageable pageable) {
		// TODO Auto-generated method stub

		List<PhieuNhapEntity> entities = phieuNhapRepository.findAllByDate(fromDate, pageable);
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public int getTotalItemByDate(Date fromDate) {
		return phieuNhapRepository.countByDate(fromDate);
	}

	@Override
	public List<String> getImportFinancingStatisticalByTimeFilter(String timeFilter) {
		List<Object[]> results = new ArrayList<Object[]>();
		List<String> fullDates;

		switch (timeFilter) {
			case "week": {
				results = phieuNhapRepository.getImportFinancingStatisticalFollowWeek();

				fullDates = List.of("Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7");

				break;
			}
			case "month": {
				results = phieuNhapRepository.getImportFinancingStatisticalFollowMonth();

				fullDates = List.of("Tuần 1", "Tuần 2", "Tuần 3", "Tuần 4", "Tuần 5");

				break;
			}
			case "quarter": {
				results = phieuNhapRepository.getImportFinancingStatisticalFollowQuarter();

				fullDates = List.of("1", "2", "3", "4");

				break;
			}
			default:
				results = phieuNhapRepository.getImportFinancingStatisticalFollowYear();

				fullDates = List.of("Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7",
						"Tháng 8",
						"Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12");

				break;
		}

		List<String> dataList = new ArrayList<String>();
		Map<String, Double> dataMap = new HashMap<>();

		for (Object[] record : results) {
			String dayOf = (String) (record[0]).toString();
			Double total = ((Number) record[1]).doubleValue();
			dataMap.put(dayOf, total);
		}

		for (String date : fullDates) {
			dataList.add(formatCurrency(dataMap.getOrDefault(date, 0.0)));
		}

		return dataList;
	}

	public String formatCurrency(double amount) {
		Locale localeVN = new Locale("vi", "VN");
		NumberFormat currencyFormatter = NumberFormat.getCurrencyInstance(localeVN);
		return currencyFormatter.format(amount);
	}

	//
	@Override
	@Transactional(readOnly = true)
	public Page<PhieuNhapResponse> getReceipts(ImportReceiptFilter filter) {
		return search(filter, false);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<PhieuNhapResponse> getArchivedReceipts(ImportReceiptFilter filter) {
		return search(filter, true);
	}

	private Page<PhieuNhapResponse> search(ImportReceiptFilter f, boolean archived) {
		Page<PhieuNhapEntity> page = phieuNhapRepository
				.findAll(PhieuNhapSpecifications.byFilter(f, archived), buildPageable(f));

		List<Integer> ids = page.getContent().stream().map(PhieuNhapEntity::getId).toList();
		Map<Integer, Long> quantityByReceipt = ids.isEmpty() ? Map.of()
				: ctPhieuNhapRepository.sumQuantityByReceipts(ids).stream().collect(Collectors.toMap(
						CTPhieuNhapRepository.QuantityRow::getReceiptId,
						r -> r.getTotal() == null ? 0L : r.getTotal()));

		return page.map(e -> {
			PhieuNhapResponse r = toHeader(e);
			r.setTongSoLuong(quantityByReceipt.getOrDefault(e.getId(), 0L).intValue());
			return r;
		});
	}

	private Pageable buildPageable(ImportReceiptFilter f) {
		int page = Math.max(0, f.getPage());
		int size = Math.min(Math.max(1, f.getSize()), MAX_PAGE_SIZE);
		String sortBy = SORTABLE.contains(f.getSortBy()) ? f.getSortBy() : "thoiGian";
		Sort.Direction dir = "asc".equalsIgnoreCase(f.getDirection()) ? Sort.Direction.ASC : Sort.Direction.DESC;
		Sort sort = Sort.by(dir, sortBy);
		if (!"id".equals(sortBy)) {
			sort = sort.and(Sort.by(Sort.Direction.DESC, "id"));
		}
		return PageRequest.of(page, size, sort);
	}

	@Override
	@Transactional(readOnly = true)
	public PhieuNhapResponse getDetail(int id) {
		PhieuNhapEntity receipt = load(id);
		PhieuNhapResponse response = toHeader(receipt);

		List<CTPhieuNhap> lines = ctPhieuNhapRepository.findLinesWithProduct(id);
		Map<Integer, List<Long>> imeisByVersion = ctPhieuNhapRepository.findImeisByReceipt(id).stream()
				.collect(Collectors.groupingBy(
						CTPhieuNhapRepository.ImeiRow::getVersionId,
						LinkedHashMap::new,
						Collectors.mapping(CTPhieuNhapRepository.ImeiRow::getImei, Collectors.toList())));

		List<CTPhieuNhapResponse> items = lines.stream().map(ct -> toLine(ct, imeisByVersion)).toList();
		response.setItems(items);
		response.setTongSoLuong(items.stream().mapToInt(i -> nz(i.getSoLuong())).sum());
		return response;
	}

	private PhieuNhapResponse toHeader(PhieuNhapEntity e) {
		PhieuNhapResponse r = phieuNhapMapper.toResponse(e);
		if (e.getNhaCungCap() != null) {
			r.setTenNhaCungCap(e.getNhaCungCap().getTenNhaCungCap());
			r.setDiaChiNhaCungCap(e.getNhaCungCap().getDiaChi());
		}
		if (e.getNguoiTaoPhieu() != null) {
			r.setTenNguoiTaoPhieu(e.getNguoiTaoPhieu().getHoTen());
		}
		return r;
	}

	private CTPhieuNhapResponse toLine(CTPhieuNhap ct, Map<Integer, List<Long>> imeisByVersion) {
		ProductVariantEntity v = ct.getPhienBanSanPhamNhap();
		ProductEntity sp = v != null ? v.getSanPham() : null;

		String ram = v != null && v.getRam() != null ? ramLabel(v.getRam().getKichThuocRam()) : null;
		String rom = v != null && v.getRom() != null ? romLabel(v.getRom().getKichThuocRom()) : null;
		String color = v != null && v.getMauSac() != null ? v.getMauSac().getTenMauSac() : null;
		String version = java.util.stream.Stream.of(ram, rom, color)
				.filter(s -> s != null && !s.isBlank())
				.collect(Collectors.joining(" - "));

		Integer versionId = ct.getId().getMaPhienBanSP();
		return CTPhieuNhapResponse.builder()
				.maPhieuNhap(ct.getId().getMaPhieuNhap())
				.maPhienBanSP(versionId)
				.soLuong(ct.getSoLuong())
				.donGia(ct.getDonGia())
				.maSanPham(sp != null ? sp.getId() : null)
				.tenSanPham(sp != null ? sp.getTenSanPham() : null)
				.hinhAnh(sp != null ? firstImage(sp.getHinhAnh()) : null)
				.ramLabel(ram)
				.romLabel(rom)
				.mauSac(color)
				.phienBan(version)
				.thanhTien((long) nz(ct.getSoLuong()) * nz(ct.getDonGia()))
				.imeis(imeisByVersion.getOrDefault(versionId, List.of()))
				.build();
	}

	@Override
	@Transactional
	public PhieuNhapResponse archive(int id) {
		PhieuNhapEntity receipt = load(id);
		if (DISABLED.equals(receipt.getSave())) {
			throw new InvalidOperationException("Phiếu nhập đã được lưu trữ");
		}
		receipt.setSave(DISABLED);
		return toHeader(phieuNhapRepository.save(receipt));
	}

	@Override
	@Transactional
	public PhieuNhapResponse restore(int id) {
		PhieuNhapEntity receipt = load(id);
		if (!DISABLED.equals(receipt.getSave())) {
			throw new InvalidOperationException("Phiếu nhập không nằm trong mục lưu trữ");
		}
		receipt.setSave(ACTIVE);
		return toHeader(phieuNhapRepository.save(receipt));
	}

	@Override
	@Transactional(readOnly = true)
	public WordFile exportToWord(int id) {
		PhieuNhapResponse detail = getDetail(id);
		String fileName = "Phieu_Nhap_San_Pham_" + id + "_"
				+ FILE_TS.format(ZonedDateTime.now(DateRangeUtil.VN_ZONE)) + ".doc";
		return new WordFile(fileName, wordExporter.build(detail));
	}

	private PhieuNhapEntity load(int id) {
		return phieuNhapRepository.findById((long) id)
				.orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập id=" + id));
	}

	private static int nz(Integer v) {
		return v == null ? 0 : v;
	}

	private static String firstImage(String hinhAnh) {
		if (hinhAnh == null || hinhAnh.isBlank()) {
			return null;
		}
		return hinhAnh.split(",")[0].trim();
	}

	private static String ramLabel(Integer gb) {
		return gb == null || gb <= 0 ? null : gb + " GB";
	}

	private static String romLabel(Integer gb) {
		if (gb == null || gb <= 0) {
			return null;
		}
		return gb >= 1024 && gb % 1024 == 0 ? (gb / 1024) + " TB" : gb + " GB";
	}

}
