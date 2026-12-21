package com.helpdesk.domain.model;

import java.time.OffsetDateTime;

public record Usuario(
        Long id,
        String nombreCompleto,
        String correo,
        String passwordHash,
        Rol rol,
        Area area,
        boolean activo,
        OffsetDateTime createdAt,
        String descripcion
) {
    public Usuario(Long id, String nombreCompleto, String correo, String passwordHash, Rol rol,
            Area area, boolean activo, OffsetDateTime createdAt) {
        this(id, nombreCompleto, correo, passwordHash, rol, area, activo, createdAt, null);
    }
}

