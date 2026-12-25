package com.example.webapp.controller;

import com.example.webapp.dto.TransferRequest;
import com.example.webapp.dto.TransferResponse;
import com.example.webapp.model.*;
import com.example.webapp.repository.*;
import com.example.webapp.service.NotificationService;
import com.example.webapp.service.ReferenceIdGenerator;
import com.example.webapp.util.CurrentUserProvider;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/transfers")
public class TransferController {

    private final TransferRepository transferRepository;
    private final BankAccountRepository bankAccountRepository;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final CurrentUserProvider currentUserProvider;
    private final NotificationService notificationService;

    public TransferController(TransferRepository transferRepository,
                              BankAccountRepository bankAccountRepository,
                              WalletRepository walletRepository,
                              WalletTransactionRepository walletTransactionRepository,
                              TransactionRepository transactionRepository,
                              UserRepository userRepository,
                              CurrentUserProvider currentUserProvider,
                              NotificationService notificationService) {
        this.transferRepository = transferRepository;
        this.bankAccountRepository = bankAccountRepository;
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
        this.currentUserProvider = currentUserProvider;
        this.notificationService = notificationService;
    }

    private Wallet getOrCreateWallet(User user) {
        return walletRepository.findByUser(user).orElseGet(() -> {
            Wallet w = new Wallet();
            w.setUser(user);
            w.setBalance(BigDecimal.ZERO);
            return walletRepository.save(w);
        });
    }

    private Optional<User> findReceiverUser(String identifier) {
        if (identifier == null || identifier.isBlank()) return Optional.empty();
        String trimmed = identifier.trim();
        Optional<User> byUpi = userRepository.findByUpiIdIgnoreCase(trimmed);
        if (byUpi.isPresent()) return byUpi;
        Optional<User> byEmail = userRepository.findByEmailIgnoreCase(trimmed);
        if (byEmail.isPresent()) return byEmail;
        String mobile = ReferenceIdGenerator.normalizeMobile(trimmed);
        if (mobile != null && mobile.length() == 10) {
            return userRepository.findByMobileNumber(mobile);
        }
        return Optional.empty();
    }

    @GetMapping
    public List<TransferResponse> getHistory(Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return transferRepository.findByUserInvolved(user)
                .stream()
                .map(t -> new TransferResponse(t, user.getId()))
                .toList();
    }

    @GetMapping("/{referenceId}")
    public ResponseEntity<TransferResponse> getByReference(@PathVariable String referenceId,
                                                           Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return transferRepository.findByReferenceId(referenceId)
                .filter(t -> t.getSender().getId().equals(user.getId())
                        || (t.getReceiverUser() != null && t.getReceiverUser().getId().equals(user.getId())))
                .map(t -> ResponseEntity.ok(new TransferResponse(t, user.getId())))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    @Transactional
    public ResponseEntity<TransferResponse> execute(@Valid @RequestBody TransferRequest request,
                                                    Authentication authentication) {
        User sender = currentUserProvider.resolve(authentication);
        String refId = ReferenceIdGenerator.next("FSN");
        String fundingSource = "WALLET".equalsIgnoreCase(request.getFundingSource()) ? "WALLET" : "BANK";
        String mode = request.getTransferMode() != null && !request.getTransferMode().isBlank()
                ? request.getTransferMode().toUpperCase() : "UPI";
        String receiverIdentifier = request.getReceiverIdentifier().trim();
        String receiverName = request.getReceiverName().trim();
        BigDecimal amount = request.getAmount();

        Transfer transfer = new Transfer();
        transfer.setReferenceId(refId);
        transfer.setSender(sender);
        transfer.setFundingSource(fundingSource);
        transfer.setTransferMode(mode);
        transfer.setReceiverName(receiverName);
        transfer.setReceiverIdentifier(receiverIdentifier);
        transfer.setReceiverIfsc(request.getReceiverIfsc() != null ? request.getReceiverIfsc().trim().toUpperCase() : null);
        transfer.setAmount(amount);
        transfer.setDescription(request.getDescription() != null && !request.getDescription().isBlank()
                ? request.getDescription().trim() : "Demo transfer to " + receiverName);
        transfer.setSandboxMode(true);

        // Self-transfer check (same identifier as sender email/upi/mobile when using bank/upi)
        Optional<User> receiverOpt = findReceiverUser(receiverIdentifier);
        if (receiverOpt.isPresent() && !receiverOpt.get().getId().equals(sender.getId())) {
            transfer.setReceiverUser(receiverOpt.get());
        }

        String category = switch (mode) {
            case "BANK_ACCOUNT" -> "Bank Transfer";
            case "SPLIT_SETTLEMENT" -> "Split Payment";
            case "QR_PAY" -> "Merchant Pay";
            default -> "Transfer";
        };

        String paymentMethod = fundingSource.equals("WALLET") ? "WALLET"
                : mode.equals("BANK_ACCOUNT") ? "BANK_TRANSFER" : "UPI";

        if (fundingSource.equals("WALLET")) {
            Wallet wallet = getOrCreateWallet(sender);
            transfer.setSourceLabel("FinSync Wallet");

            if (wallet.getBalance().compareTo(amount) < 0) {
                return recordFailure(sender, transfer, "Insufficient FinSync Wallet balance. Available: ₹" + wallet.getBalance().toPlainString(), category, paymentMethod);
            }

            wallet.setBalance(wallet.getBalance().subtract(amount));
            walletRepository.save(wallet);

            WalletTransaction wt = new WalletTransaction();
            wt.setWallet(wallet);
            wt.setType(WalletTransactionType.DEBIT);
            wt.setAmount(amount);
            wt.setNote(transfer.getDescription() + " (" + refId + ")");
            walletTransactionRepository.save(wt);
        } else {
            BankAccount source = null;
            if (request.getSourceBankAccountId() != null) {
                source = bankAccountRepository.findByIdAndUser(request.getSourceBankAccountId(), sender).orElse(null);
            }
            if (source == null) {
                source = bankAccountRepository.findFirstByUserAndIsPrimaryTrue(sender).orElse(null);
            }
            if (source == null) {
                List<BankAccount> all = bankAccountRepository.findByUserOrderByIsPrimaryDescCreatedAtAsc(sender);
                if (!all.isEmpty()) source = all.get(0);
            }
            if (source == null) {
                transfer.setSourceLabel("No bank account");
                return recordFailure(sender, transfer, "No linked source bank account found. Please link a sandbox bank account first.", category, paymentMethod);
            }

            transfer.setSourceBankAccount(source);
            transfer.setSourceLabel(source.getBankName() + " " + source.getMaskedNumber());

            if (source.getAccountNumber().equals(receiverIdentifier.replaceAll("\\s+", ""))) {
                return recordFailure(sender, transfer, "Source and destination bank account cannot be the same.", category, paymentMethod);
            }

            if (source.getBalance().compareTo(amount) < 0) {
                return recordFailure(sender, transfer, "Insufficient balance in " + source.getBankName() + " " + source.getMaskedNumber() + ". Available: ₹" + source.getBalance().toPlainString(), category, paymentMethod);
            }

            source.setBalance(source.getBalance().subtract(amount));
            bankAccountRepository.save(source);
        }

        transfer.setStatus(TransferStatus.SUCCESS);
        Transfer saved = transferRepository.save(transfer);

        // Sender expense ledger entry
        Transaction debitTx = new Transaction();
        debitTx.setUser(sender);
        debitTx.setAmount(amount);
        debitTx.setType(TransactionType.EXPENSE);
        debitTx.setCategory(category);
        debitTx.setDescription(transfer.getDescription());
        debitTx.setDate(LocalDate.now());
        debitTx.setReferenceId(refId);
        debitTx.setPaymentMethod(paymentMethod);
        debitTx.setStatus("SUCCESS");
        debitTx.setCounterparty(receiverName);
        transactionRepository.save(debitTx);

        notificationService.notify(
                sender,
                NotificationType.PAYMENT_SUCCESS,
                "Payment successful",
                "₹" + amount.toPlainString() + " sent to " + receiverName + " via " + transfer.getSourceLabel() + " (Sandbox).",
                amount,
                refId
        );

        // Credit receiver if registered on FinSync
        if (saved.getReceiverUser() != null) {
            User receiver = saved.getReceiverUser();
            BankAccount receiverBank = bankAccountRepository.findFirstByUserAndIsPrimaryTrue(receiver).orElse(null);
            if (receiverBank != null) {
                receiverBank.setBalance(receiverBank.getBalance().add(amount));
                bankAccountRepository.save(receiverBank);
            } else {
                Wallet rw = getOrCreateWallet(receiver);
                rw.setBalance(rw.getBalance().add(amount));
                walletRepository.save(rw);

                WalletTransaction rwt = new WalletTransaction();
                rwt.setWallet(rw);
                rwt.setType(WalletTransactionType.CREDIT);
                rwt.setAmount(amount);
                rwt.setNote("Received from " + sender.getName() + " (" + refId + ")");
                walletTransactionRepository.save(rwt);
            }

            Transaction creditTx = new Transaction();
            creditTx.setUser(receiver);
            creditTx.setAmount(amount);
            creditTx.setType(TransactionType.INCOME);
            creditTx.setCategory(category);
            creditTx.setDescription("Received from " + sender.getName() + (request.getDescription() != null && !request.getDescription().isBlank() ? " — " + request.getDescription().trim() : ""));
            creditTx.setDate(LocalDate.now());
            creditTx.setReferenceId(refId);
            creditTx.setPaymentMethod(paymentMethod);
            creditTx.setStatus("SUCCESS");
            creditTx.setCounterparty(sender.getName());
            transactionRepository.save(creditTx);

            notificationService.notify(
                    receiver,
                    NotificationType.MONEY_RECEIVED,
                    "Money received",
                    "You received ₹" + amount.toPlainString() + " from " + sender.getName() + " (Sandbox).",
                    amount,
                    refId
            );
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(new TransferResponse(saved, sender.getId()));
    }

    private ResponseEntity<TransferResponse> recordFailure(User sender, Transfer transfer,
                                                           String reason, String category, String paymentMethod) {
        transfer.setStatus(TransferStatus.FAILED);
        transfer.setFailureReason(reason);
        Transfer saved = transferRepository.save(transfer);

        Transaction failedTx = new Transaction();
        failedTx.setUser(sender);
        failedTx.setAmount(transfer.getAmount());
        failedTx.setType(TransactionType.EXPENSE);
        failedTx.setCategory(category);
        failedTx.setDescription("Failed: " + reason);
        failedTx.setDate(LocalDate.now());
        failedTx.setReferenceId(transfer.getReferenceId());
        failedTx.setPaymentMethod(paymentMethod);
        failedTx.setStatus("FAILED");
        failedTx.setCounterparty(transfer.getReceiverName());
        transactionRepository.save(failedTx);

        notificationService.notify(
                sender,
                NotificationType.PAYMENT_FAILED,
                "Payment failed",
                "Transfer of ₹" + transfer.getAmount().toPlainString() + " to " + transfer.getReceiverName() + " failed: " + reason,
                transfer.getAmount(),
                transfer.getReferenceId()
        );

        return ResponseEntity.ok(new TransferResponse(saved, sender.getId()));
    }
}
