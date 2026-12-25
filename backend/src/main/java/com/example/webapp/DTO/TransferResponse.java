package com.example.webapp.dto;

import com.example.webapp.model.Transfer;
import com.example.webapp.model.TransferStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class TransferResponse {
    private Long id;
    private String referenceId;
    private String direction; // SENT | RECEIVED
    private String senderName;
    private String senderIdentifier;
    private String receiverName;
    private String receiverIdentifier;
    private String receiverIfsc;
    private String fundingSource;
    private String sourceLabel;
    private String transferMode;
    private BigDecimal amount;
    private String description;
    private TransferStatus status;
    private String failureReason;
    private boolean sandboxMode;
    private LocalDateTime createdAt;

    public TransferResponse(Transfer t, Long currentUserId) {
        this.id = t.getId();
        this.referenceId = t.getReferenceId();
        boolean isSender = t.getSender() != null && t.getSender().getId().equals(currentUserId);
        this.direction = isSender ? "SENT" : "RECEIVED";
        this.senderName = t.getSender() != null ? t.getSender().getName() : "FinSync User";
        this.senderIdentifier = t.getSender() != null
                ? (t.getSender().getUpiId() != null ? t.getSender().getUpiId() : t.getSender().getEmail())
                : "";
        this.receiverName = t.getReceiverName();
        this.receiverIdentifier = t.getReceiverIdentifier();
        this.receiverIfsc = t.getReceiverIfsc();
        this.fundingSource = t.getFundingSource();
        this.sourceLabel = t.getSourceLabel();
        this.transferMode = t.getTransferMode();
        this.amount = t.getAmount();
        this.description = t.getDescription();
        this.status = t.getStatus();
        this.failureReason = t.getFailureReason();
        this.sandboxMode = t.isSandboxMode();
        this.createdAt = t.getCreatedAt();
    }

    public Long getId() { return id; }
    public String getReferenceId() { return referenceId; }
    public String getDirection() { return direction; }
    public String getSenderName() { return senderName; }
    public String getSenderIdentifier() { return senderIdentifier; }
    public String getReceiverName() { return receiverName; }
    public String getReceiverIdentifier() { return receiverIdentifier; }
    public String getReceiverIfsc() { return receiverIfsc; }
    public String getFundingSource() { return fundingSource; }
    public String getSourceLabel() { return sourceLabel; }
    public String getTransferMode() { return transferMode; }
    public BigDecimal getAmount() { return amount; }
    public String getDescription() { return description; }
    public TransferStatus getStatus() { return status; }
    public String getFailureReason() { return failureReason; }
    public boolean isSandboxMode() { return sandboxMode; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
