package com.thuongmaidientu.service;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

public interface CloudinaryService {

	String uploadFile(MultipartFile file, String tenSanPham);

	List<String> uploadMultipleFiles(List<MultipartFile> files, List<String> tenSanPhamList);

	void deleteFile(String publicId);
}
