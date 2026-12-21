package com.helpdesk.domain.model;

import java.time.OffsetDateTime;

public record TicketAdjunto(
        Long id,
        Long ticketId,
        Long comentarioId,
        Long subidoPorId,
        String nombreOriginal,
        String nombreAlmacenado,
        String mimeType,
        long tamanoBytes,
        OffsetDateTime createdAt
) {
}

