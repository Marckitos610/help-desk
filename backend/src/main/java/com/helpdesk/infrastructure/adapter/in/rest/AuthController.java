package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.in.AuthUseCase;
import com.helpdesk.application.port.in.AuthUseCase.AuthResult;
import com.helpdesk.infrastructure.adapter.in.rest.dto.AuthDtos.AuthResponse;
import com.helpdesk.infrastructure.adapter.in.rest.dto.AuthDtos.LoginRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.AuthDtos.RefreshRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.AuthDtos.UsuarioPerfilDto;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Auth", description = "Autenticación JWT y perfil de sesión")
public class AuthController {

    private final AuthUseCase authUseCase;

    public AuthController(AuthUseCase authUseCase) {
        this.authUseCase = authUseCase;
    }

    @PostMapping("/login")
    @Operation(summary = "Iniciar sesión con correo y contraseña")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return toResponse(authUseCase.login(request.correo(), request.password()));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Renovar accessToken mediante refreshToken")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return toResponse(authUseCase.refresh(request.refreshToken()));
    }

    @GetMapping("/me")
    @Operation(summary = "Obtener perfil del usuario autenticado")
    public UsuarioPerfilDto me(@AuthenticationPrincipal AuthenticatedUser user) {
        return UsuarioPerfilDto.from(authUseCase.me(user.id()));
    }

    private AuthResponse toResponse(AuthResult result) {
        return new AuthResponse(
                result.accessToken(),
                result.refreshToken(),
                "Bearer",
                result.expiresIn(),
                UsuarioPerfilDto.from(result.usuario()));
    }
}

