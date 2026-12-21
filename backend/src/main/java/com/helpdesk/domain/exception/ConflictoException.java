package com.helpdesk.domain.exception;

/**
 * Thrown when an operation conflicts with existing state, e.g., duplicate email or already evaluated ticket (HTTP 409).
 */
public class ConflictoException extends DomainException {

    public ConflictoException(String message) {
        super("conflict", message);
    }
}

