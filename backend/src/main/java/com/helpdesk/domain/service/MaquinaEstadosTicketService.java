package com.helpdesk.domain.service;

import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.domain.exception.TransicionEstadoInvalidaException;
import com.helpdesk.domain.valueobject.EstadoTicket;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * Pure domain service enforcing ticket state machine transitions and comment rules.
 */
public class MaquinaEstadosTicketService {

    private static final Map<EstadoTicket, Set<EstadoTicket>> TRANSICIONES_PERMITIDAS = new EnumMap<>(EstadoTicket.class);

    static {
        TRANSICIONES_PERMITIDAS.put(EstadoTicket.ABIERTA, EnumSet.of(
                EstadoTicket.EN_PROCESO, EstadoTicket.EN_ESPERA, EstadoTicket.RESUELTA));
        TRANSICIONES_PERMITIDAS.put(EstadoTicket.EN_PROCESO, EnumSet.of(
                EstadoTicket.ABIERTA, EstadoTicket.EN_ESPERA, EstadoTicket.RESUELTA));
        TRANSICIONES_PERMITIDAS.put(EstadoTicket.EN_ESPERA, EnumSet.of(
                EstadoTicket.ABIERTA, EstadoTicket.EN_PROCESO, EstadoTicket.RESUELTA));
        TRANSICIONES_PERMITIDAS.put(EstadoTicket.RESUELTA, EnumSet.of(
                EstadoTicket.ABIERTA, EstadoTicket.CERRADA));
        TRANSICIONES_PERMITIDAS.put(EstadoTicket.CERRADA, EnumSet.noneOf(EstadoTicket.class));
    }

    public void validarTransicion(EstadoTicket actual, EstadoTicket nuevo, String comentario) {
        if (actual == null || nuevo == null) {
            throw new ReglaNegocioException("El estado actual y el nuevo estado son obligatorios.");
        }
        Set<EstadoTicket> permitidos = TRANSICIONES_PERMITIDAS.getOrDefault(actual, EnumSet.noneOf(EstadoTicket.class));
        if (!permitidos.contains(nuevo)) {
            throw new TransicionEstadoInvalidaException(
                    "Transición de estado no permitida: " + actual + " -> " + nuevo);
        }
        boolean requiereComentario = (nuevo == EstadoTicket.EN_ESPERA)
                || (nuevo == EstadoTicket.ABIERTA && actual != EstadoTicket.ABIERTA);
        if (requiereComentario && (comentario == null || comentario.isBlank())) {
            throw new ReglaNegocioException(
                    "El comentario es obligatorio al pasar a " + nuevo + ".",
                    Map.of("comentario", "Es obligatorio para cambiar al estado " + nuevo));
        }
    }
}

