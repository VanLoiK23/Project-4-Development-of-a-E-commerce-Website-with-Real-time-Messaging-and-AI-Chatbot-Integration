package com.thuongmaidientu.api.web;

import com.thuongmaidientu.dto.request.CommentProductRequest;
import com.thuongmaidientu.dto.response.CommentProductResponse;
import com.thuongmaidientu.service.CommentProductService;
import lombok.RequiredArgsConstructor;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/customer/comments")
@RequiredArgsConstructor
public class CustomerCommentController {

    private final CommentProductService commentProductService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CommentProductResponse> saveComment(
            @RequestPart("request") CommentProductRequest request,
            @RequestPart(value = "file", required = false) MultipartFile file,
            Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(commentProductService.saveComment(request, file, email));
    }

    @GetMapping("/exist")
    public ResponseEntity<CommentProductResponse> fetchExistComment(
            @RequestParam Integer orderId,
            @RequestParam Integer productVariantId,
            Authentication authentication) {
        String email = authentication.getName();
        CommentProductResponse existing = commentProductService.fetchExistComment(orderId, productVariantId, email);
        return ResponseEntity.ok(existing);
    }
}