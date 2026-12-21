package com.helpdesk.domain.model;

import java.time.OffsetDateTime;

public record RefreshToken(
        Long id,
        Long usuarioId,
        String tokenHash,
        OffsetDateTime expiraEn,
        boolean revocado,
        OffsetDateTime createdAt
) {
    public boolean estaVencido(OffsetDateTime ahora) {
        return !expiraEn.isAfter(ahora);
    }
}

