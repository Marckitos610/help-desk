package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.valueobject.FiltroTickets;
import com.helpdesk.domain.valueobject.PageResult;
import java.util.List;
import java.util.Optional;

public interface TicketRepositoryPort {
    long nextFolioSequence();
    Ticket save(Ticket ticket);
    Optional<Ticket> findById(Long id);
    PageResult<Ticket> findPaginated(FiltroTickets filtro);
    List<Ticket> findActivosNoAlertados();
    List<Ticket> findResueltosSinEvaluacion();
}

