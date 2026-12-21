package com.helpdesk.unit;

import static org.assertj.core.api.Assertions.assertThat;

import com.helpdesk.domain.exception.ConflictoException;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.domain.exception.TransicionEstadoInvalidaException;
import com.helpdesk.infrastructure.adapter.in.rest.GlobalExceptionHandler;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Map;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;

@Tag("unit")
class GlobalExceptionHandlerTest {

    private final Clock fixedClock = Clock.fixed(
            Instant.parse("2026-11-23T21:35:00Z"),
            ZoneId.of("America/Mazatlan"));

    private final GlobalExceptionHandler handler =
            new GlobalExceptionHandler(fixedClock, "https://api.helpdesk.com/errors");

    @Test
    void shouldReturn400ProblemDetailWithFieldErrorsForReglaNegocioException() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/v1/tickets");
        ReglaNegocioException ex = new ReglaNegocioException(
                "Datos inválidos",
                Map.of("asunto", "No debe estar vacío"));

        ResponseEntity<ProblemDetail> response = handler.handleBusinessRule(ex, request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        ProblemDetail body = response.getBody();
        assertThat(body).isNotNull();
        assertThat(body.getType().toString()).isEqualTo("https://api.helpdesk.com/errors/validation-error");
        assertThat(body.getInstance().toString()).isEqualTo("/api/v1/tickets");
        assertThat(body.getProperties()).containsKey("timestamp");
        assertThat(body.getProperties().get("timestamp").toString()).endsWith("-07:00");
        assertThat(body.getProperties().get("errors")).isEqualTo(Map.of("asunto", "No debe estar vacío"));
    }

    @Test
    void shouldReturn422ProblemDetailForTransicionEstadoInvalida() {
        MockHttpServletRequest request = new MockHttpServletRequest("PATCH", "/api/v1/tickets/1/estado");
        ResponseEntity<ProblemDetail> response = handler.handleInvalidStateTransition(
                new TransicionEstadoInvalidaException("No se puede pasar de ABIERTA a CERRADA"),
                request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getType().toString())
                .isEqualTo("https://api.helpdesk.com/errors/invalid-state-transition");
    }

    @Test
    void shouldReturn404And409ProblemDetails() {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/tickets/999");

        ResponseEntity<ProblemDetail> notFound = handler.handleNotFound(
                new RecursoNoEncontradoException("Ticket no encontrado"), request);
        ResponseEntity<ProblemDetail> conflict = handler.handleConflict(
                new ConflictoException("Correo duplicado"), request);

        assertThat(notFound.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(conflict.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    }
}

