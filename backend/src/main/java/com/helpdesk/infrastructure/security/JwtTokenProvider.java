package com.helpdesk.infrastructure.security;

import com.helpdesk.application.port.out.TokenProviderPort;
import com.helpdesk.domain.model.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class JwtTokenProvider implements TokenProviderPort {

    private final SecretKey secretKey;
    private final long accessExpirationSeconds;
    private final long refreshExpirationSeconds;
    private final Clock clock;

    public JwtTokenProvider(
            @Value("${app.jwt.secret}") String base64Secret,
            @Value("${app.jwt.access-token-expiration-seconds:1800}") long accessExpirationSeconds,
            @Value("${app.jwt.refresh-token-expiration-seconds:604800}") long refreshExpirationSeconds,
            Clock clock) {
        this.secretKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(base64Secret));
        this.accessExpirationSeconds = accessExpirationSeconds;
        this.refreshExpirationSeconds = refreshExpirationSeconds;
        this.clock = clock;
    }

    @Override
    public String generateAccessToken(Usuario usuario) {
        Instant now = clock.instant();
        Instant exp = now.plusSeconds(accessExpirationSeconds);

        var builder = Jwts.builder()
                .subject(usuario.id().toString())
                .claim("correo", usuario.correo())
                .claim("rol", usuario.rol().nombre())
                .claim("esAdmin", usuario.rol().esAdmin())
                .claim("esAreaOperativa", usuario.rol().esAreaOperativa())
                .claim("puedeVerTodos", usuario.rol().puedeVerTodos())
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(secretKey);

        if (usuario.area() != null) {
            builder.claim("areaId", usuario.area().id());
        }
        return builder.compact();
    }

    public Claims parseClaims(String token) throws JwtException {
        return Jwts.parser()
                .verifyWith(secretKey)
                .clock(() -> Date.from(clock.instant()))
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    @Override
    public long getAccessTokenExpirationSeconds() {
        return accessExpirationSeconds;
    }

    @Override
    public long getRefreshTokenExpirationSeconds() {
        return refreshExpirationSeconds;
    }
}

