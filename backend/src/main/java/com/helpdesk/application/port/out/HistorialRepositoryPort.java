package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.TicketHistorial;
import java.util.List;

public interface HistorialRepositoryPort {
    TicketHistorial save(TicketHistorial historial);
    List<TicketHistorial> findByTicketId(Long ticketId);
}

