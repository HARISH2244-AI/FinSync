package com.example.webapp.dto;

public class PreferencesRequest {
    private String themePreference;
    private String defaultPaymentMode;
    private Boolean notifyPayments;
    private Boolean notifySplits;
    private Boolean notifyAccount;

    public String getThemePreference() { return themePreference; }
    public void setThemePreference(String themePreference) { this.themePreference = themePreference; }

    public String getDefaultPaymentMode() { return defaultPaymentMode; }
    public void setDefaultPaymentMode(String defaultPaymentMode) { this.defaultPaymentMode = defaultPaymentMode; }

    public Boolean getNotifyPayments() { return notifyPayments; }
    public void setNotifyPayments(Boolean notifyPayments) { this.notifyPayments = notifyPayments; }

    public Boolean getNotifySplits() { return notifySplits; }
    public void setNotifySplits(Boolean notifySplits) { this.notifySplits = notifySplits; }

    public Boolean getNotifyAccount() { return notifyAccount; }
    public void setNotifyAccount(Boolean notifyAccount) { this.notifyAccount = notifyAccount; }
}
