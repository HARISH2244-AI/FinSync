package com.example.webapp.dto;

import com.example.webapp.model.BankAccount;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class BankAccountResponse {
    private Long id;
    private String bankName;
    private String accountHolderName;
    private String maskedNumber;
    private String ifscCode;
    private String upiId;
    private String accountType;
    private BigDecimal balance;
    private boolean isPrimary;
    private String accentColor;
    private boolean sandboxMode = true;
    private LocalDateTime createdAt;

    public BankAccountResponse(BankAccount b) {
        this.id = b.getId();
        this.bankName = b.getBankName();
        this.accountHolderName = b.getAccountHolderName();
        this.maskedNumber = b.getMaskedNumber();
        this.ifscCode = b.getIfscCode();
        this.upiId = b.getUpiId();
        this.accountType = b.getAccountType();
        this.balance = b.getBalance();
        this.isPrimary = b.isPrimary();
        this.accentColor = b.getAccentColor();
        this.createdAt = b.getCreatedAt();
    }

    public Long getId() { return id; }
    public String getBankName() { return bankName; }
    public String getAccountHolderName() { return accountHolderName; }
    public String getMaskedNumber() { return maskedNumber; }
    public String getIfscCode() { return ifscCode; }
    public String getUpiId() { return upiId; }
    public String getAccountType() { return accountType; }
    public BigDecimal getBalance() { return balance; }
    public boolean getIsPrimary() { return isPrimary; }
    public String getAccentColor() { return accentColor; }
    public boolean isSandboxMode() { return sandboxMode; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
