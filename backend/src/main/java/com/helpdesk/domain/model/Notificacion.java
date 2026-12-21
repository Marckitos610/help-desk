package com.helpdesk.domain.model;

import java.time.OffsetDateTime;

public record Notificacion(
        Long id,
        Long usuarioId,
        Long ticketId,
        String folio,
        String titulo,
        String mensaje,
        boolean leida,
        OffsetDateTime createdAt
) {
}

