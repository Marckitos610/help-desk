package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.Usuario;

public interface TokenProviderPort {
    String generateAccessToken(Usuario usuario);
    long getAccessTokenExpirationSeconds();
    long getRefreshTokenExpirationSeconds();
}

