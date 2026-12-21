package com.helpdesk.domain.exception;

/**
 * Thrown when a ticket state transition violates the state machine (HTTP 422).
 */
public class TransicionEstadoInvalidaException extends DomainException {

    public TransicionEstadoInvalidaException(String message) {
        super("invalid-state-transition", message);
    }
}

