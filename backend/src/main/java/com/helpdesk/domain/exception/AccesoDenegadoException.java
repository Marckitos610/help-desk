package com.helpdesk.domain.exception;

/**
 * Thrown when an authenticated user lacks permission to perform an action (HTTP 403).
 */
public class AccesoDenegadoException extends DomainException {

    public AccesoDenegadoException(String message) {
        super("forbidden", message);
    }
}

