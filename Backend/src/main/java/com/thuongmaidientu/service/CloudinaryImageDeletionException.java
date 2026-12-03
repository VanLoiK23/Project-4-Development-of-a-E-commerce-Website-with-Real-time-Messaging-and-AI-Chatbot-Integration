package com.thuongmaidientu.service;

public class CloudinaryImageDeletionException extends RuntimeException {
	public CloudinaryImageDeletionException(String message) {
		super(message);
	}

	public CloudinaryImageDeletionException(String message, Throwable cause) {
		super(message, cause);
	}
}
