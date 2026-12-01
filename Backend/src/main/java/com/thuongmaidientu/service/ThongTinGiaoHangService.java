package com.thuongmaidientu.service;

import java.util.List;

import com.thuongmaidientu.dto.ThongTinGiaoHangDTO;
import com.thuongmaidientu.dto.response.ThongTinGiaoHangResponse;

public interface ThongTinGiaoHangService {

	List<ThongTinGiaoHangDTO> getAllByIdkh(Integer idkh);
	
	ThongTinGiaoHangDTO insertAddress(ThongTinGiaoHangDTO address);
		
	boolean deleteAddress(Integer id);
	
	ThongTinGiaoHangDTO findById(Integer id);

	ThongTinGiaoHangResponse findInfoByEmail(String email);
}
