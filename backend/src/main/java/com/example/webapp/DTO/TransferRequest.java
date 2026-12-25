package com.example.webapp.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class TransferRequest {

    private Long sourceBankAccountId;

    private String fundingSource = "BANK"; // BANK | WALLET

    private String transferMode = "UPI"; // UPI | MOBILE | BANK_ACCOUNT | P2P_SEND | QR_PAY | SPLIT_SETTLEMENT

    @NotBlank(message = "Receiver name is required")
    private String receiverName;

    @NotBlank(message = "Receiver mobile number, UPI ID, or account number is required")
    private String receiverIdentifier;

    private String receiverIfsc;

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "1.00", message = "Minimum transfer amount is ₹1.00")
    private BigDecimal amount;

    private String description;

    public Long getSourceBankAccountId() { return sourceBankAccountId; }
    public void setSourceBankAccountId(Long sourceBankAccountId) { this.sourceBankAccountId = sourceBankAccountId; }

    public String getFundingSource() { return fundingSource; }
    public void setFundingSource(String fundingSource) { this.fundingSource = fundingSource; }

    public String getTransferMode() { return transferMode; }
    public void setTransferMode(String transferMode) { this.transferMode = transferMode; }

    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String receiverName) { this.receiverName = receiverName; }

    public String getReceiverIdentifier() { return receiverIdentifier; }
    public void setReceiverIdentifier(String receiverIdentifier) { this.receiverIdentifier = receiverIdentifier; }

    public String getReceiverIfsc() { return receiverIfsc; }
    public void setReceiverIfsc(String receiverIfsc) { this.receiverIfsc = receiverIfsc; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
