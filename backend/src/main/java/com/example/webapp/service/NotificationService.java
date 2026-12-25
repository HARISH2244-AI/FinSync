package com.example.webapp.service;

import com.example.webapp.model.Notification;
import com.example.webapp.model.NotificationType;
import com.example.webapp.model.User;
import com.example.webapp.repository.NotificationRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    public void notify(User user, NotificationType type, String title, String message,
                       BigDecimal amount, String referenceId) {
        if (user == null) return;

        // Respect user notification preferences
        if ((type == NotificationType.PAYMENT_SUCCESS || type == NotificationType.PAYMENT_FAILED
                || type == NotificationType.MONEY_RECEIVED || type == NotificationType.WALLET
                || type == NotificationType.PENDING_PAYMENT) && !user.getNotifyPayments()) {
            return;
        }
        if ((type == NotificationType.SPLIT_CREATED || type == NotificationType.SPLIT_REMINDER
                || type == NotificationType.SPLIT_SETTLED) && !user.getNotifySplits()) {
            return;
        }
        if (type == NotificationType.ACCOUNT && !user.getNotifyAccount()) {
            return;
        }

        Notification n = new Notification();
        n.setUser(user);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n.setAmount(amount);
        n.setReferenceId(referenceId);
        n.setRead(false);
        notificationRepository.save(n);
    }
}
