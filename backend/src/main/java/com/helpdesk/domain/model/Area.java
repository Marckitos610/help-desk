package com.helpdesk.domain.model;

import java.time.OffsetDateTime;

public record Area(
        Long id,
        String nombre,
        String descripcion,
        boolean activo,
        OffsetDateTime createdAt
) {
}

