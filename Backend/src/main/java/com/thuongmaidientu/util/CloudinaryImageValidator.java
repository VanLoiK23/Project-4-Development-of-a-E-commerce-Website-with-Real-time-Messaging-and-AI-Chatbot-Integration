package com.thuongmaidientu.util;

import java.net.URI;
import java.util.Arrays;
import java.util.regex.Pattern;

public final class CloudinaryImageValidator {
	private static final Pattern CLOUDINARY_VERSION = Pattern.compile("v[0-9]+");
	private static final Pattern IMAGE_EXTENSION = Pattern.compile("(?i)\\.(jpg|jpeg|png|gif|webp)$");

	private CloudinaryImageValidator() {
	}

	public static boolean isValidUrl(String value) {
		if (value == null || value.isBlank() || value.length() > 255) {
			return false;
		}
		try {
			URI uri = URI.create(value);
			return "https".equalsIgnoreCase(uri.getScheme())
					&& "res.cloudinary.com".equalsIgnoreCase(uri.getHost())
					&& uri.getUserInfo() == null
					&& uri.getPort() == -1
					&& uri.getPath() != null
					&& uri.getPath().matches("/[^/]+/image/upload/.+");
		} catch (IllegalArgumentException exception) {
			return false;
		}
	}

	public static boolean isSupportedImage(byte[] bytes) {
		if (bytes == null) {
			return false;
		}
		return isJpeg(bytes) || isPng(bytes) || isGif(bytes) || isWebp(bytes);
	}

	public static String publicIdFromUrl(String value) {
		if (!isValidUrl(value)) {
			return null;
		}
		String path = URI.create(value).getPath();
		String uploadMarker = "/image/upload/";
		String[] segments = path.substring(path.indexOf(uploadMarker) + uploadMarker.length()).split("/");
		for (int index = 0; index < segments.length; index++) {
			if (CLOUDINARY_VERSION.matcher(segments[index]).matches() && index + 1 < segments.length) {
				String publicId = String.join("/", Arrays.copyOfRange(segments, index + 1, segments.length));
				return IMAGE_EXTENSION.matcher(publicId).replaceFirst("");
			}
		}
		return null;
	}

	private static boolean isJpeg(byte[] bytes) {
		return bytes.length >= 3
				&& unsigned(bytes[0]) == 0xFF
				&& unsigned(bytes[1]) == 0xD8
				&& unsigned(bytes[2]) == 0xFF;
	}

	private static boolean isPng(byte[] bytes) {
		byte[] signature = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
		if (bytes.length < signature.length) {
			return false;
		}
		for (int index = 0; index < signature.length; index++) {
			if (bytes[index] != signature[index]) {
				return false;
			}
		}
		return true;
	}

	private static boolean isGif(byte[] bytes) {
		return bytes.length >= 6
				&& bytes[0] == 'G' && bytes[1] == 'I' && bytes[2] == 'F'
				&& bytes[3] == '8' && (bytes[4] == '7' || bytes[4] == '9')
				&& bytes[5] == 'a';
	}

	private static boolean isWebp(byte[] bytes) {
		return bytes.length >= 12
				&& bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
				&& bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
	}

	private static int unsigned(byte value) {
		return value & 0xFF;
	}
}
