package com.example.webapp.controller;

import com.example.webapp.dto.AuthResponse;
import com.example.webapp.dto.LoginRequest;
import com.example.webapp.dto.RegisterRequest;
import com.example.webapp.model.NotificationType;
import com.example.webapp.model.User;
import com.example.webapp.model.Wallet;
import com.example.webapp.repository.UserRepository;
import com.example.webapp.repository.WalletRepository;
import com.example.webapp.security.JwtUtil;
import com.example.webapp.service.NotificationService;
import com.example.webapp.service.ReferenceIdGenerator;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final NotificationService notificationService;

    public AuthController(UserRepository userRepository,
                          WalletRepository walletRepository,
                          PasswordEncoder passwordEncoder,
                          JwtUtil jwtUtil,
                          AuthenticationManager authenticationManager,
                          NotificationService notificationService) {
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.authenticationManager = authenticationManager;
        this.notificationService = notificationService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "An account with this email already exists."));
        }

        String mobile = ReferenceIdGenerator.normalizeMobile(request.getMobileNumber());
        if (mobile != null) {
            if (!mobile.matches("^[6-9]\\d{9}$") && !mobile.matches("^\\d{10}$")) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("message", "Please enter a valid 10-digit mobile number."));
            }
            if (userRepository.existsByMobileNumber(mobile)) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "An account with this mobile number already exists."));
            }
        }

        User user = new User(
                request.getName().trim(),
                email,
                passwordEncoder.encode(request.getPassword())
        );
        user.setMobileNumber(mobile);

        String baseHandle = email.split("@")[0].replaceAll("[^a-zA-Z0-9._-]", "").toLowerCase();
        if (baseHandle.isBlank()) baseHandle = "finsync";
        String candidateUpi = baseHandle + "@finsync";
        int suffix = 1;
        while (userRepository.existsByUpiIdIgnoreCase(candidateUpi)) {
            candidateUpi = baseHandle + suffix + "@finsync";
            suffix++;
        }
        user.setUpiId(candidateUpi);

        User saved = userRepository.save(user);

        Wallet wallet = new Wallet();
        wallet.setUser(saved);
        wallet.setBalance(BigDecimal.ZERO);
        walletRepository.save(wallet);

        notificationService.notify(
                saved,
                NotificationType.ACCOUNT,
                "Welcome to FinSync",
                "Your FinSync sandbox account is ready. Your UPI ID is " + saved.getUpiId() + ". Add a demo bank account to test A-to-B transfers.",
                null,
                null
        );

        String token = jwtUtil.generateToken(saved.getEmail());
        return ResponseEntity.status(HttpStatus.CREATED).body(new AuthResponse(token, saved));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        String identifier = request.resolveIdentifier();
        if (identifier.isBlank()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Please enter your email or mobile number."));
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(identifier, request.getPassword())
            );
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email/mobile number or password."));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(identifier);
        if (userOpt.isEmpty()) {
            String normalizedMobile = ReferenceIdGenerator.normalizeMobile(identifier);
            if (normalizedMobile != null) {
                userOpt = userRepository.findByMobileNumber(normalizedMobile);
            }
        }
        User user = userOpt.orElseThrow(() -> new IllegalArgumentException("Account not found."));

        // Backfill UPI ID for legacy accounts
        if (user.getUpiId() == null || user.getUpiId().isBlank()) {
            String baseHandle = user.getEmail().split("@")[0].replaceAll("[^a-zA-Z0-9._-]", "").toLowerCase();
            String candidate = (baseHandle.isBlank() ? "user" : baseHandle) + "@finsync";
            int suffix = 1;
            while (userRepository.existsByUpiIdIgnoreCase(candidate)) {
                candidate = baseHandle + suffix + "@finsync";
                suffix++;
            }
            user.setUpiId(candidate);
            userRepository.save(user);
        }

        String token = jwtUtil.generateToken(user.getEmail());
        return ResponseEntity.ok(new AuthResponse(token, user));
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("status", "UP", "service", "FinSync"));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, Object>> forgotPassword(@RequestBody Map<String, String> body) {
        String identifier = body.getOrDefault("identifier", "").trim();
        if (identifier.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Please enter your registered email or mobile number."));
        }
        return ResponseEntity.ok(Map.of(
                "message", "Password reset links via Email/SMS are not configured in this sandbox environment. If you are logged in, use Settings → Change Password."
        ));
    }
}
