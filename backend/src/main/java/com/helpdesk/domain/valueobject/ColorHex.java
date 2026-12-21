package com.helpdesk.domain.valueobject;

import com.helpdesk.domain.exception.ReglaNegocioException;
import java.util.Map;
import java.util.regex.Pattern;

public record ColorHex(String valor) {

    private static final Pattern HEX_PATTERN = Pattern.compile("^#[0-9A-Fa-f]{6}$");

    public ColorHex {
        if (valor != null && !valor.isBlank()) {
            String trimmed = valor.trim().toUpperCase();
            if (!HEX_PATTERN.matcher(trimmed).matches()) {
                throw new ReglaNegocioException(
                        "Color hexadecimal inválido.",
                        Map.of("colorHex", "Debe tener formato #RRGGBB"));
            }
            valor = trimmed;
        } else {
            valor = null;
        }
    }
}

