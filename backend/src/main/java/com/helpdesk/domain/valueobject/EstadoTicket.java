package com.helpdesk.domain.valueobject;

public enum EstadoTicket {
    ABIERTA,
    EN_PROCESO,
    EN_ESPERA,
    RESUELTA,
    CERRADA;

    public boolean esTerminalOFinalizado() {
        return this == RESUELTA || this == CERRADA;
    }
}

