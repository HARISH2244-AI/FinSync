package com.example.webapp.controller;

import com.example.webapp.dto.ChangePasswordRequest;
import com.example.webapp.dto.PreferencesRequest;
import com.example.webapp.dto.ProfileUpdateRequest;
import com.example.webapp.model.NotificationType;
import com.example.webapp.model.User;
import com.example.webapp.repository.UserRepository;
import com.example.webapp.service.NotificationService;
import com.example.webapp.service.ReferenceIdGenerator;
import com.example.webapp.util.CurrentUserProvider;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class UserController {

    private final UserRepository userRepository;
    private final CurrentUserProvider currentUserProvider;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;

    public UserController(UserRepository userRepository,
                          CurrentUserProvider currentUserProvider,
                          PasswordEncoder passwordEncoder,
                          NotificationService notificationService) {
        this.userRepository = userRepository;
        this.currentUserProvider = currentUserProvider;
        this.passwordEncoder = passwordEncoder;
        this.notificationService = notificationService;
    }

    private Map<String, Object> toSafeProfile(User user) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", user.getId());
        map.put("name", user.getName());
        map.put("email", user.getEmail());
        map.put("mobileNumber", user.getMobileNumber());
        map.put("upiId", user.getUpiId());
        map.put("themePreference", user.getThemePreference());
        map.put("defaultPaymentMode", user.getDefaultPaymentMode());
        map.put("notifyPayments", user.getNotifyPayments());
        map.put("notifySplits", user.getNotifySplits());
        map.put("notifyAccount", user.getNotifyAccount());
        map.put("avatarColor", user.getAvatarColor());
        map.put("createdAt", user.getCreatedAt());
        return map;
    }

    @GetMapping({"/profile", "/users/me"})
    public Map<String, Object> getProfile(Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);
        return toSafeProfile(user);
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@Valid @RequestBody ProfileUpdateRequest request,
                                           Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);

        String mobile = ReferenceIdGenerator.normalizeMobile(request.getMobileNumber());
        if (mobile != null) {
            if (!mobile.matches("^\\d{10}$")) {
                return ResponseEntity.badRequest().body(Map.of("message", "Mobile number must be 10 digits."));
            }
            if (!mobile.equals(user.getMobileNumber()) && userRepository.existsByMobileNumber(mobile)) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "This mobile number is already linked to another account."));
            }
            user.setMobileNumber(mobile);
        }

        if (request.getUpiId() != null && !request.getUpiId().isBlank()) {
            String upi = request.getUpiId().trim().toLowerCase();
            if (!upi.contains("@")) {
                upi = upi + "@finsync";
            }
            if (!upi.equalsIgnoreCase(user.getUpiId()) && userRepository.existsByUpiIdIgnoreCase(upi)) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "This UPI ID is already taken."));
            }
            user.setUpiId(upi);
        }

        user.setName(request.getName().trim());
        if (request.getAvatarColor() != null && !request.getAvatarColor().isBlank()) {
            user.setAvatarColor(request.getAvatarColor().trim());
        }

        User saved = userRepository.save(user);
        notificationService.notify(
                saved, NotificationType.ACCOUNT,
                "Profile updated",
                "Your profile details were updated successfully.",
                null, null
        );
        return ResponseEntity.ok(toSafeProfile(saved));
    }

    @PutMapping("/profile/password")
    public ResponseEntity<?> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                            Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Current password is incorrect."));
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        notificationService.notify(
                user, NotificationType.ACCOUNT,
                "Password changed",
                "Your FinSync account password was updated.",
                null, null
        );

        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @PutMapping("/profile/preferences")
    public ResponseEntity<?> updatePreferences(@RequestBody PreferencesRequest request,
                                               Authentication authentication) {
        User user = currentUserProvider.resolve(authentication);

        if (request.getThemePreference() != null) {
            String theme = request.getThemePreference().toLowerCase();
            if (theme.equals("light") || theme.equals("dark")) {
                user.setThemePreference(theme);
            }
        }
        if (request.getDefaultPaymentMode() != null) {
            String mode = request.getDefaultPaymentMode().toUpperCase();
            if (mode.equals("BANK") || mode.equals("WALLET")) {
                user.setDefaultPaymentMode(mode);
            }
        }
        if (request.getNotifyPayments() != null) user.setNotifyPayments(request.getNotifyPayments());
        if (request.getNotifySplits() != null) user.setNotifySplits(request.getNotifySplits());
        if (request.getNotifyAccount() != null) user.setNotifyAccount(request.getNotifyAccount());

        User saved = userRepository.save(user);
        return ResponseEntity.ok(toSafeProfile(saved));
    }
}
