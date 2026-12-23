package com.example.currency;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import static com.example.currency.ApiModels.*;

@RestController
@RequestMapping("/api")
public class ConversionController {
    private final ExchangeService exchange;
    private final ConversionService conversions;
    public ConversionController(ExchangeService exchange, ConversionService conversions) {
        this.exchange = exchange;
        this.conversions = conversions;
    }
    @GetMapping("/health")
    public Map<String, String> health() { return Map.of("status", "UP"); }

    @GetMapping("/rate")
    public Rate rate(@RequestParam String from, @RequestParam String to) {
        return exchange.getRate(from, to);
    }

    @PostMapping("/convert")
    @ResponseStatus(HttpStatus.CREATED)
    public Conversion convert(@RequestHeader("X-Client-Id") UUID clientId,
                              @Valid @RequestBody ConvertRequest request) {
        return conversions.convert(clientId, request);
    }

    @GetMapping("/history")
    public List<Conversion> history(@RequestHeader("X-Client-Id") UUID clientId) {
        return conversions.history(clientId);
    }

    @DeleteMapping("/history/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader("X-Client-Id") UUID clientId, @PathVariable Long id) {
        conversions.delete(clientId, id);
    }
}
