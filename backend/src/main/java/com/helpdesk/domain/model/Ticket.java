package com.helpdesk.domain.model;

import com.helpdesk.domain.valueobject.EstadoTicket;
import java.time.OffsetDateTime;

public record Ticket(
        Long id,
        String folio,
        String asunto,
        String descripcion,
        EstadoTicket estado,
        Usuario solicitante,
        Area area,
        TipoIncidencia tipoIncidencia,
        Prioridad prioridad,
        Usuario asignadoA,
        OffsetDateTime fechaLimiteSla,
        OffsetDateTime fechaPrimeraRespuesta,
        OffsetDateTime fechaResolucion,
        OffsetDateTime fechaCierre,
        boolean alertaPorVencerEnviada,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}

