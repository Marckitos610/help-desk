package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketAdjuntoJpaEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketAdjuntoJpaRepository extends JpaRepository<TicketAdjuntoJpaEntity, Long> {
    List<TicketAdjuntoJpaEntity> findAllByTicketIdOrderByCreatedAtAsc(Long ticketId);
    Optional<TicketAdjuntoJpaEntity> findByIdAndTicketId(Long id, Long ticketId);
}

