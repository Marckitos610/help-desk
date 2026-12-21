package com.helpdesk.domain.valueobject;

public record FiltroTickets(
        Long solicitanteId,
        Long areaId,
        Long asignadoAId,
        EstadoTicket estado,
        Long prioridadId,
        String search,
        int page,
        int size,
        String sortField,
        boolean sortDesc
) {
}

