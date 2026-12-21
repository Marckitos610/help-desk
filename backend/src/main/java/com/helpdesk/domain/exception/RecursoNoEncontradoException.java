package com.helpdesk.domain.exception;

/**
 * Thrown when a requested domain entity does not exist.
 */
public class RecursoNoEncontradoException extends DomainException {

    public RecursoNoEncontradoException(String message) {
        super("resource-not-found", message);
    }
}

