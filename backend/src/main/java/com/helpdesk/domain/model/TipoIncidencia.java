package com.helpdesk.domain.model;

public record TipoIncidencia(
        Long id,
        Long areaId,
        String nombre,
        String descripcion,
        boolean activo
) {
}

