package com.thuongmaidientu.service;

import java.util.Date;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.thuongmaidientu.dto.PhieuNhapDTO;
import com.thuongmaidientu.dto.request.ImportReceiptFilter;
import com.thuongmaidientu.dto.response.PhieuNhapResponse;

public interface PhieuNhapService {

	PhieuNhapDTO findById(int masp);

	PhieuNhapDTO save(PhieuNhapDTO pn);

	List<PhieuNhapDTO> findTrash();

	List<PhieuNhapDTO> findAll(Pageable pageable);

	int getTotalItem();
	
	int getTotalItemTrash();
		
	void updateTrash(int id,String status);
	
	List<PhieuNhapDTO> findAllByDate(Date fromDate, Pageable pageable);
	int getTotalItemByDate(Date fromDate);
	
	List<String> getImportFinancingStatisticalByTimeFilter(String timeFilter);
//	List<E>


    //
	 record WordFile(String fileName, byte[] content) {
    }

    Page<PhieuNhapResponse> getReceipts(ImportReceiptFilter filter);

    Page<PhieuNhapResponse> getArchivedReceipts(ImportReceiptFilter filter);

    PhieuNhapResponse getDetail(int id);

    PhieuNhapResponse archive(int id);

    PhieuNhapResponse restore(int id);

    WordFile exportToWord(int id);

}
