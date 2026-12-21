package com.helpdesk.infrastructure.adapter.in.rest.dto;

import com.helpdesk.domain.model.Usuario;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank(message = "El correo es obligatorio")
            @Email(message = "Debe ser un correo electrónico válido")
            String correo,
            @NotBlank(message = "La contraseña es obligatoria")
            String password
    ) {
    }

    public record RefreshRequest(
            @NotBlank(message = "El refreshToken es obligatorio")
            String refreshToken
    ) {
    }

    public record RolDto(
            Long id,
            String nombre,
            boolean esAreaOperativa
    ) {
    }

    public record AreaSimpleDto(
            Long id,
            String nombre
    ) {
    }

    public record UsuarioPerfilDto(
            Long id,
            String nombreCompleto,
            String correo,
            RolDto rol,
            AreaSimpleDto area,
            String descripcion
    ) {
        public static UsuarioPerfilDto from(Usuario u) {
            return from(u, u.descripcion());
        }

        public static UsuarioPerfilDto from(Usuario u, String descripcion) {
            return new UsuarioPerfilDto(
                    u.id(),
                    u.nombreCompleto(),
                    u.correo(),
                    new RolDto(u.rol().id(), u.rol().nombre(), u.rol().esAreaOperativa()),
                    u.area() != null ? new AreaSimpleDto(u.area().id(), u.area().nombre()) : null,
                    descripcion);
        }
    }

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            String tokenType,
            long expiresIn,
            UsuarioPerfilDto usuario
    ) {
    }
}

