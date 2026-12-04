package com.thuongmaidientu.api.admin;

import java.nio.charset.StandardCharsets;

import org.springframework.data.web.PagedModel;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.thuongmaidientu.dto.request.ImportReceiptFilter;
import com.thuongmaidientu.dto.response.PhieuNhapResponse;
import com.thuongmaidientu.service.PhieuNhapService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/import-receipts")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class ImportReceiptController {
    private final PhieuNhapService service;

    @GetMapping
    public ResponseEntity<PagedModel<PhieuNhapResponse>> getReceipts(@ModelAttribute ImportReceiptFilter filter) {
        return ResponseEntity.ok(new PagedModel<>(service.getReceipts(filter)));
    }

    @GetMapping("/archived")
    public ResponseEntity<PagedModel<PhieuNhapResponse>> getArchived(@ModelAttribute ImportReceiptFilter filter) {
        return ResponseEntity.ok(new PagedModel<>(service.getArchivedReceipts(filter)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PhieuNhapResponse> getDetail(@PathVariable int id) {
        return ResponseEntity.ok(service.getDetail(id));
    }

    @PatchMapping("/{id}/archive")
    public ResponseEntity<PhieuNhapResponse> archive(@PathVariable int id) {
        return ResponseEntity.ok(service.archive(id));
    }

    @PatchMapping("/{id}/restore")
    public ResponseEntity<PhieuNhapResponse> restore(@PathVariable int id) {
        return ResponseEntity.ok(service.restore(id));
    }

    @GetMapping("/{id}/export")
    public ResponseEntity<byte[]> export(@PathVariable int id) {
        PhieuNhapService.WordFile file = service.exportToWord(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(file.fileName(), StandardCharsets.UTF_8).build()
                                .toString())
                .contentType(MediaType.parseMediaType("application/msword"))
                .contentLength(file.content().length)
                .body(file.content());
    }
}
