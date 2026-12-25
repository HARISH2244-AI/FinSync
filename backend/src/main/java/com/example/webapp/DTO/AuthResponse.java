package com.example.webapp.dto;

import com.example.webapp.model.User;

public class AuthResponse {

    private String token;
    private Long id;
    private String name;
    private String email;
    private String mobileNumber;
    private String upiId;
    private String themePreference;
    private String defaultPaymentMode;
    private Boolean notifyPayments;
    private Boolean notifySplits;
    private Boolean notifyAccount;
    private String avatarColor;

    public AuthResponse(String token, Long id, String name, String email) {
        this.token = token;
        this.id = id;
        this.name = name;
        this.email = email;
    }

    public AuthResponse(String token, User user) {
        this.token = token;
        this.id = user.getId();
        this.name = user.getName();
        this.email = user.getEmail();
        this.mobileNumber = user.getMobileNumber();
        this.upiId = user.getUpiId();
        this.themePreference = user.getThemePreference();
        this.defaultPaymentMode = user.getDefaultPaymentMode();
        this.notifyPayments = user.getNotifyPayments();
        this.notifySplits = user.getNotifySplits();
        this.notifyAccount = user.getNotifyAccount();
        this.avatarColor = user.getAvatarColor();
    }

    public String getToken() { return token; }
    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getMobileNumber() { return mobileNumber; }
    public String getUpiId() { return upiId; }
    public String getThemePreference() { return themePreference; }
    public String getDefaultPaymentMode() { return defaultPaymentMode; }
    public Boolean getNotifyPayments() { return notifyPayments; }
    public Boolean getNotifySplits() { return notifySplits; }
    public Boolean getNotifyAccount() { return notifyAccount; }
    public String getAvatarColor() { return avatarColor; }
}
