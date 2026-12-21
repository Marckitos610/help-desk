package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketEvaluacionJpaEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketEvaluacionJpaRepository extends JpaRepository<TicketEvaluacionJpaEntity, Long> {
    Optional<TicketEvaluacionJpaEntity> findByTicketId(Long ticketId);
    boolean existsByTicketId(Long ticketId);
}

