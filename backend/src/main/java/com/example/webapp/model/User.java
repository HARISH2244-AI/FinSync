package com.example.webapp.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "mobile_number", unique = true)
    private String mobileNumber;

    @Column(name = "upi_id", unique = true)
    private String upiId;

    @JsonIgnore
    @Column(nullable = false)
    private String password;

    @Column(name = "theme_preference")
    private String themePreference = "light";

    @Column(name = "default_payment_mode")
    private String defaultPaymentMode = "BANK";

    @Column(name = "notify_payments")
    private Boolean notifyPayments = true;

    @Column(name = "notify_splits")
    private Boolean notifySplits = true;

    @Column(name = "notify_account")
    private Boolean notifyAccount = true;

    @Column(name = "avatar_color")
    private String avatarColor = "#6C3BF5";

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public User() {
    }

    public User(String name, String email, String password) {
        this.name = name;
        this.email = email;
        this.password = password;
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) this.createdAt = LocalDateTime.now();
        if (this.themePreference == null) this.themePreference = "light";
        if (this.defaultPaymentMode == null) this.defaultPaymentMode = "BANK";
        if (this.notifyPayments == null) this.notifyPayments = true;
        if (this.notifySplits == null) this.notifySplits = true;
        if (this.notifyAccount == null) this.notifyAccount = true;
        if (this.avatarColor == null) this.avatarColor = "#6C3BF5";
        if ((this.upiId == null || this.upiId.isBlank()) && this.email != null) {
            String prefix = this.email.split("@")[0].replaceAll("[^a-zA-Z0-9._-]", "").toLowerCase();
            if (prefix.isBlank()) prefix = "user";
            this.upiId = prefix + "@finsync";
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getMobileNumber() { return mobileNumber; }
    public void setMobileNumber(String mobileNumber) { this.mobileNumber = mobileNumber; }

    public String getUpiId() { return upiId; }
    public void setUpiId(String upiId) { this.upiId = upiId; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getThemePreference() { return themePreference != null ? themePreference : "light"; }
    public void setThemePreference(String themePreference) { this.themePreference = themePreference; }

    public String getDefaultPaymentMode() { return defaultPaymentMode != null ? defaultPaymentMode : "BANK"; }
    public void setDefaultPaymentMode(String defaultPaymentMode) { this.defaultPaymentMode = defaultPaymentMode; }

    public Boolean getNotifyPayments() { return notifyPayments == null || notifyPayments; }
    public void setNotifyPayments(Boolean notifyPayments) { this.notifyPayments = notifyPayments; }

    public Boolean getNotifySplits() { return notifySplits == null || notifySplits; }
    public void setNotifySplits(Boolean notifySplits) { this.notifySplits = notifySplits; }

    public Boolean getNotifyAccount() { return notifyAccount == null || notifyAccount; }
    public void setNotifyAccount(Boolean notifyAccount) { this.notifyAccount = notifyAccount; }

    public String getAvatarColor() { return avatarColor != null ? avatarColor : "#6C3BF5"; }
    public void setAvatarColor(String avatarColor) { this.avatarColor = avatarColor; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
