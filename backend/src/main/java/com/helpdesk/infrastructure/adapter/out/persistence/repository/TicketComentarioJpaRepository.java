package com.helpdesk.infrastructure.adapter.out.persistence.repository;

import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketComentarioJpaEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketComentarioJpaRepository extends JpaRepository<TicketComentarioJpaEntity, Long> {
    List<TicketComentarioJpaEntity> findAllByTicketIdOrderByCreatedAtAsc(Long ticketId);
    List<TicketComentarioJpaEntity> findAllByTicketIdAndEsNotaInternaFalseOrderByCreatedAtAsc(Long ticketId);
}

