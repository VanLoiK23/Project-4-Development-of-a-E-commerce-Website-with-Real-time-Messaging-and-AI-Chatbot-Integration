package com.thuongmaidientu.util;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class CloudinaryImageValidatorTest {
	@Test
	void acceptsSupportedImageSignaturesAndRejectsOtherContent() {
		assertTrue(CloudinaryImageValidator.isSupportedImage(new byte[] {
				(byte) 0xFF, (byte) 0xD8, (byte) 0xFF
		}));
		assertTrue(CloudinaryImageValidator.isSupportedImage(new byte[] {
				(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
		}));
		assertTrue(CloudinaryImageValidator.isSupportedImage(new byte[] {
				'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'
		}));
		assertFalse(CloudinaryImageValidator.isSupportedImage(new byte[] {
				'<', 's', 'v', 'g', '>'
		}));
		assertFalse(CloudinaryImageValidator.isSupportedImage(new byte[0]));
	}

	@Test
	void onlyAcceptsSecureCloudinaryImageUrls() {
		assertTrue(CloudinaryImageValidator.isValidUrl(
				"https://res.cloudinary.com/demo/image/upload/v123/example.jpg"));
		assertFalse(CloudinaryImageValidator.isValidUrl(
				"https://example.com/image/upload/example.jpg"));
		assertFalse(CloudinaryImageValidator.isValidUrl(
				"http://res.cloudinary.com/demo/image/upload/example.jpg"));
		assertFalse(CloudinaryImageValidator.isValidUrl(
				"https://res.cloudinary.com.evil.example/demo/image/upload/example.jpg"));
	}

	@Test
	void extractsPublicIdAfterCloudinaryVersionAndTransformations() {
		assertEquals("admin/slide-1", CloudinaryImageValidator.publicIdFromUrl(
				"https://res.cloudinary.com/demo/image/upload/v123/admin/slide-1.jpg"));
		assertEquals("brands/logo", CloudinaryImageValidator.publicIdFromUrl(
				"https://res.cloudinary.com/demo/image/upload/c_fill,w_300/v456/brands/logo.png"));
		assertEquals(null, CloudinaryImageValidator.publicIdFromUrl(
				"https://res.cloudinary.com/demo/image/upload/brands/logo.png"));
	}
}
