package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.in.NotificacionUseCase;
import com.helpdesk.domain.model.Notificacion;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notificaciones")
@Tag(name = "Notificaciones", description = "Bandeja de notificaciones in-app del usuario")
public class NotificacionController {

    private final NotificacionUseCase notificacionUseCase;

    public NotificacionController(NotificacionUseCase notificacionUseCase) {
        this.notificacionUseCase = notificacionUseCase;
    }

    @GetMapping
    @Operation(summary = "Listar notificaciones y conteo de no leídas")
    public NotificacionesResponse listar(@AuthenticationPrincipal AuthenticatedUser user) {
        var result = notificacionUseCase.listarNotificaciones(user.id());
        return new NotificacionesResponse(
                result.noLeidasCount(),
                result.items().stream().map(NotificacionItemDto::from).toList());
    }

    @PatchMapping("/{id}/leer")
    @Operation(summary = "Marcar una notificación como leída")
    public NotificacionItemDto marcarLeida(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        return NotificacionItemDto.from(notificacionUseCase.marcarLeida(user.id(), id));
    }

    @PatchMapping("/leer-todas")
    @Operation(summary = "Marcar todas las notificaciones del usuario como leídas")
    public void marcarTodasLeidas(@AuthenticationPrincipal AuthenticatedUser user) {
        notificacionUseCase.marcarTodasLeidas(user.id());
    }

    public record NotificacionesResponse(
            long noLeidasCount,
            List<NotificacionItemDto> items
    ) {
    }

    public record NotificacionItemDto(
            Long id,
            Long ticketId,
            String folio,
            String titulo,
            String mensaje,
            boolean leida,
            OffsetDateTime createdAt
    ) {
        public static NotificacionItemDto from(Notificacion n) {
            return new NotificacionItemDto(
                    n.id(), n.ticketId(), n.folio(), n.titulo(), n.mensaje(), n.leida(), n.createdAt());
        }
    }
}

