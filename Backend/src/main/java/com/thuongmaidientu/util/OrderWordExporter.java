package com.thuongmaidientu.util;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;

import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import com.thuongmaidientu.dto.response.OrderDetailResponse;

@Component
public class OrderWordExporter {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    public byte[] build(OrderDetailResponse d, String printedBy) {
        NumberFormat money = NumberFormat.getInstance(Locale.of("vi", "VN"));
        StringBuilder sb = new StringBuilder(4096);

        sb.append("<html xmlns:o='urn:schemas-microsoft-com:office:office' ")
                .append("xmlns:w='urn:schemas-microsoft-com:office:word' ")
                .append("xmlns='http://www.w3.org/TR/REC-html40'>")
                .append("<head><meta charset='UTF-8'><style>")
                .append("body { font-family: 'Times New Roman'; }")
                .append("div, p, td { font-size: 20px; } th { font-size: 24px; font-weight: bold; }")
                .append("</style></head><body>");

        // Tiêu đề
        sb.append("<table style='width: 100%; margin: 0px 50px;'><tr>")
                .append("<td><strong>Thế giới di động</strong></td>")
                .append("<td style='text-align: right;'><strong>Thời gian in phiếu:</strong> ")
                .append(fmt(new Date())).append("</td></tr></table><br><br>");

        sb.append("<h2 style='text-align:center;'>THÔNG TIN PHIẾU XUẤT</h2>");

        // Thông tin chung
        OrderDetailResponse.CustomerSummaryDto c = d.getCustomer();
        OrderDetailResponse.ShippingInfoDto s = d.getShippingInfo();
        sb.append("<div style='margin-left:50px;'>");
        line(sb, "Mã phiếu", "PX-" + d.getId() + " (" + nvl(d.getCodeCart()) + ")");
        line(sb, "Khách hàng", c != null ? nvl(c.getFullName()) : "");
        if (s != null) {
            line(sb, "Người nhận", nvl(s.getRecipientName()) + " - " + nvl(s.getPhone()));
            line(sb, "Địa chỉ giao hàng", nvl(s.getFullAddress()));
        }
        line(sb, "Thanh toán",
                nvl(d.getPayment()) + (d.getStatusPayment() != null ? " - " + d.getStatusPayment() : ""));
        line(sb, "Trạng thái", nvl(d.getStatusLabel()));
        line(sb, "Nhân viên in phiếu", nvl(printedBy));
        line(sb, "Thời gian xuất", fmt(d.getThoiGian()));
        sb.append("</div>");

        // Bảng sản phẩm
        sb.append("<table border='1' style='width:100%; margin: 30px 50px; text-align:center; white-space: nowrap;'>")
                .append("<tr><th>Tên sản phẩm</th><th>Phiên bản</th><th>Giá</th><th>Số lượng</th><th>Tổng tiền</th></tr>");
        List<OrderDetailResponse.OrderItemDto> items = d.getItems() == null ? List.of() : d.getItems();
        for (OrderDetailResponse.OrderItemDto it : items) {
            String version = Stream.of(it.getRam(), it.getRom(), it.getColor())
                    .filter(v -> v != null && !v.isBlank())
                    .reduce((a, b) -> a + " - " + b).orElse("");
            sb.append("<tr><td>").append(esc(it.getProductName())).append("</td>")
                    .append("<td>").append(esc(version)).append("</td>")
                    .append("<td>").append(vnd(money, it.getUnitPrice())).append("</td>")
                    .append("<td>").append(it.getQuantity() != null ? it.getQuantity() : 0).append("</td>")
                    .append("<td>").append(vnd(money, it.getLineTotal())).append("</td></tr>");
        }
        sb.append("</table>");

        // Tổng kết
        sb.append("<div style='margin-left:50px;'>");
        line(sb, "Tạm tính", vnd(money, d.getSubtotal()));
        line(sb, "Phí vận chuyển",
                vnd(money, BigDecimal.valueOf(d.getFeeTransport() != null ? d.getFeeTransport() : 0)));
        if (d.getDiscountAmount() != null && d.getDiscountAmount().signum() > 0) {
            line(sb, "Giảm giá", "- " + vnd(money, d.getDiscountAmount()));
        }
        sb.append("</div>");
        sb.append("<p style='margin-left:50px; font-size:24px;'><strong>Thành tiền: ")
                .append("<span style='color:red;font-size: 28px;'>").append(vnd(money, d.getTongTien()))
                .append("  </span></strong></p>");

        // Chữ ký
        sb.append("<table style='width:100%; margin: 50px auto 0 auto; text-align:center;'><tr>");
        for (String role : new String[] { "Người chủ quyền công ty", "Người lập phiếu", "Khách hàng" }) {
            sb.append("<td><strong>").append(role).append("</strong><br/>")
                    .append("<span style='font-size: 12px;'>(Ký và ghi rõ họ tên)</span></td>");
        }
        sb.append("</tr></table></body></html>");

        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private void line(StringBuilder sb, String label, String value) {
        sb.append("<p><strong>").append(label).append(":</strong> ").append(esc(value)).append("</p>");
    }

    private String vnd(NumberFormat nf, BigDecimal v) {
        return nf.format(v != null ? v : BigDecimal.ZERO) + " ₫";
    }

    private String fmt(Date d) {
        return d == null ? "" : DATE_TIME.format(ZonedDateTime.ofInstant(d.toInstant(), VN_ZONE));
    }

    private String nvl(String s) {
        return s == null ? "" : s;
    }

    /**
     * Dữ liệu người dùng nhập (tên, địa chỉ…) phải escape trước khi nhúng vào HTML.
     */
    private String esc(String s) {
        return s == null ? "" : HtmlUtils.htmlEscape(s, "UTF-8");
    }
}
