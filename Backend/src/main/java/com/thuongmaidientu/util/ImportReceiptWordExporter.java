package com.thuongmaidientu.util;

import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import com.thuongmaidientu.dto.response.CTPhieuNhapResponse;
import com.thuongmaidientu.dto.response.PhieuNhapResponse;

@Component
public class ImportReceiptWordExporter {

    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    public byte[] build(PhieuNhapResponse d) {
        NumberFormat money = NumberFormat.getInstance(Locale.of("vi", "VN"));
        StringBuilder sb = new StringBuilder(4096);

        sb.append("<html xmlns:o='urn:schemas-microsoft-com:office:office' ")
                .append("xmlns:w='urn:schemas-microsoft-com:office:word' ")
                .append("xmlns='http://www.w3.org/TR/REC-html40'>")
                .append("<head><meta charset='UTF-8'><style>")
                .append("body { font-family: 'Times New Roman'; }")
                .append("div, p, td { font-size: 20px; } th { font-size: 24px; font-weight: bold; }")
                .append("</style></head><body>");

        sb.append("<table style='width: 100%; margin: 0px 50px;'><tr>")
                .append("<td><strong>Thế giới di động</strong></td>")
                .append("<td style='text-align: right;'><strong>Thời gian in phiếu:</strong> ")
                .append(fmt(new Date())).append("</td></tr></table><br><br>");

        sb.append("<h2 style='text-align:center;'>THÔNG TIN PHIẾU NHẬP</h2>");

        sb.append("<div style='margin-left:50px;'>");
        line(sb, "Mã phiếu", "PN-" + d.getId());
        line(sb, "Nhà cung cấp", nvl(d.getTenNhaCungCap()) + " - " + nvl(d.getDiaChiNhaCungCap()));
        line(sb, "Người thực hiện", nvl(d.getTenNguoiTaoPhieu()) + " - Mã NV: " + nvl(d.getNguoiTaoPhieuNhap()));
        line(sb, "Thời gian nhập", fmt(d.getThoiGian()));
        sb.append("</div>");

        sb.append("<table border='1' style='width:100%; margin: 30px 50px; text-align:center;'>")
                .append("<tr><th>Tên sản phẩm</th><th>Phiên bản</th><th>Giá nhập</th>")
                .append("<th>Số lượng</th><th>Tổng tiền</th></tr>");
        List<CTPhieuNhapResponse> items = d.getItems() == null ? List.of() : d.getItems();
        for (CTPhieuNhapResponse it : items) {
            sb.append("<tr><td>").append(esc(it.getTenSanPham())).append("</td>")
                    .append("<td>").append(esc(it.getPhienBan())).append("</td>")
                    .append("<td>").append(money.format(it.getDonGia() == null ? 0 : it.getDonGia())).append(" ₫</td>")
                    .append("<td>").append(it.getSoLuong() == null ? 0 : it.getSoLuong()).append("</td>")
                    .append("<td>").append(money.format(it.getThanhTien() == null ? 0L : it.getThanhTien()))
                    .append(" ₫</td></tr>");
            if (it.getImeis() != null && !it.getImeis().isEmpty()) {
                String imeis = it.getImeis().stream().map(String::valueOf).collect(Collectors.joining(", "));
                sb.append("<tr><td colspan='5' style='text-align:left; font-size:16px;'><strong>IMEI:</strong> ")
                        .append(esc(imeis)).append("</td></tr>");
            }
        }
        sb.append("</table>");

        sb.append("<p style='margin-left:50px; font-size:24px;'><strong>Thành tiền: ")
                .append("<span style='color:red;font-size: 28px;'>")
                .append(money.format(d.getTongTien() == null ? 0 : d.getTongTien()))
                .append(" ₫  </span></strong></p>");

        sb.append("<table style='width:100%; margin: 50px auto 0 auto; text-align:center;'><tr>");
        for (String role : new String[] { "Người lập phiếu", "Nhân viên nhận", "Nhà cung cấp" }) {
            sb.append("<td><strong>").append(role).append("</strong><br/>")
                    .append("<span style='font-size: 12px;'>(Ký và ghi rõ họ tên)</span></td>");
        }
        sb.append("</tr></table></body></html>");

        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private void line(StringBuilder sb, String label, String value) {
        sb.append("<p><strong>").append(label).append(":</strong> ").append(esc(value)).append("</p>");
    }

    private String fmt(Date d) {
        return d == null ? "" : DATE_TIME.format(ZonedDateTime.ofInstant(d.toInstant(), DateRangeUtil.VN_ZONE));
    }

    private String nvl(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    private String esc(String s) {
        return s == null ? "" : HtmlUtils.htmlEscape(s, "UTF-8");
    }
}