package com.example.currency;

import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestTemplate;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.http.MediaType;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class ExchangeServiceTest {
    @Test void parsesRateAndUsesCache() {
        RestTemplate rest = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(rest).build();
        server.expect(requestTo("https://example.test/v2/rate/usd/thb"))
              .andRespond(withSuccess("{\"base\":\"USD\",\"quote\":\"THB\",\"date\":\"2026-01-02\",\"rate\":33.1234}", MediaType.APPLICATION_JSON));
        ExchangeService service = new ExchangeService(rest, "https://example.test");
        var first = service.getRate("usd", "thb");
        assertEquals(new BigDecimal("33.1234"), first.rate());
        assertEquals(LocalDate.of(2026,1,2), first.date());
        assertEquals(first, service.getRate("USD","THB"));
        server.verify();
    }
}
