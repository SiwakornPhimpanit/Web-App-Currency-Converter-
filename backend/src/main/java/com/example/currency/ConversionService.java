package com.example.currency;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static com.example.currency.ApiModels.*;

@Service
public class ConversionService {
    private final ExchangeService exchange;
    private final ConversionRepository repository;

    public ConversionService(ExchangeService exchange, ConversionRepository repository) {
        this.exchange = exchange;
        this.repository = repository;
    }

    public Conversion convert(UUID clientId, ConvertRequest request) {
        Rate rate = exchange.getRate(request.from(), request.to());
        BigDecimal result = request.amount().multiply(rate.rate()).setScale(2, RoundingMode.HALF_UP);
        return repository.save(new ConversionEntity(clientId, rate, request.amount(), result)).toResponse();
    }

    public List<Conversion> history(UUID clientId) {
        return repository.findTop50ByClientIdOrderByIdDesc(clientId).stream()
            .map(ConversionEntity::toResponse).toList();
    }

    @Transactional
    public void delete(UUID clientId, Long id) {
        if (repository.deleteByIdAndClientId(id, clientId) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "ไม่พบรายการนี้");
        }
    }
}
