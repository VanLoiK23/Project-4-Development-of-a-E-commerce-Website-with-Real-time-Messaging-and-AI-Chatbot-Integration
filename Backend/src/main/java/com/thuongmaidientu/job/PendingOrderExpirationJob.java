package com.thuongmaidientu.job;

import com.thuongmaidientu.entity.PhieuXuatEntity;
import com.thuongmaidientu.repository.PhieuXuatRepository;
import com.thuongmaidientu.service.PaymentService;
import com.thuongmaidientu.statusEnum.PaymentStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Date;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class PendingOrderExpirationJob {

    private final PhieuXuatRepository phieuXuatRepository;
    private final PaymentService paymentService;

    @Scheduled(fixedDelayString = "${payment.pending-expire-job-ms:60000}")
    public void cancelExpiredPendingOrders() {
        Date now = new Date();
        List<PhieuXuatEntity> expiredOrders = phieuXuatRepository.findExpiredPendingOrders(
                PaymentStatus.PENDING,
                now
        );

        if (expiredOrders.isEmpty()) {
            return;
        }

        int cancelledCount = 0;
        for (PhieuXuatEntity order : expiredOrders) {
            try {
                if (paymentService.expirePendingOrderById(order.getId(), now)) {
                    cancelledCount++;
                }
            } catch (Exception e) {
                log.error("Lỗi khi hủy đơn PENDING quá hạn id={}, codeCart={}",
                        order.getId(), order.getCodeCart(), e);
            }
        }

        if (cancelledCount > 0) {
            log.info("Đã hủy {} đơn hàng PENDING quá hạn và hoàn tồn kho.", cancelledCount);
        }
    }
}