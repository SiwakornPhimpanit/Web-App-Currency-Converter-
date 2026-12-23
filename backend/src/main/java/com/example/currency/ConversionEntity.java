package com.example.currency;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import jakarta.persistence.*;
import static com.example.currency.ApiModels.*;

@Entity
@Table(name = "conversions", indexes = @Index(name="idx_conversion_client", columnList="client_id,id"))
public class ConversionEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name="client_id", nullable=false)
    private UUID clientId;
    @Column(name="from_currency", nullable=false, length=3)
    private String from;
    @Column(name="to_currency", nullable=false, length=3)
    private String to;
    @Column(nullable=false, precision=20, scale=2)
    private BigDecimal amount;
    @Column(nullable=false, precision=30, scale=15)
    private BigDecimal rate;
    @Column(nullable=false, precision=30, scale=2)
    private BigDecimal result;
    @Column(name="rate_date")
    private LocalDate date;
    @Column(nullable=false)
    private Instant createdAt;

    protected ConversionEntity() {}

    public ConversionEntity(UUID clientId, Rate rate, BigDecimal amount, BigDecimal result) {
        this.clientId = clientId;
        this.from = rate.from();
        this.to = rate.to();
        this.rate = rate.rate();
        this.date = rate.date();
        this.amount = amount;
        this.result = result;
        this.createdAt = Instant.now();
    }

    public Conversion toResponse() {
        return new Conversion(id, from, to, amount, rate, result, date, createdAt);
    }
}
