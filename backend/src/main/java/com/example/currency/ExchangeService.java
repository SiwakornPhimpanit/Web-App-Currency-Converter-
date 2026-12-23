package com.example.currency;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;
import static com.example.currency.ApiModels.*;

@Service
public class ExchangeService {
    private static final Set<String> CURRENCIES = Set.of("USD", "THB", "EUR", "JPY", "GBP",
        "CNY", "KRW", "SGD", "AUD", "CAD", "MYR", "VND");
    private final RestTemplate client;
    private final String baseUrl;
    private final ConcurrentHashMap<String, CachedRate> cache = new ConcurrentHashMap<>();
    private record CachedRate(Rate rate, Instant expiresAt) {}

    public ExchangeService(RestTemplate client, @Value("${app.exchange.base-url}") String baseUrl) {
        this.client = client;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
    }

    public Rate getRate(String from, String to) {
        String source = normalize(from);
        String target = normalize(to);
        if (source.equals(target)) return new Rate(source, target, BigDecimal.ONE, null);
        String key = source + "/" + target;
        CachedRate cached = cache.get(key);
        if (cached != null && cached.expiresAt().isAfter(Instant.now())) return cached.rate();
        try {
            ExternalRate response = client.getForObject(baseUrl + "/v2/rate/{base}/{quote}",
                ExternalRate.class, source.toLowerCase(Locale.ROOT), target.toLowerCase(Locale.ROOT));
            if (response == null || response.rate() == null || response.rate().signum() <= 0 || response.date() == null ||
                !source.equalsIgnoreCase(response.base()) || !target.equalsIgnoreCase(response.quote())) {
                throw new RestClientException("Invalid exchange rate");
            }
            Rate rate = new Rate(source, target, response.rate(), response.date());
            cache.put(key, new CachedRate(rate, Instant.now().plusSeconds(300)));
            return rate;
        } catch (RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "ไม่สามารถดึงอัตราแลกเปลี่ยนได้ กรุณาลองใหม่");
        }
    }

    private String normalize(String code) {
        String value = code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
        if (!CURRENCIES.contains(value)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ไม่รองรับสกุลเงินนี้");
        }
        return value;
    }
}
