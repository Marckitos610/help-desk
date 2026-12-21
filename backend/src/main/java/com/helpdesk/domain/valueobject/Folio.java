package com.helpdesk.domain.valueobject;

public record Folio(String valor) {

    public static Folio generar(String prefix, int year, long sequenceNumber) {
        String cleanPrefix = (prefix == null || prefix.isBlank()) ? "TCK" : prefix.trim().toUpperCase();
        return new Folio(String.format("%s-%d-%05d", cleanPrefix, year, sequenceNumber));
    }
}

