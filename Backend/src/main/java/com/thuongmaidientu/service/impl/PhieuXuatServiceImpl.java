package com.thuongmaidientu.service.impl;

import com.thuongmaidientu.mapper.PhieuXuatMapper;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.thuongmaidientu.dto.DoanhThuByWeekOrMonthDTO;
import com.thuongmaidientu.dto.OrderByWeekOrMonthDTO;
import com.thuongmaidientu.dto.PhieuXuatDTO;
import com.thuongmaidientu.dto.PnPxByMonthDTO;
import com.thuongmaidientu.dto.PnPxByQuarterDTO;
import com.thuongmaidientu.dto.response.OrderDetailResponse;
import com.thuongmaidientu.dto.response.PhieuXuatResponse;
import com.thuongmaidientu.entity.CTPhieuXuat;
import com.thuongmaidientu.entity.KhachHangEntity;
import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.entity.ProductEntity;
import com.thuongmaidientu.entity.ProductVariantEntity;
import com.thuongmaidientu.entity.ThongTinGiaoHangEntity;
import com.thuongmaidientu.entity.UserEntity;
import com.thuongmaidientu.repository.KhachHangRepository;
import com.thuongmaidientu.repository.PhieuNhapRepository;
import com.thuongmaidientu.repository.PhieuXuatRepository;
import com.thuongmaidientu.repository.ThongTinGiaoHangRepository;
import com.thuongmaidientu.service.PhieuXuatService;
import com.thuongmaidientu.util.OrderStatusMapping;

import lombok.RequiredArgsConstructor;

import org.springframework.data.util.Pair;

@Service
@RequiredArgsConstructor
public class PhieuXuatServiceImpl implements PhieuXuatService {
	private final PhieuXuatMapper phieuXuatMapper;

	private final PhieuXuatRepository phieuXuatRepository;

	private final KhachHangRepository khachHangRepository;

	private final PhieuNhapRepository phieuNhapRepository;

	private final ThongTinGiaoHangRepository thongTinGiaoHangRepository;

	private final OrderStatusMapping orderStatusMapping;

	private static final List<Integer> FINISH_STATUSES = List.of(4);

	private static final List<Integer> NOT_FINISH_STATUSES = List.of(0, 1, 2, 3, -1, -2, -3);

	private static final int STATUS_CANCEL_REQUESTED = -2;

	@Override
	public PhieuXuatDTO save(PhieuXuatDTO pn) {
		PhieuXuatEntity entity = convertToEntity(pn);
		PhieuXuatEntity savedEntity = phieuXuatRepository.save(entity);
		return convertToDTO(savedEntity);
	}

	// Convert Entity -> DTO
	private PhieuXuatDTO convertToDTO(PhieuXuatEntity entity) {
		return phieuXuatMapper.toDTO(entity);
	}

	// Convert DTO -> Entity
	public PhieuXuatEntity convertToEntity(PhieuXuatDTO dto) {
		PhieuXuatEntity entity = phieuXuatMapper.toEntity(dto);
		if (entity == null) {
			return null;
		}

		Date date = new Date();
		if (dto.getIDKhachHang() != null) {
			KhachHangEntity etEntity = new KhachHangEntity();
			etEntity.setMaKhachHang(dto.getIDKhachHang());
			entity.setKhachHangMua(etEntity);
		}

		if (entity.getThoiGian() == null) {
			entity.setThoiGian(date);
		}
		entity.setUpdatedAt(date);

		return entity;
	}

	@Override
	public List<PhieuXuatDTO> findTrash() {
		List<PhieuXuatEntity> entities = phieuXuatRepository.findBySave("disable");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public PhieuXuatDTO findById(int mapx) {
		Optional<PhieuXuatEntity> entity = phieuXuatRepository.findById((long) mapx);
		return entity.map(this::convertToDTO).orElse(null);
	}

	@Override
	public PhieuXuatDTO findById(long mapx) {
		Optional<PhieuXuatEntity> entity = phieuXuatRepository.findById(mapx);
		return entity.map(this::convertToDTO).orElse(null);
	}

	@Override
	public List<PhieuXuatDTO> findAll(Pageable pageable) {
		List<PhieuXuatEntity> entities = phieuXuatRepository.findBySave("active", pageable).getContent();
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public int getTotalItem() {
		int numTotal = (int) phieuXuatRepository.count();
		int numTrash = (int) phieuXuatRepository.countBySave("disable");

		return (int) (numTotal - numTrash);
	}

	public int getAllTotalNotCancel() {
		int numTotal = (int) phieuXuatRepository.getCountOrderNotCancel();

		return (int) (numTotal);
	}

	@Override
	public List<OrderByWeekOrMonthDTO> getStatisticalFollowWeek() {
		List<Object[]> results = phieuXuatRepository.getOrderStatisticalFollowWeek(null);

		// Map chứa dữ liệu thực tế
		Map<String, Integer> dataMap = new HashMap<>();
		for (Object[] record : results) {
			String dayOf = (String) record[0];
			int count = ((Number) record[1]).intValue();
			dataMap.put(dayOf, count);
		}

		// Danh sách đầy đủ các ngày trong tuần
		List<String> fullDays = List.of("Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7");

		List<OrderByWeekOrMonthDTO> dtoList = new ArrayList<>();
		for (String day : fullDays) {
			OrderByWeekOrMonthDTO dto = new OrderByWeekOrMonthDTO();
			dto.setDayOf(day);
			dto.setCount(dataMap.getOrDefault(day, 0));
			dtoList.add(dto);
		}

		return dtoList;
	}

	@Override
	public List<OrderByWeekOrMonthDTO> getStatisticalFollowMonth() {
		List<Object[]> results = phieuXuatRepository.getOrderStatisticalFollowMonth(null);

		Map<String, Integer> dataMap = new HashMap<>();
		for (Object[] record : results) {
			String weekOfMonth = (String) record[0];
			int count = ((Number) record[1]).intValue();
			dataMap.put(weekOfMonth, count);
		}

		// Danh sách đủ 5 tuần (dù có tháng chỉ có 4 tuần)
		List<String> fullWeeks = List.of("Tuần 1", "Tuần 2", "Tuần 3", "Tuần 4", "Tuần 5");

		List<OrderByWeekOrMonthDTO> dtoList = new ArrayList<>();
		for (String week : fullWeeks) {
			OrderByWeekOrMonthDTO dto = new OrderByWeekOrMonthDTO();
			dto.setDayOf(week);
			dto.setCount(dataMap.getOrDefault(week, 0));
			dtoList.add(dto);
		}

		return dtoList;
	}

	@Override
	public List<DoanhThuByWeekOrMonthDTO> getStatisticalDoanhThuFollowWeek() {
		List<Object[]> results = phieuXuatRepository.getRevenueStatisticalFollowWeek();

		// Tạo map từ kết quả SQL
		Map<String, Double> dataMap = new HashMap<>();
		for (Object[] record : results) {
			String dayOf = (String) record[0];
			Double total = ((Number) record[1]).doubleValue();
			dataMap.put(dayOf, total);
		}

		// Danh sách đầy đủ 7 ngày trong tuần
		List<String> fullDays = List.of("Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7");

		// Ánh xạ ra DTO, đảm bảo ngày nào không có thì gán giá trị 0
		List<DoanhThuByWeekOrMonthDTO> dtoList = new ArrayList<>();
		for (String day : fullDays) {
			DoanhThuByWeekOrMonthDTO dto = new DoanhThuByWeekOrMonthDTO();
			dto.setDayOf(day);
			dto.setTotal(dataMap.getOrDefault(day, 0.0));
			dtoList.add(dto);
		}

		return dtoList;
	}

	@Override
	public List<DoanhThuByWeekOrMonthDTO> getStatisticalDoanhThuFollowMonth() {
		List<Object[]> results = phieuXuatRepository.getRevenueStatisticalFollowMonth();

		Map<String, Double> dataMap = new HashMap<>();
		for (Object[] record : results) {
			String weekOfMonth = (String) record[0];
			Double total = ((Number) record[1]).doubleValue();
			dataMap.put(weekOfMonth, total);
		}

		// Danh sách đủ 5 tuần (dù có tháng chỉ có 4 tuần)
		List<String> fullWeeks = List.of("Tuần 1", "Tuần 2", "Tuần 3", "Tuần 4", "Tuần 5");

		List<DoanhThuByWeekOrMonthDTO> dtoList = new ArrayList<>();
		for (String week : fullWeeks) {
			DoanhThuByWeekOrMonthDTO dto = new DoanhThuByWeekOrMonthDTO();
			dto.setDayOf(week);
			dto.setTotal(dataMap.getOrDefault(week, 0.0));
			dtoList.add(dto);
		}

		return dtoList;
	}

	@Override
	public List<String> getRevenueStatisticalByTimeFilter(String timeFilter) {
		List<Object[]> results = new ArrayList<Object[]>();
		List<String> fullDates;

		switch (timeFilter) {
			case "week": {
				results = phieuXuatRepository.getRevenueStatisticalFollowWeek();

				fullDates = List.of("Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7");

				break;
			}
			case "month": {
				results = phieuXuatRepository.getRevenueStatisticalFollowMonth();

				fullDates = List.of("Tuần 1", "Tuần 2", "Tuần 3", "Tuần 4", "Tuần 5");

				break;
			}
			case "quarter": {
				results = phieuXuatRepository.getRevenueStatisticalFollowQuarter();

				fullDates = List.of("1", "2", "3", "4");

				break;
			}
			default:
				results = phieuXuatRepository.getRevenueStatisticalFollowYear();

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

	@Override
	public List<Integer> getOrderStatisticalByTimeFilter(String timeFilter, Integer statusOptinal) {
		List<Object[]> results = new ArrayList<Object[]>();
		List<String> fullDates;

		switch (timeFilter) {
			case "week": {
				results = phieuXuatRepository.getOrderStatisticalFollowWeek(statusOptinal);
				fullDates = List.of("Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7");
				break;
			}
			case "month": {
				results = phieuXuatRepository.getOrderStatisticalFollowMonth(statusOptinal);
				fullDates = List.of("Tuần 1", "Tuần 2", "Tuần 3", "Tuần 4", "Tuần 5");

				break;
			}
			case "quarter": {
				results = phieuXuatRepository.getOrderStatisticalFollowQuarter(statusOptinal);
				fullDates = List.of("1", "2", "3", "4");

				break;
			}
			default:
				results = phieuXuatRepository.getOrderStatisticalFollowYear(statusOptinal);
				fullDates = List.of("Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7",
						"Tháng 8",
						"Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12");
				break;
		}

		List<Integer> dataList = new ArrayList<Integer>();
		Map<String, Integer> dataMap = new HashMap<>();

		for (Object[] record : results) {
			int count = ((Number) record[1]).intValue();
			String dayOf = (String) (record[0]).toString();
			dataMap.put(dayOf, count);
		}

		for (String date : fullDates) {
			dataList.add(dataMap.getOrDefault(date, 0));
		}

		return dataList;
	}

	@Override
	public Integer getStatusOrderFollowDoughnutChart(Integer statusOptinal) {
		return phieuXuatRepository.getOrderStatisticalFollowQuarterAndDoughnutChart(statusOptinal);
	}

	@Override
	public List<Pair<String, Integer>> getTopSellingByTimeFilter(String timeFilter) {
		List<Object[]> results = phieuXuatRepository.getTopSellingProductStatistical(timeFilter);

		List<Pair<String, Integer>> dataList = new ArrayList<Pair<String, Integer>>();
		for (Object[] record : results) {
			String nameProduct = (String) record[0];
			Integer totalSold = ((Number) record[1]).intValue();
			dataList.add(Pair.of(nameProduct, totalSold));
		}

		return dataList;
	}

	@Override
	public PnPxByMonthDTO getPnPxByMonth() {
		PnPxByMonthDTO dto = new PnPxByMonthDTO();

		// Phiếu xuất
		List<Object[]> phieuXuatList = phieuXuatRepository.getTongPhieuXuatTheoThang();
		for (Object[] obj : phieuXuatList) {
			Integer month = (Integer) obj[0];
			Double total = ((Number) obj[1]).doubleValue();
			dto.getPhieuxuat().put(month, total);
		}

		// Phiếu nhập
		List<Object[]> phieuNhapList = phieuNhapRepository.getTongPhieuNhapTheoThang();
		for (Object[] obj : phieuNhapList) {
			Integer month = (Integer) obj[0];
			Double total = ((Number) obj[1]).doubleValue();
			dto.getPhieunhap().put(month, total);
		}

		return dto;
	}

	public PnPxByQuarterDTO getPnPxByQuarter() {
		PnPxByQuarterDTO dto = new PnPxByQuarterDTO();

		List<Object[]> xuatList = phieuXuatRepository.getPhieuXuatTheoQuy();
		for (Object[] obj : xuatList) {
			int quarter = ((Number) obj[0]).intValue();
			double total = ((Number) obj[1]).doubleValue();
			dto.getPhieuxuat().put(quarter, total);
		}

		List<Object[]> nhapList = phieuNhapRepository.getPhieuNhapTheoQuy();
		for (Object[] obj : nhapList) {
			int quarter = ((Number) obj[0]).intValue();
			double total = ((Number) obj[1]).doubleValue();
			dto.getPhieunhap().put(quarter, total);
		}

		return dto;
	}

	@Override
	public int getTotalItemTrash() {
		return (int) phieuXuatRepository.countBySave("disable");
	}

	@Override
	public void updateTrash(int id, String trash) {
		phieuXuatRepository.updateSaveById(id, trash);
	}

	@Override
	public List<PhieuXuatDTO> findAllByDateAndStatusAndStatusPayment(Date fromDate, Integer st, String statusPayment,
			Pageable pageable) {

		List<PhieuXuatEntity> entities = null;

		if (statusPayment != null && statusPayment.equals("null")) {
			statusPayment = "";
		} else if (statusPayment == "") {
			statusPayment = null;
		}

		if (statusPayment == "success") {
			entities = phieuXuatRepository.findOrdersSuccessByOptionalFilters(fromDate, st, pageable);
		} else {
			entities = phieuXuatRepository.findAllByOptionalFilters(fromDate, st, statusPayment, pageable);
		}

		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public int getTotalItemByDateAndStatusAndStatusPayment(Date fromDate, Integer st, String statusPayment) {

		if (statusPayment != null && statusPayment.equals("null")) {
			statusPayment = "";
		} else if (statusPayment == "") {
			statusPayment = null;
		}

		return phieuXuatRepository.countByOptionalFilters(fromDate, st, statusPayment);
	}

	@Override
	public void updateStatus(int id, Integer st) {
		phieuXuatRepository.updateStatus(id, st);
	}

	@Override
	public void updatePaymentStatus(Integer id, String paymentStatus) {
		phieuXuatRepository.updateStatusPayment(id, paymentStatus);
	}

	@Override
	public List<PhieuXuatDTO> getAllOrderByUserID(int userID) {
		KhachHangEntity khachHangEntity = new KhachHangEntity();
		khachHangEntity.setMaKhachHang(userID);

		List<PhieuXuatEntity> entities = phieuXuatRepository.findByKhachHangMua(khachHangEntity);

		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public PhieuXuatDTO getInfoShipping(Integer id) {
		List<Object[]> results = phieuXuatRepository.getInfoShip(id);

		// Tạo danh sách DTO từ kết quả
		PhieuXuatDTO dto = new PhieuXuatDTO();

		for (Object[] record : results) {
			dto.setName((String) record[0]);
			dto.setPhone((String) record[1]);
			dto.setAddress((String) record[2] + " " + record[3] + " " + record[4]);
		}
		return dto;

	}

	@Override
	public void updateStatusCancel(Integer id, String reason) {
		phieuXuatRepository.updateStatusCancle(id, reason);
	}

	@Override
	public Integer getUserIdByOrder(Integer orderId) {
		return phieuXuatRepository.getUserIdByOrder(orderId);
	}

	@Override
	public List<PhieuXuatDTO> selectAll() {
		List<PhieuXuatEntity> entities = phieuXuatRepository.findBySave("active");
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<PhieuXuatDTO> getOrdersForStatiscal() {
		List<PhieuXuatEntity> entities = phieuXuatRepository.selectOrderFollowEarlyDate();
		return entities.stream().map(this::convertToDTO).collect(Collectors.toList());
	}

	@Override
	public List<Integer> getHistoryPayemnt(Integer maKH) {
		return phieuXuatRepository.selectOrderFollowEarlyDate(maKH);
	}

	@Override
	@Transactional
	public PhieuXuatResponse requestCancelOrder(int id, String reason, String email) {
		PhieuXuatEntity order = phieuXuatRepository.findById((long) id)
				.orElseThrow(() -> new IllegalArgumentException("Không tồn tại đơn hàng với id cung cấp"));

		KhachHangEntity buyer = order.getKhachHangMua();
		if (buyer == null || buyer.getEmail() == null || !buyer.getEmail().equalsIgnoreCase(email)) {
			throw new IllegalArgumentException("Không đủ thẩm quyền để hủy đơn hàng này");
		}

		Integer currentStatus = order.getStatus();
		if (currentStatus == null) {
			throw new IllegalStateException("Trạng thái đơn hàng không hợp lệ");
		}

		if (currentStatus != 0) {
			throw new IllegalStateException("Đơn hàng đã được duyệt, không thể gửi yêu cầu hủy");
		}

		if (currentStatus == STATUS_CANCEL_REQUESTED) {
			throw new IllegalStateException("Đơn hàng này đã được gửi yêu cầu hủy trước đó");
		}

		String cleanReason = (reason != null && !reason.isBlank())
				? reason.trim()
				: "Khách hàng yêu cầu hủy đơn";

		order.setStatus(STATUS_CANCEL_REQUESTED);
		order.setFeeback(cleanReason);
		order.setUpdatedAt(new java.util.Date());

		PhieuXuatEntity saved = phieuXuatRepository.save(order);
		return phieuXuatMapper.toResponse(saved);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<PhieuXuatResponse> fetchOrderNotFinish(
			String email,
			Integer status,
			String codeCart,
			Pageable pageable) {
		if (status != null && !NOT_FINISH_STATUSES.contains(status)) {
			return Page.empty(pageable);
		}

		String normalizedCode = codeCart != null ? codeCart.trim() : null;
		return phieuXuatRepository
				.findCustomerOrdersNotFinish(email, NOT_FINISH_STATUSES, status, normalizedCode, pageable)
				.map(phieuXuatMapper::toResponse);
	}

	@Override
	@Transactional(readOnly = true)
	public Page<PhieuXuatResponse> fetchOrderFinish(
			String email,
			String codeCart,
			Pageable pageable) {
		String normalizedCode = codeCart != null ? codeCart.trim() : null;
		return phieuXuatRepository
				.findCustomerOrdersFinish(email, FINISH_STATUSES, normalizedCode, pageable)
				.map(phieuXuatMapper::toResponse);
	}

	@Override
	@Transactional(readOnly = true)
	public OrderDetailResponse findOrderDetailById(int id, String email, boolean isAdmin) {
		PhieuXuatEntity order = phieuXuatRepository.findById((long) id)
				.orElseThrow(() -> new IllegalArgumentException("Không tồn tại đơn hàng với id cung cấp"));

		KhachHangEntity buyer = order.getKhachHangMua();
		if (!isAdmin && (buyer == null || buyer.getEmail() == null || !buyer.getEmail().equalsIgnoreCase(email))) {
			throw new IllegalArgumentException("Không đủ thẩm quyền để truy cập vào order");
		}

		List<OrderDetailResponse.OrderItemDto> itemDtos = order.getPhieuxuatList() == null
				? List.of()
				: order.getPhieuxuatList().stream()
						.map((CTPhieuXuat detail) -> {
							int qty = detail.getSoLuong() != null ? detail.getSoLuong() : 0;
							BigDecimal unitPrice = detail.getDonGia() != null ? BigDecimal.valueOf(detail.getDonGia())
									: BigDecimal.ZERO;
							BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty));

							ProductVariantEntity variant = detail.getPhienBanSanPhamXuat();
							ProductEntity product = variant != null ? variant.getSanPham()
									: detail.getPhienBanSanPhamXuat().getSanPham();

							String[] images = product.getHinhAnh().split(",");

							String image = (images.length > 0 ? images[0] : "");

							return OrderDetailResponse.OrderItemDto.builder()
									.itemId(detail.getId().getMaphieuxuat())
									.productId(product != null ? product.getId() : null)
									.productName(product != null ? product.getTenSanPham() : null)
									.slug(product != null ? product.getAlias() : null)
									.thumbnail(product != null ? image : null)
									.variantId(variant != null ? variant.getMaPhienBanSP() : null)
									.rom(variant != null ? formatStorageLabel(variant.getRom().getKichThuocRom())
											: null)
									.color(variant != null ? variant.getMauSac().getTenMauSac() : null)
									.ram(variant != null ? variant.getRam().getKichThuocRam() + " GB" : null)
									.quantity(qty)
									.unitPrice(unitPrice)
									.lineTotal(lineTotal)
									.build();
						})
						.toList();

		int totalItems = itemDtos.stream()
				.mapToInt(item -> item.getQuantity() != null ? item.getQuantity() : 0)
				.sum();

		BigDecimal subtotal = itemDtos.stream()
				.map(item -> item.getLineTotal() != null ? item.getLineTotal() : BigDecimal.ZERO)
				.reduce(BigDecimal.ZERO, BigDecimal::add);

		int shippingFee = order.getFeeTransport() != null ? order.getFeeTransport() : 0;
		BigDecimal finalTotal = order.getTongTien() != null ? order.getTongTien() : BigDecimal.ZERO;

		BigDecimal rawDiscount = subtotal.add(BigDecimal.valueOf(shippingFee)).subtract(finalTotal);
		BigDecimal discountAmount = rawDiscount.max(BigDecimal.ZERO);

		ThongTinGiaoHangEntity shipping = thongTinGiaoHangRepository.findById((long) order.getCartShipping())
				.orElse(null);
		OrderDetailResponse.ShippingInfoDto shippingInfoDto = shipping == null
				? null
				: OrderDetailResponse.ShippingInfoDto.builder()
						.shippingId(shipping.getId())
						.recipientName(shipping.getHoVaTen())
						.phone(shipping.getSoDienThoai())
						.addressDetail(shipping.getStreetName())
						.district(shipping.getDistrict())
						.province(shipping.getCity())
						.fullAddress(buildFullAddress(shipping))
						.build();

		OrderDetailResponse.CustomerSummaryDto customerDto = buyer == null
				? null
				: OrderDetailResponse.CustomerSummaryDto.builder()
						.id(buyer.getMaKhachHang())
						.fullName(buyer.getHoTen())
						.email(buyer.getEmail())
						.phone(buyer.getSoDienThoai())
						.build();

		return OrderDetailResponse.builder()
				.id(order.getId())
				.codeCart(order.getCodeCart())
				.thoiGian(order.getThoiGian())
				.updatedAt(order.getUpdatedAt())
				.status(order.getStatus())
				.statusLabel(orderStatusMapping.mapOrderStatusLabel(order.getStatus()))
				.payment(order.getPayment())
				.statusPayment(order.getStatusPayment())
				.feeback(order.getFeeback())
				.note(order.getSave())
				.customer(customerDto)
				.shippingInfo(shippingInfoDto)
				.subtotal(subtotal)
				.feeTransport(shippingFee)
				.discountCode(order.getDiscountCode() != null ? String.valueOf(order.getDiscountCode()) : null)
				.discountAmount(discountAmount)
				.tongTien(finalTotal)
				.items(itemDtos)
				.totalItems(totalItems)
				.build();
	}

	private String buildFullAddress(ThongTinGiaoHangEntity shipping) {
		if (shipping == null) {
			return "";
		}
		List<String> parts = java.util.stream.Stream.of(
				shipping.getStreetName(),
				shipping.getDistrict(),
				shipping.getCity())
				.filter(s -> s != null && !s.isBlank())
				.toList();

		return String.join(", ", parts);
	}

	protected String formatStorageLabel(Number sizeGb) {
		if (sizeGb == null) {
			return null;
		}
		double gb = sizeGb.doubleValue();
		if (gb <= 0) {
			return null;
		}
		if (gb >= 1024) {
			double tb = gb / 1024.0;
			return formatDecimal(tb) + " TB";
		}
		return formatDecimal(gb) + " GB";
	}

	private String formatDecimal(double val) {
		if (Math.abs(val - Math.round(val)) < 1e-9) {
			return String.valueOf(Math.round(val));
		}
		return String.format(java.util.Locale.US, "%.1f", val);
	}
}
