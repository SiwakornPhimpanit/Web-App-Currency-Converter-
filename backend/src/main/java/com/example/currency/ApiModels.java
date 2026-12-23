package com.example.currency;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public final class ApiModels {
    private ApiModels() {}

    // Jackson deserializes the external JSON response into this record.
    public record ExternalRate(String base, String quote, LocalDate date, BigDecimal rate) {}
    public record Rate(String from, String to, BigDecimal rate, LocalDate date) {}
    public record ConvertRequest(
        @NotNull @DecimalMin("0.01") @DecimalMax("1000000000000") @Digits(integer = 13, fraction = 2) BigDecimal amount,
        @NotNull @Pattern(regexp = "[A-Za-z]{3}") String from,
        @NotNull @Pattern(regexp = "[A-Za-z]{3}") String to
    ) {}
    public record Conversion(Long id, String from, String to, BigDecimal amount,
        BigDecimal rate, BigDecimal result, LocalDate date, Instant createdAt) {}
}
