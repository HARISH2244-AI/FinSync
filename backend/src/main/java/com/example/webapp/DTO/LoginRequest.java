package com.example.webapp.dto;

import jakarta.validation.constraints.NotBlank;

public class LoginRequest {

    private String email;

    private String identifier;

    @NotBlank(message = "Password is required")
    private String password;

    public String resolveIdentifier() {
        if (identifier != null && !identifier.isBlank()) return identifier.trim();
        if (email != null && !email.isBlank()) return email.trim();
        return "";
    }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getIdentifier() { return identifier; }
    public void setIdentifier(String identifier) { this.identifier = identifier; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
