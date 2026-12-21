package com.helpdesk.unit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.helpdesk.application.port.in.AuthUseCase.AuthResult;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.PasswordEncoderPort;
import com.helpdesk.application.port.out.RefreshTokenRepositoryPort;
import com.helpdesk.application.port.out.TokenProviderPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.application.service.AuthService;
import com.helpdesk.domain.exception.AutenticacionException;
import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.RefreshToken;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.domain.model.Usuario;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@Tag("unit")
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UsuarioRepositoryPort usuarioRepository;
    @Mock
    private RefreshTokenRepositoryPort refreshTokenRepository;
    @Mock
    private PasswordEncoderPort passwordEncoder;
    @Mock
    private TokenProviderPort tokenProvider;
    @Mock
    private ClockPort clockPort;

    private AuthService authService;

    private final OffsetDateTime now = OffsetDateTime.of(2026, 12, 7, 14, 0, 0, 0, ZoneOffset.ofHours(-7));
    private final Rol adminRol = new Rol(1L, "ADMIN", "Admin", true, true, true);
    private final Area area = new Area(1L, "Soporte Técnico", "Soporte", true, now);
    private final Usuario activeUser = new Usuario(
            1L, "Admin", "alex.rivera@helpdesk.com", "$2a$hash", adminRol, area, true, now);

    @BeforeEach
    void setUp() {
        authService = new AuthService(
                usuarioRepository, refreshTokenRepository, passwordEncoder, tokenProvider, clockPort);
    }

    @Test
    void shouldLoginSuccessfullyWithValidCredentials() {
        when(usuarioRepository.findByCorreo("alex.rivera@helpdesk.com")).thenReturn(Optional.of(activeUser));
        when(passwordEncoder.matches("password", "$2a$hash")).thenReturn(true);
        when(clockPort.now()).thenReturn(now);
        when(tokenProvider.generateAccessToken(activeUser)).thenReturn("jwt-access-token");
        when(tokenProvider.getAccessTokenExpirationSeconds()).thenReturn(1800L);
        when(tokenProvider.getRefreshTokenExpirationSeconds()).thenReturn(604800L);
        when(refreshTokenRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AuthResult result = authService.login("alex.rivera@helpdesk.com", "password");

        assertThat(result.accessToken()).isEqualTo("jwt-access-token");
        assertThat(result.refreshToken()).isNotBlank();
        assertThat(result.expiresIn()).isEqualTo(1800L);
        assertThat(result.usuario().id()).isEqualTo(1L);
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void shouldThrowAutenticacionExceptionWhenPasswordIsInvalid() {
        when(usuarioRepository.findByCorreo("admin@helpdesk.com")).thenReturn(Optional.of(activeUser));
        when(passwordEncoder.matches("wrong", "$2a$hash")).thenReturn(false);

        assertThatThrownBy(() -> authService.login("admin@helpdesk.com", "wrong"))
                .isInstanceOf(AutenticacionException.class);
    }

    @Test
    void shouldThrowAutenticacionExceptionWhenUserIsInactive() {
        Usuario inactive = new Usuario(
                2L, "Inactive", "inactive@helpdesk.com", "$2a$hash", adminRol, area, false, now);
        when(usuarioRepository.findByCorreo("inactive@helpdesk.com")).thenReturn(Optional.of(inactive));

        assertThatThrownBy(() -> authService.login("inactive@helpdesk.com", "password"))
                .isInstanceOf(AutenticacionException.class);
    }

    @Test
    void shouldRotateRefreshTokenWhenValid() {
        String rawToken = "valid-refresh-token";
        String tokenHash = AuthService.sha256(rawToken);
        RefreshToken stored = new RefreshToken(10L, 1L, tokenHash, now.plusDays(1), false, now.minusDays(1));

        when(refreshTokenRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(stored));
        when(clockPort.now()).thenReturn(now);
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(activeUser));
        when(tokenProvider.generateAccessToken(activeUser)).thenReturn("new-jwt");
        when(tokenProvider.getAccessTokenExpirationSeconds()).thenReturn(1800L);
        when(tokenProvider.getRefreshTokenExpirationSeconds()).thenReturn(604800L);
        when(refreshTokenRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AuthResult result = authService.refresh(rawToken);

        assertThat(result.accessToken()).isEqualTo("new-jwt");
        assertThat(result.refreshToken()).isNotEqualTo(rawToken);
    }

    @Test
    void shouldRejectExpiredOrRevokedRefreshToken() {
        String rawToken = "expired-token";
        RefreshToken expired = new RefreshToken(
                11L, 1L, AuthService.sha256(rawToken), now.minusMinutes(1), false, now.minusDays(2));

        when(refreshTokenRepository.findByTokenHash(AuthService.sha256(rawToken))).thenReturn(Optional.of(expired));
        when(clockPort.now()).thenReturn(now);

        assertThatThrownBy(() -> authService.refresh(rawToken))
                .isInstanceOf(AutenticacionException.class);
    }
}

