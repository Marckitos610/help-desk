package com.helpdesk.application.service;

import com.helpdesk.application.port.in.AuthUseCase;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.PasswordEncoderPort;
import com.helpdesk.application.port.out.RefreshTokenRepositoryPort;
import com.helpdesk.application.port.out.TokenProviderPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.domain.exception.AutenticacionException;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.domain.model.RefreshToken;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.domain.valueobject.CorreoElectronico;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.OffsetDateTime;
import java.util.HexFormat;
import java.util.UUID;

public class AuthService implements AuthUseCase {

    private final UsuarioRepositoryPort usuarioRepository;
    private final RefreshTokenRepositoryPort refreshTokenRepository;
    private final PasswordEncoderPort passwordEncoder;
    private final TokenProviderPort tokenProvider;
    private final ClockPort clockPort;

    public AuthService(
            UsuarioRepositoryPort usuarioRepository,
            RefreshTokenRepositoryPort refreshTokenRepository,
            PasswordEncoderPort passwordEncoder,
            TokenProviderPort tokenProvider,
            ClockPort clockPort) {
        this.usuarioRepository = usuarioRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
        this.clockPort = clockPort;
    }

    @Override
    public AuthResult login(String correo, String password) {
        String normalizedEmail = new CorreoElectronico(correo).valor();
        Usuario usuario = usuarioRepository.findByCorreo(normalizedEmail)
                .orElseThrow(() -> new AutenticacionException("Credenciales inválidas."));

        if (!usuario.activo() || !passwordEncoder.matches(password, usuario.passwordHash())) {
            throw new AutenticacionException("Credenciales inválidas.");
        }

        return issueTokens(usuario);
    }

    @Override
    public AuthResult refresh(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new AutenticacionException("Refresh token inválido o ausente.");
        }
        String hash = sha256(refreshToken.trim());
        RefreshToken stored = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new AutenticacionException("Refresh token inválido."));

        OffsetDateTime now = clockPort.now();
        if (stored.revocado() || stored.estaVencido(now)) {
            throw new AutenticacionException("Refresh token expirado o revocado.");
        }

        RefreshToken revoked = new RefreshToken(
                stored.id(), stored.usuarioId(), stored.tokenHash(), stored.expiraEn(), true, stored.createdAt());
        refreshTokenRepository.save(revoked);

        Usuario usuario = usuarioRepository.findById(stored.usuarioId())
                .orElseThrow(() -> new AutenticacionException("Usuario no encontrado."));
        if (!usuario.activo()) {
            throw new AutenticacionException("Usuario inactivo.");
        }

        return issueTokens(usuario);
    }

    @Override
    public Usuario me(Long usuarioId) {
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado."));
    }

    private AuthResult issueTokens(Usuario usuario) {
        OffsetDateTime now = clockPort.now();
        String accessToken = tokenProvider.generateAccessToken(usuario);
        String rawRefreshToken = UUID.randomUUID().toString();
        RefreshToken newRefresh = new RefreshToken(
                null,
                usuario.id(),
                sha256(rawRefreshToken),
                now.plusSeconds(tokenProvider.getRefreshTokenExpirationSeconds()),
                false,
                now);
        refreshTokenRepository.save(newRefresh);

        return new AuthResult(
                accessToken,
                rawRefreshToken,
                tokenProvider.getAccessTokenExpirationSeconds(),
                usuario);
    }

    public static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encoded = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(encoded);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }
}

