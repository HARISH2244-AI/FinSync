package com.example.webapp.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class DashboardSummary {

    private BigDecimal totalIncome;
    private BigDecimal totalExpense;
    private BigDecimal balance;
    private BigDecimal walletBalance;
    private BigDecimal totalBankBalance;
    private BigDecimal totalSent;
    private BigDecimal totalReceived;
    private BigDecimal monthlySpending;
    private BigDecimal monthlyIncome;
    private BigDecimal pendingSplitsTotal;
    private long unreadNotifications;
    private List<TransactionResponse> recentTransactions;
    private List<TransferResponse> recentTransfers;
    private List<Map<String, Object>> monthlyTrend;
    private List<Map<String, Object>> categoryBreakdown;
    private BankAccountResponse primaryBankAccount;

    public DashboardSummary(
            BigDecimal totalIncome,
            BigDecimal totalExpense,
            BigDecimal balance,
            BigDecimal walletBalance,
            BigDecimal totalBankBalance,
            BigDecimal totalSent,
            BigDecimal totalReceived,
            BigDecimal monthlySpending,
            BigDecimal monthlyIncome,
            BigDecimal pendingSplitsTotal,
            long unreadNotifications,
            List<TransactionResponse> recentTransactions,
            List<TransferResponse> recentTransfers,
            List<Map<String, Object>> monthlyTrend,
            List<Map<String, Object>> categoryBreakdown,
            BankAccountResponse primaryBankAccount) {
        this.totalIncome = totalIncome;
        this.totalExpense = totalExpense;
        this.balance = balance;
        this.walletBalance = walletBalance;
        this.totalBankBalance = totalBankBalance;
        this.totalSent = totalSent;
        this.totalReceived = totalReceived;
        this.monthlySpending = monthlySpending;
        this.monthlyIncome = monthlyIncome;
        this.pendingSplitsTotal = pendingSplitsTotal;
        this.unreadNotifications = unreadNotifications;
        this.recentTransactions = recentTransactions;
        this.recentTransfers = recentTransfers;
        this.monthlyTrend = monthlyTrend;
        this.categoryBreakdown = categoryBreakdown;
        this.primaryBankAccount = primaryBankAccount;
    }

    public BigDecimal getTotalIncome() { return totalIncome; }
    public BigDecimal getTotalExpense() { return totalExpense; }
    public BigDecimal getBalance() { return balance; }
    public BigDecimal getWalletBalance() { return walletBalance; }
    public BigDecimal getTotalBankBalance() { return totalBankBalance; }
    public BigDecimal getTotalSent() { return totalSent; }
    public BigDecimal getTotalReceived() { return totalReceived; }
    public BigDecimal getMonthlySpending() { return monthlySpending; }
    public BigDecimal getMonthlyIncome() { return monthlyIncome; }
    public BigDecimal getPendingSplitsTotal() { return pendingSplitsTotal; }
    public long getUnreadNotifications() { return unreadNotifications; }
    public List<TransactionResponse> getRecentTransactions() { return recentTransactions; }
    public List<TransferResponse> getRecentTransfers() { return recentTransfers; }
    public List<Map<String, Object>> getMonthlyTrend() { return monthlyTrend; }
    public List<Map<String, Object>> getCategoryBreakdown() { return categoryBreakdown; }
    public BankAccountResponse getPrimaryBankAccount() { return primaryBankAccount; }
}
