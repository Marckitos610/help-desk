package com.helpdesk.domain.exception;

import java.util.Map;

/**
 * Thrown when a business validation rule fails (HTTP 400).
 */
public class ReglaNegocioException extends DomainException {

    private final Map<String, String> fieldErrors;

    public ReglaNegocioException(String message) {
        this(message, Map.of());
    }

    public ReglaNegocioException(String message, Map<String, String> fieldErrors) {
        super("validation-error", message);
        this.fieldErrors = fieldErrors == null ? Map.of() : Map.copyOf(fieldErrors);
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}

