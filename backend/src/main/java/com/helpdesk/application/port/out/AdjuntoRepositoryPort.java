package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.TicketAdjunto;
import java.util.List;
import java.util.Optional;

public interface AdjuntoRepositoryPort {
    TicketAdjunto save(TicketAdjunto adjunto);
    List<TicketAdjunto> findByTicketId(Long ticketId);
    Optional<TicketAdjunto> findByIdAndTicketId(Long id, Long ticketId);
}

