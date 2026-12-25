package com.example.webapp.controller;

import com.example.webapp.dto.WalletRequest;
import com.example.webapp.dto.WalletResponse;
import com.example.webapp.model.*;
import com.example.webapp.repository.TransactionRepository;
import com.example.webapp.repository.WalletRepository;
import com.example.webapp.repository.WalletTransactionRepository;
import com.example.webapp.service.NotificationService;
import com.example.webapp.service.ReferenceIdGenerator;
import com.example.webapp.util.CurrentUserProvider;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/wallet")
public class WalletController {

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final TransactionRepository transactionRepository;
    private final CurrentUserProvider currentUserProvider;
    private final NotificationService notificationService;

    public WalletController(WalletRepository walletRepository,
                            WalletTransactionRepository walletTransactionRepository,
                            TransactionRepository transactionRepository,
                            CurrentUserProvider currentUserProvider,
                            NotificationService notificationService) {
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.transactionRepository = transactionRepository;
        this.currentUserProvider = currentUserProvider;
        this.notificationService = notificationService;
    }

    private Wallet getOrCreateWallet(User user) {
        return walletRepository.findByUser(user).orElseGet(() -> {
            Wallet wallet = new Wallet();
            wallet.setUser(user);
            wallet.setBalance(BigDecimal.ZERO);
            return walletRepository.save(wallet);
        });
    }

    @GetMapping
    public WalletResponse getWallet(Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        Wallet wallet = getOrCreateWallet(user);
        List<WalletTransaction> recent = walletTransactionRepository
                .findByWalletOrderByCreatedAtDesc(wallet)
                .stream().limit(20).toList();
        return new WalletResponse(wallet.getBalance(), recent);
    }

    @PostMapping("/topup")
    public ResponseEntity<WalletResponse> topup(@Valid @RequestBody WalletRequest request,
                                                Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        Wallet wallet = getOrCreateWallet(user);
        String refId = ReferenceIdGenerator.next("FSN-WLT");
        String note = (request.getNote() != null && !request.getNote().isBlank())
                ? request.getNote().trim() : "Wallet top-up (Sandbox)";

        wallet.setBalance(wallet.getBalance().add(request.getAmount()));
        walletRepository.save(wallet);

        WalletTransaction tx = new WalletTransaction();
        tx.setWallet(wallet);
        tx.setType(WalletTransactionType.CREDIT);
        tx.setAmount(request.getAmount());
        tx.setNote(note);
        walletTransactionRepository.save(tx);

        Transaction ledger = new Transaction();
        ledger.setUser(user);
        ledger.setAmount(request.getAmount());
        ledger.setType(TransactionType.INCOME);
        ledger.setCategory("Wallet Top-up");
        ledger.setDescription(note);
        ledger.setDate(LocalDate.now());
        ledger.setReferenceId(refId);
        ledger.setPaymentMethod("WALLET");
        ledger.setStatus("SUCCESS");
        ledger.setCounterparty("FinSync Wallet");
        transactionRepository.save(ledger);

        notificationService.notify(
                user, NotificationType.WALLET,
                "Money added to wallet",
                "₹" + request.getAmount().toPlainString() + " added to your FinSync Wallet (Sandbox).",
                request.getAmount(), refId
        );

        List<WalletTransaction> recent = walletTransactionRepository
                .findByWalletOrderByCreatedAtDesc(wallet).stream().limit(20).toList();

        return ResponseEntity.ok(new WalletResponse(wallet.getBalance(), recent));
    }

    @PostMapping("/withdraw")
    public ResponseEntity<?> withdraw(@Valid @RequestBody WalletRequest request,
                                      Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        Wallet wallet = getOrCreateWallet(user);
        String note = (request.getNote() != null && !request.getNote().isBlank())
                ? request.getNote().trim() : "Wallet withdrawal (Sandbox)";

        if (wallet.getBalance().compareTo(request.getAmount()) < 0) {
            notificationService.notify(
                    user, NotificationType.PAYMENT_FAILED,
                    "Wallet payment failed",
                    "Insufficient wallet balance for ₹" + request.getAmount().toPlainString() + " (" + note + ").",
                    request.getAmount(), null
            );
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Insufficient wallet balance."));
        }

        String refId = ReferenceIdGenerator.next("FSN-WLT");
        wallet.setBalance(wallet.getBalance().subtract(request.getAmount()));
        walletRepository.save(wallet);

        WalletTransaction tx = new WalletTransaction();
        tx.setWallet(wallet);
        tx.setType(WalletTransactionType.DEBIT);
        tx.setAmount(request.getAmount());
        tx.setNote(note);
        walletTransactionRepository.save(tx);

        Transaction ledger = new Transaction();
        ledger.setUser(user);
        ledger.setAmount(request.getAmount());
        ledger.setType(TransactionType.EXPENSE);
        ledger.setCategory(note.toLowerCase().contains("paid to") ? "Merchant Pay" : "Wallet Withdrawal");
        ledger.setDescription(note);
        ledger.setDate(LocalDate.now());
        ledger.setReferenceId(refId);
        ledger.setPaymentMethod("WALLET");
        ledger.setStatus("SUCCESS");
        ledger.setCounterparty("FinSync Wallet");
        transactionRepository.save(ledger);

        notificationService.notify(
                user, NotificationType.PAYMENT_SUCCESS,
                "Wallet transaction completed",
                "₹" + request.getAmount().toPlainString() + " debited — " + note,
                request.getAmount(), refId
        );

        List<WalletTransaction> recent = walletTransactionRepository
                .findByWalletOrderByCreatedAtDesc(wallet).stream().limit(20).toList();

        return ResponseEntity.ok(new WalletResponse(wallet.getBalance(), recent));
    }
}
