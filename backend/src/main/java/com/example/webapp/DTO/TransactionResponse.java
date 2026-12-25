package com.example.webapp.dto;

import com.example.webapp.model.Transaction;
import com.example.webapp.model.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class TransactionResponse {

    private Long id;
    private BigDecimal amount;
    private TransactionType type;
    private String category;
    private String description;
    private LocalDate date;
    private String referenceId;
    private String paymentMethod;
    private String status;
    private String counterparty;
    private LocalDateTime createdAt;

    public TransactionResponse(Transaction t) {
        this.id = t.getId();
        this.amount = t.getAmount();
        this.type = t.getType();
        this.category = t.getCategory();
        this.description = t.getDescription();
        this.date = t.getDate();
        this.referenceId = t.getReferenceId() != null ? t.getReferenceId() : "FSN-TX-" + t.getId();
        this.paymentMethod = t.getPaymentMethod();
        this.status = t.getStatus();
        this.counterparty = t.getCounterparty();
        this.createdAt = t.getCreatedAt();
    }

    public Long getId() { return id; }
    public BigDecimal getAmount() { return amount; }
    public TransactionType getType() { return type; }
    public String getCategory() { return category; }
    public String getDescription() { return description; }
    public LocalDate getDate() { return date; }
    public String getReferenceId() { return referenceId; }
    public String getPaymentMethod() { return paymentMethod; }
    public String getStatus() { return status; }
    public String getCounterparty() { return counterparty; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
