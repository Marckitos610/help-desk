package com.helpdesk.domain.exception;

/**
 * Thrown when authentication credentials or tokens are invalid or expired (HTTP 401).
 */
public class AutenticacionException extends DomainException {

    public AutenticacionException(String message) {
        super("unauthorized", message);
    }
}

