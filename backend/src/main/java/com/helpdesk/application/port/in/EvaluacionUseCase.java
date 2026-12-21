package com.helpdesk.application.port.in;

import com.helpdesk.domain.model.TicketEvaluacion;

public interface EvaluacionUseCase {
    TicketEvaluacion evaluarTicket(Long usuarioId, Long ticketId, int calificacion, String comentario);
}

