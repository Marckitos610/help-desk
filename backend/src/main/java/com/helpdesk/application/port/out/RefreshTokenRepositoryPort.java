package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.RefreshToken;
import java.util.Optional;

public interface RefreshTokenRepositoryPort {
    Optional<RefreshToken> findByTokenHash(String tokenHash);
    RefreshToken save(RefreshToken refreshToken);
    void revokeAllByUsuarioId(Long usuarioId);
}

