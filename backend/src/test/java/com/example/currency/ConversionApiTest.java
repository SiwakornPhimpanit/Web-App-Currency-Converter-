package com.example.currency;

import java.util.UUID;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ConversionApiTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test void sameCurrencyHistoryAndDelete() throws Exception {
        String client = UUID.randomUUID().toString();
        String other = UUID.randomUUID().toString();
        String response = mvc.perform(post("/api/convert").header("X-Client-Id",client)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"amount\":100.25,\"from\":\"USD\",\"to\":\"USD\"}"))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.result").value(100.25))
            .andReturn().getResponse().getContentAsString();
        long id = json.readTree(response).get("id").asLong();
        mvc.perform(get("/api/history").header("X-Client-Id", client))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(id));
        mvc.perform(delete("/api/history/" + id).header("X-Client-Id",other))
            .andExpect(status().isNotFound());
        mvc.perform(get("/api/history").header("X-Client-Id", other))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(delete("/api/history/" + id).header("X-Client-Id",client))
            .andExpect(status().isNoContent());
        mvc.perform(get("/api/history").header("X-Client-Id",client))
            .andExpect(jsonPath("$.length()").value(0));
    }

    @Test void rejectsNegativeAmount() throws Exception {
        mvc.perform(post("/api/convert").header("X-Client-Id",UUID.randomUUID())
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"amount\":-5,\"from\":\"USD\",\"to\":\"THB\"}"))
            .andExpect(status().isBadRequest());
    }

    @Test void rejectsUnknownCurrency() throws Exception {
        mvc.perform(get("/api/rate").param("from","ABC").param("to","THB"))
            .andExpect(status().isBadRequest());
    }
}
