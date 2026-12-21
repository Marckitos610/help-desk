package com.helpdesk.domain.model;

import java.time.OffsetDateTime;

public record TicketComentario(
        Long id,
        Long ticketId,
        Long usuarioId,
        String usuarioNombre,
        String contenido,
        boolean esNotaInterna,
        OffsetDateTime createdAt
) {
}

