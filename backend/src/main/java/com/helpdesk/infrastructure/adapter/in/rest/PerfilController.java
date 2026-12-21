package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.in.AuthUseCase;
import com.helpdesk.infrastructure.adapter.in.rest.dto.AuthDtos.UsuarioPerfilDto;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.adapter.ActividadAdminAdapter;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/v1/usuarios/me")
public class PerfilController {
    private final AuthUseCase authUseCase;
    private final UsuarioJpaRepository usuarios;
    private final ActividadAdminAdapter actividad;

    public PerfilController(AuthUseCase authUseCase, UsuarioJpaRepository usuarios, ActividadAdminAdapter actividad) {
        this.authUseCase = authUseCase;
        this.usuarios = usuarios;
        this.actividad = actividad;
    }

    public record DescripcionRequest(@Size(max = 160) String descripcion) {}

    @GetMapping
    public UsuarioPerfilDto obtener(@AuthenticationPrincipal AuthenticatedUser user) {
        return UsuarioPerfilDto.from(authUseCase.me(user.id()));
    }

    @PutMapping
    @Transactional
    @ResponseStatus(HttpStatus.OK)
    public UsuarioPerfilDto actualizar(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody DescripcionRequest request, HttpServletRequest httpRequest) {
        var entidad = usuarios.findById(user.id())
                .orElseThrow(() -> new com.helpdesk.domain.exception.RecursoNoEncontradoException(
                        "Usuario no encontrado."));
        String descripcion = request.descripcion() == null ? null : request.descripcion().trim();
        entidad.setDescripcion(descripcion == null || descripcion.isEmpty() ? null : descripcion);
        usuarios.save(entidad);
        actividad.registrar(user.id(), "USUARIO_EDITADO", "Actualizó la descripción de su perfil.",
                "perfil", user.id(), httpRequest);
        return UsuarioPerfilDto.from(authUseCase.me(user.id()));
    }
}
