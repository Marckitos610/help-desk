package com.helpdesk.domain.model;

public record Prioridad(
        Long id,
        String nombre,
        int nivelOrden,
        int tiempoObjetivoMinutos,
        String colorHex,
        boolean activo
) {
}

