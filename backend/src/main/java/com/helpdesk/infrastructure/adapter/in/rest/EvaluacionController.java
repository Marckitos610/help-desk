package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.in.EvaluacionUseCase;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.EvaluacionDto;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/tickets/{id}/evaluacion")
@Tag(name = "Evaluaciones", description = "Evaluación de satisfacción del servicio")
public class EvaluacionController {

    private final EvaluacionUseCase evaluacionUseCase;

    public EvaluacionController(EvaluacionUseCase evaluacionUseCase) {
        this.evaluacionUseCase = evaluacionUseCase;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Evaluar atención de un ticket resuelto (pasa el ticket a CERRADA)")
    public EvaluacionDto evaluar(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody EvaluacionRequest request) {
        return EvaluacionDto.from(evaluacionUseCase.evaluarTicket(
                user.id(), id, request.calificacion(), request.comentario()));
    }

    public record EvaluacionRequest(
            @NotNull(message = "La calificación es obligatoria")
            @Min(value = 1, message = "La calificación mínima es 1")
            @Max(value = 5, message = "La calificación máxima es 5")
            Integer calificacion,
            String comentario
    ) {
    }
}

