package com.example.currency;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConversionRepository extends JpaRepository<ConversionEntity, Long> {
    List<ConversionEntity> findTop50ByClientIdOrderByIdDesc(UUID clientId);
    long deleteByIdAndClientId(Long id, UUID clientId);
}
