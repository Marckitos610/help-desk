package com.helpdesk.domain.model;

import java.time.OffsetDateTime;

public record TicketEvaluacion(
        Long id,
        Long ticketId,
        Long evaluadoPorId,
        int calificacion,
        String comentario,
        OffsetDateTime createdAt
) {
}

