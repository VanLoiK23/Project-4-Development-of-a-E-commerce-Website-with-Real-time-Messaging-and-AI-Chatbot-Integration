package com.thuongmaidientu.service;

import java.net.URI;

import org.springframework.stereotype.Service;

import com.thuongmaidientu.util.CloudinaryImageValidator;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CloudinaryImageCleanupService {
	private final CloudinaryService cloudinaryService;

	public void deleteIfCloudinaryImage(String imageUrl) {
		if (imageUrl == null || imageUrl.isBlank()) {
			return;
		}

		URI uri;
		try {
			uri = URI.create(imageUrl);
		} catch (IllegalArgumentException exception) {
			return;
		}
		if (!"res.cloudinary.com".equalsIgnoreCase(uri.getHost())) {
			return;
		}
		if (!CloudinaryImageValidator.isValidUrl(imageUrl)) {
			throw new CloudinaryImageDeletionException(
					"Stored Cloudinary image URL is invalid; the record was not deleted.");
		}

		String publicId = CloudinaryImageValidator.publicIdFromUrl(imageUrl);
		if (publicId == null || publicId.isBlank()) {
			throw new CloudinaryImageDeletionException(
					"Could not determine the Cloudinary public ID; the record was not deleted.");
		}
		cloudinaryService.deleteFile(publicId);
	}
}
