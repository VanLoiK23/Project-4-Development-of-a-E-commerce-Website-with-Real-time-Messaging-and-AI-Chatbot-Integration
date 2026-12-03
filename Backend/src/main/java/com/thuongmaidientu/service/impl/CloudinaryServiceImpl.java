package com.thuongmaidientu.service.impl;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.thuongmaidientu.service.CloudinaryService;
import com.thuongmaidientu.service.CloudinaryImageDeletionException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CloudinaryServiceImpl implements CloudinaryService {
    private final Cloudinary cloudinary;

    // Upload file với public_id tùy chỉnh
    @Override 
    public String uploadFile(MultipartFile file, String tenSanPham) {
        try {
            // Đặt public_id theo tên sản phẩm
            Map uploadResult = cloudinary.uploader().upload(file.getBytes(),
                    ObjectUtils.asMap("public_id", tenSanPham, "overwrite", true) // Đặt public_id = tên sản phẩm
            );

            return uploadResult.get("secure_url").toString(); // Trả về URL ảnh trên Cloudinary
        } catch (IOException e) {
            e.printStackTrace();
            return null;
        }
    }

    @Override
    public void deleteFile(String publicId) {
        try {
            Map result = cloudinary.uploader().destroy(publicId,
                    ObjectUtils.asMap("resource_type", "image", "invalidate", true));
            Object status = result.get("result");
            if (!"ok".equals(status) && !"not found".equals(status)) {
                throw new CloudinaryImageDeletionException(
                        "Cloudinary image deletion returned an unexpected result.");
            }
        } catch (IOException exception) {
            throw new CloudinaryImageDeletionException("Cloudinary image deletion failed.", exception);
        }
    }

    // Upload nhiều file
    @Override 
    public List<String> uploadMultipleFiles(List<MultipartFile> files, List<String> tenSanPhamList) {
        List<String> urls = new ArrayList<>();
        for (int i = 0; i < files.size(); i++) {
            String url = uploadFile(files.get(i), tenSanPhamList.get(i));
            if (url != null) {
                urls.add(url);
            }
        }
        return urls;
    }
}
