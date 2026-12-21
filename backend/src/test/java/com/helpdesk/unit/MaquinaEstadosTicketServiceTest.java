package com.helpdesk.unit;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.domain.exception.TransicionEstadoInvalidaException;
import com.helpdesk.domain.service.MaquinaEstadosTicketService;
import com.helpdesk.domain.valueobject.EstadoTicket;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class MaquinaEstadosTicketServiceTest {

    private final MaquinaEstadosTicketService service = new MaquinaEstadosTicketService();

    @Test
    void shouldAllowValidTransitions() {
        assertThatCode(() -> service.validarTransicion(EstadoTicket.ABIERTA, EstadoTicket.EN_PROCESO, null))
                .doesNotThrowAnyException();
        assertThatCode(() -> service.validarTransicion(EstadoTicket.EN_PROCESO, EstadoTicket.RESUELTA, "Listo"))
                .doesNotThrowAnyException();
        assertThatCode(() -> service.validarTransicion(EstadoTicket.RESUELTA, EstadoTicket.CERRADA, null))
                .doesNotThrowAnyException();
        assertThatCode(() -> service.validarTransicion(EstadoTicket.RESUELTA, EstadoTicket.ABIERTA, "Sigue fallando"))
                .doesNotThrowAnyException();
    }

    @Test
    void shouldRejectAbiertaDirectToCerradaWith422() {
        assertThatThrownBy(() -> service.validarTransicion(EstadoTicket.ABIERTA, EstadoTicket.CERRADA, null))
                .isInstanceOf(TransicionEstadoInvalidaException.class);
    }

    @Test
    void shouldRejectAnyTransitionFromCerradaWith422() {
        assertThatThrownBy(() -> service.validarTransicion(EstadoTicket.CERRADA, EstadoTicket.ABIERTA, "Reabrir"))
                .isInstanceOf(TransicionEstadoInvalidaException.class);
    }

    @Test
    void shouldRequireCommentWhenMovingToEnEsperaOrReopeningToAbierta() {
        assertThatThrownBy(() -> service.validarTransicion(EstadoTicket.EN_PROCESO, EstadoTicket.EN_ESPERA, " "))
                .isInstanceOf(ReglaNegocioException.class);
        assertThatThrownBy(() -> service.validarTransicion(EstadoTicket.RESUELTA, EstadoTicket.ABIERTA, null))
                .isInstanceOf(ReglaNegocioException.class);
    }
}

