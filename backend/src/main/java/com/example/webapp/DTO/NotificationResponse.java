package com.example.webapp.dto;

import com.example.webapp.model.Notification;
import com.example.webapp.model.NotificationType;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class NotificationResponse {
    private Long id;
    private NotificationType type;
    private String title;
    private String message;
    private BigDecimal amount;
    private String referenceId;
    private boolean isRead;
    private LocalDateTime createdAt;

    public NotificationResponse(Notification n) {
        this.id = n.getId();
        this.type = n.getType();
        this.title = n.getTitle();
        this.message = n.getMessage();
        this.amount = n.getAmount();
        this.referenceId = n.getReferenceId();
        this.isRead = n.isRead();
        this.createdAt = n.getCreatedAt();
    }

    public Long getId() { return id; }
    public NotificationType getType() { return type; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public BigDecimal getAmount() { return amount; }
    public String getReferenceId() { return referenceId; }
    public boolean getIsRead() { return isRead; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
