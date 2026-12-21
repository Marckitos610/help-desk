package com.helpdesk.domain.valueobject;

import com.helpdesk.domain.exception.ReglaNegocioException;
import java.util.Map;
import java.util.regex.Pattern;

public record CorreoElectronico(String valor) {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    public CorreoElectronico {
        if (valor == null || valor.isBlank() || !EMAIL_PATTERN.matcher(valor.trim()).matches()) {
            throw new ReglaNegocioException(
                    "Formato de correo electrónico inválido.",
                    Map.of("correo", "Debe ser un correo electrónico válido"));
        }
        valor = valor.trim().toLowerCase();
    }
}

