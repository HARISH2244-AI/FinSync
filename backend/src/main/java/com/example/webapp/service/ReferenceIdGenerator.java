package com.example.webapp.service;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

public final class ReferenceIdGenerator {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.BASIC_ISO_DATE;

    private ReferenceIdGenerator() {
    }

    public static String next(String prefix) {
        String date = LocalDate.now().format(DATE_FMT);
        int code = 100000 + RANDOM.nextInt(900000);
        return prefix + "-" + date + "-" + code;
    }

    public static String normalizeMobile(String raw) {
        if (raw == null) return null;
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.length() > 10 && digits.startsWith("91")) {
            digits = digits.substring(digits.length() - 10);
        }
        return digits.isBlank() ? null : digits;
    }
}
