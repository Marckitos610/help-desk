package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.infrastructure.adapter.out.persistence.adapter.ActividadAdminAdapter;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.RefreshTokenJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/usuarios/me/contrasena")
public class CredencialesController {
    private final UsuarioJpaRepository usuarios;
    private final RefreshTokenJpaRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final ActividadAdminAdapter actividad;

    public CredencialesController(UsuarioJpaRepository usuarios, RefreshTokenJpaRepository refreshTokens,
            PasswordEncoder passwordEncoder, ActividadAdminAdapter actividad) {
        this.usuarios = usuarios;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.actividad = actividad;
    }

    public record CambioContrasenaRequest(
            @NotBlank String contrasenaActual,
            @NotBlank @Size(min = 8, max = 128)
            @Pattern(regexp = "(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).*",
                    message = "La contraseña nueva debe tener mayúscula, minúscula y número")
            String contrasenaNueva) {}

    @PutMapping
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cambiar(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CambioContrasenaRequest solicitud, HttpServletRequest request) {
        var cuenta = usuarios.findById(user.id())
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado."));
        if (!passwordEncoder.matches(solicitud.contrasenaActual(), cuenta.getPasswordHash())) {
            throw new ReglaNegocioException("La contraseña actual no es correcta.",
                    Map.of("contrasenaActual", "La contraseña actual no es correcta."));
        }
        if (passwordEncoder.matches(solicitud.contrasenaNueva(), cuenta.getPasswordHash())) {
            throw new ReglaNegocioException("La contraseña nueva debe ser diferente a la actual.",
                    Map.of("contrasenaNueva", "Elige una contraseña diferente."));
        }
        cuenta.setPasswordHash(passwordEncoder.encode(solicitud.contrasenaNueva()));
        usuarios.save(cuenta);
        refreshTokens.revokeAllByUsuarioId(user.id());
        actividad.registrar(user.id(), "CAMBIO_CONTRASENA", "Actualizó su contraseña.",
                "usuario", user.id(), request);
    }
}
