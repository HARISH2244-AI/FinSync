package com.example.webapp.controller;

import com.example.webapp.dto.BankAccountRequest;
import com.example.webapp.dto.BankAccountResponse;
import com.example.webapp.model.BankAccount;
import com.example.webapp.model.NotificationType;
import com.example.webapp.model.User;
import com.example.webapp.repository.BankAccountRepository;
import com.example.webapp.service.NotificationService;
import com.example.webapp.util.CurrentUserProvider;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bank-accounts")
public class BankAccountController {

    private static final String[] ACCENTS = {
            "#5B3FD9", "#1E293B", "#7C3AED", "#0F766E", "#4338CA", "#9D174D"
    };

    private final BankAccountRepository bankAccountRepository;
    private final CurrentUserProvider currentUserProvider;
    private final NotificationService notificationService;

    public BankAccountController(BankAccountRepository bankAccountRepository,
                                 CurrentUserProvider currentUserProvider,
                                 NotificationService notificationService) {
        this.bankAccountRepository = bankAccountRepository;
        this.currentUserProvider = currentUserProvider;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<BankAccountResponse> getAll(Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return bankAccountRepository.findByUserOrderByIsPrimaryDescCreatedAtAsc(user)
                .stream()
                .map(BankAccountResponse::new)
                .toList();
    }

    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody BankAccountRequest request,
                                    Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);

        String acctNum = request.getAccountNumber().replaceAll("\\s+", "");
        if (!acctNum.matches("^\\d{6,18}$")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Account number must contain 6 to 18 digits."));
        }

        String ifsc = request.getIfscCode().trim().toUpperCase();
        if (!ifsc.matches("^[A-Z]{4}0[A-Z0-9]{6}$")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Please enter a valid 11-character IFSC code (e.g. SBIN0001234)."));
        }

        long existingCount = bankAccountRepository.countByUser(user);
        boolean makePrimary = existingCount == 0 || request.isSetPrimary();

        if (makePrimary) {
            List<BankAccount> existing = bankAccountRepository.findByUserOrderByIsPrimaryDescCreatedAtAsc(user);
            for (BankAccount b : existing) {
                if (b.isPrimary()) {
                    b.setPrimary(false);
                    bankAccountRepository.save(b);
                }
            }
        }

        BankAccount account = new BankAccount();
        account.setUser(user);
        account.setBankName(request.getBankName().trim());
        account.setAccountHolderName(request.getAccountHolderName().trim());
        account.setAccountNumber(acctNum);
        account.setIfscCode(ifsc);
        account.setAccountType(request.getAccountType() != null ? request.getAccountType().toUpperCase() : "SAVINGS");
        account.setBalance(request.getOpeningBalance() != null ? request.getOpeningBalance() : BigDecimal.valueOf(25000));
        account.setPrimary(makePrimary);
        account.setAccentColor(request.getAccentColor() != null && !request.getAccentColor().isBlank()
                ? request.getAccentColor()
                : ACCENTS[(int) (existingCount % ACCENTS.length)]);

        String upi = request.getUpiId();
        if (upi == null || upi.isBlank()) {
            String cleanBank = request.getBankName().replaceAll("[^a-zA-Z0-9]", "").toLowerCase();
            if (cleanBank.length() > 8) cleanBank = cleanBank.substring(0, 8);
            String last4 = acctNum.substring(acctNum.length() - 4);
            upi = cleanBank + last4 + "@finsync";
        }
        account.setUpiId(upi.trim().toLowerCase());

        BankAccount saved = bankAccountRepository.save(account);

        notificationService.notify(
                user,
                NotificationType.ACCOUNT,
                "Bank account linked (Sandbox)",
                saved.getBankName() + " " + saved.getMaskedNumber() + " linked with demo balance ₹" + saved.getBalance().toPlainString() + ".",
                saved.getBalance(),
                null
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(new BankAccountResponse(saved));
    }

    @PutMapping("/{id}/primary")
    public ResponseEntity<?> setPrimary(@PathVariable Long id, Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        BankAccount target = bankAccountRepository.findByIdAndUser(id, user).orElse(null);
        if (target == null) return ResponseEntity.notFound().build();

        List<BankAccount> all = bankAccountRepository.findByUserOrderByIsPrimaryDescCreatedAtAsc(user);
        for (BankAccount b : all) {
            b.setPrimary(b.getId().equals(id));
            bankAccountRepository.save(b);
        }

        return ResponseEntity.ok(new BankAccountResponse(target));
    }

    @PostMapping("/{id}/fund")
    public ResponseEntity<?> addSandboxFunds(@PathVariable Long id,
                                             @RequestBody Map<String, Object> body,
                                             Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        BankAccount account = bankAccountRepository.findByIdAndUser(id, user).orElse(null);
        if (account == null) return ResponseEntity.notFound().build();

        BigDecimal amount;
        try {
            amount = new BigDecimal(String.valueOf(body.get("amount")));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Enter a valid amount."));
        }
        if (amount.compareTo(BigDecimal.ONE) < 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Amount must be at least ₹1."));
        }

        account.setBalance(account.getBalance().add(amount));
        BankAccount saved = bankAccountRepository.save(account);

        notificationService.notify(
                user, NotificationType.WALLET,
                "Sandbox funds added",
                "₹" + amount.toPlainString() + " added to " + saved.getBankName() + " " + saved.getMaskedNumber() + " (demo).",
                amount, null
        );

        return ResponseEntity.ok(new BankAccountResponse(saved));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        BankAccount target = bankAccountRepository.findByIdAndUser(id, user).orElse(null);
        if (target == null) return ResponseEntity.notFound().build();

        boolean wasPrimary = target.isPrimary();
        bankAccountRepository.delete(target);

        if (wasPrimary) {
            List<BankAccount> remaining = bankAccountRepository.findByUserOrderByIsPrimaryDescCreatedAtAsc(user);
            if (!remaining.isEmpty()) {
                BankAccount next = remaining.get(0);
                next.setPrimary(true);
                bankAccountRepository.save(next);
            }
        }
        return ResponseEntity.noContent().build();
    }
}
