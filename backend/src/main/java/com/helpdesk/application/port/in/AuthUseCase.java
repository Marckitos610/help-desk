package com.helpdesk.application.port.in;

import com.helpdesk.domain.model.Usuario;

public interface AuthUseCase {

    AuthResult login(String correo, String password);

    AuthResult refresh(String refreshToken);

    Usuario me(Long usuarioId);

    record AuthResult(
            String accessToken,
            String refreshToken,
            long expiresIn,
            Usuario usuario
    ) {
    }
}

