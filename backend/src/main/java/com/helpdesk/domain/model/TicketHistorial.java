package com.helpdesk.domain.model;

import com.helpdesk.domain.valueobject.TipoMovimiento;
import java.time.OffsetDateTime;

public record TicketHistorial(
        Long id,
        Long ticketId,
        Long usuarioId,
        String usuarioNombre,
        TipoMovimiento tipoMovimiento,
        String valorAnterior,
        String valorNuevo,
        String motivo,
        OffsetDateTime createdAt
) {
}

