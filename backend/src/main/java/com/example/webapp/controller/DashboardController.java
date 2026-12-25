package com.example.webapp.controller;

import com.example.webapp.dto.BankAccountResponse;
import com.example.webapp.dto.DashboardSummary;
import com.example.webapp.dto.TransactionResponse;
import com.example.webapp.dto.TransferResponse;
import com.example.webapp.model.*;
import com.example.webapp.repository.*;
import com.example.webapp.util.CurrentUserProvider;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final TransactionRepository transactionRepository;
    private final WalletRepository walletRepository;
    private final BankAccountRepository bankAccountRepository;
    private final TransferRepository transferRepository;
    private final NotificationRepository notificationRepository;
    private final SplitGroupRepository splitGroupRepository;
    private final SplitExpenseRepository splitExpenseRepository;
    private final CurrentUserProvider currentUserProvider;

    public DashboardController(TransactionRepository transactionRepository,
                               WalletRepository walletRepository,
                               BankAccountRepository bankAccountRepository,
                               TransferRepository transferRepository,
                               NotificationRepository notificationRepository,
                               SplitGroupRepository splitGroupRepository,
                               SplitExpenseRepository splitExpenseRepository,
                               CurrentUserProvider currentUserProvider) {
        this.transactionRepository = transactionRepository;
        this.walletRepository = walletRepository;
        this.bankAccountRepository = bankAccountRepository;
        this.transferRepository = transferRepository;
        this.notificationRepository = notificationRepository;
        this.splitGroupRepository = splitGroupRepository;
        this.splitExpenseRepository = splitExpenseRepository;
        this.currentUserProvider = currentUserProvider;
    }

    @GetMapping("/summary")
    public DashboardSummary getSummary(Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);

        List<Transaction> allTx = transactionRepository.findByUserOrderByDateDescCreatedAtDesc(user);
        List<Transaction> successfulTx = allTx.stream()
                .filter(t -> !"FAILED".equalsIgnoreCase(t.getStatus()))
                .toList();

        BigDecimal totalIncome = successfulTx.stream()
                .filter(t -> t.getType() == TransactionType.INCOME)
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalExpense = successfulTx.stream()
                .filter(t -> t.getType() == TransactionType.EXPENSE)
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal netBalance = totalIncome.subtract(totalExpense);

        BigDecimal walletBalance = walletRepository.findByUser(user)
                .map(Wallet::getBalance)
                .orElse(BigDecimal.ZERO);

        List<BankAccount> banks = bankAccountRepository.findByUserOrderByIsPrimaryDescCreatedAtAsc(user);
        BigDecimal totalBankBalance = banks.stream()
                .map(BankAccount::getBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BankAccountResponse primaryBank = banks.isEmpty() ? null : new BankAccountResponse(banks.get(0));

        List<Transfer> involvedTransfers = transferRepository.findByUserInvolved(user);
        BigDecimal totalSentTransfers = involvedTransfers.stream()
                .filter(t -> t.getStatus() == TransferStatus.SUCCESS && t.getSender().getId().equals(user.getId()))
                .map(Transfer::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalReceivedTransfers = involvedTransfers.stream()
                .filter(t -> t.getStatus() == TransferStatus.SUCCESS && t.getReceiverUser() != null && t.getReceiverUser().getId().equals(user.getId()))
                .map(Transfer::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Combine ledger with transfers clearly: show total money sent/received using ledger when larger
        BigDecimal totalSent = totalExpense.max(totalSentTransfers);
        BigDecimal totalReceived = totalIncome.max(totalReceivedTransfers);

        YearMonth currentYm = YearMonth.now();
        LocalDate monthStart = currentYm.atDay(1);
        LocalDate monthEnd = currentYm.atEndOfMonth();

        BigDecimal monthlySpending = successfulTx.stream()
                .filter(t -> t.getType() == TransactionType.EXPENSE)
                .filter(t -> !t.getDate().isBefore(monthStart) && !t.getDate().isAfter(monthEnd))
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal monthlyIncome = successfulTx.stream()
                .filter(t -> t.getType() == TransactionType.INCOME)
                .filter(t -> !t.getDate().isBefore(monthStart) && !t.getDate().isAfter(monthEnd))
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Last 6 months trend
        List<Map<String, Object>> monthlyTrend = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = currentYm.minusMonths(i);
            LocalDate start = ym.atDay(1);
            LocalDate end = ym.atEndOfMonth();
            BigDecimal inc = successfulTx.stream()
                    .filter(t -> t.getType() == TransactionType.INCOME && !t.getDate().isBefore(start) && !t.getDate().isAfter(end))
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal exp = successfulTx.stream()
                    .filter(t -> t.getType() == TransactionType.EXPENSE && !t.getDate().isBefore(start) && !t.getDate().isAfter(end))
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            Map<String, Object> point = new LinkedHashMap<>();
            point.put("month", ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
            point.put("income", inc);
            point.put("expense", exp);
            monthlyTrend.add(point);
        }

        // Category breakdown this month
        Map<String, BigDecimal> catTotals = new LinkedHashMap<>();
        successfulTx.stream()
                .filter(t -> t.getType() == TransactionType.EXPENSE && !t.getDate().isBefore(monthStart) && !t.getDate().isAfter(monthEnd))
                .forEach(t -> catTotals.merge(t.getCategory(), t.getAmount(), BigDecimal::add));

        List<Map<String, Object>> categoryBreakdown = catTotals.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("category", e.getKey());
                    m.put("amount", e.getValue());
                    return m;
                })
                .toList();

        // Pending splits total
        BigDecimal pendingSplitsTotal = BigDecimal.ZERO;
        for (SplitGroup group : splitGroupRepository.findByOwner(user)) {
            for (SplitExpense exp : splitExpenseRepository.findByGroupOrderByCreatedAtDesc(group)) {
                for (SplitShare share : exp.getShares()) {
                    boolean isPayer = share.getMember().getId().equals(exp.getPaidBy().getId());
                    if (!share.getPaid() && !isPayer) {
                        pendingSplitsTotal = pendingSplitsTotal.add(share.getShareAmount());
                    }
                }
            }
        }

        long unreadNotifications = notificationRepository.countByUserAndIsReadFalse(user);

        List<TransactionResponse> recentTx = allTx.stream()
                .limit(6)
                .map(TransactionResponse::new)
                .toList();

        List<TransferResponse> recentTransfers = involvedTransfers.stream()
                .limit(5)
                .map(t -> new TransferResponse(t, user.getId()))
                .toList();

        return new DashboardSummary(
                totalIncome, totalExpense, netBalance,
                walletBalance, totalBankBalance,
                totalSent, totalReceived,
                monthlySpending, monthlyIncome,
                pendingSplitsTotal, unreadNotifications,
                recentTx, recentTransfers,
                monthlyTrend, categoryBreakdown,
                primaryBank
        );
    }
}
