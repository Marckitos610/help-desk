package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.TicketEvaluacion;
import java.util.Optional;

public interface EvaluacionRepositoryPort {
    TicketEvaluacion save(TicketEvaluacion evaluacion);
    Optional<TicketEvaluacion> findByTicketId(Long ticketId);
    boolean existsByTicketId(Long ticketId);
}

