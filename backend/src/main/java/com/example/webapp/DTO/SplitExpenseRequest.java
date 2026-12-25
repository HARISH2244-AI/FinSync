package com.example.webapp.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

public class SplitExpenseRequest {

    @NotBlank(message = "Description is required")
    private String description;

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
    private BigDecimal amount;

    @NotNull(message = "Paid-by member is required")
    private Long paidByMemberId;

    private String splitMode = "EQUAL"; // EQUAL | CUSTOM

    private List<Long> participantMemberIds;

    private List<SplitShareInput> shares;

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public Long getPaidByMemberId() { return paidByMemberId; }
    public void setPaidByMemberId(Long paidByMemberId) { this.paidByMemberId = paidByMemberId; }

    public String getSplitMode() { return splitMode; }
    public void setSplitMode(String splitMode) { this.splitMode = splitMode; }

    public List<Long> getParticipantMemberIds() { return participantMemberIds; }
    public void setParticipantMemberIds(List<Long> participantMemberIds) { this.participantMemberIds = participantMemberIds; }

    public List<SplitShareInput> getShares() { return shares; }
    public void setShares(List<SplitShareInput> shares) { this.shares = shares; }
}
