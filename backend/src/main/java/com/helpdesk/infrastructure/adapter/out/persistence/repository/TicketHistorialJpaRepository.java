package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketHistorialJpaEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketHistorialJpaRepository extends JpaRepository<TicketHistorialJpaEntity, Long> {
    List<TicketHistorialJpaEntity> findAllByTicketIdOrderByCreatedAtAsc(Long ticketId);
}

