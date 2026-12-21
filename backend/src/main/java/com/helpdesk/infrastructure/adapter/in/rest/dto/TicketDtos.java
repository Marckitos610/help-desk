package com.helpdesk.infrastructure.adapter.in.rest.dto;

import com.helpdesk.application.port.in.TicketUseCase.TicketDetalle;
import com.helpdesk.application.port.in.TicketUseCase.TicketResumen;
import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.model.TicketAdjunto;
import com.helpdesk.domain.model.TicketComentario;
import com.helpdesk.domain.model.TicketEvaluacion;
import com.helpdesk.domain.model.TicketHistorial;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.PageResult;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.OffsetDateTime;
import java.util.List;

public final class TicketDtos {

    private TicketDtos() {
    }

    public record CrearTicketRequest(
            @NotNull(message = "El areaId es obligatorio")
            Long areaId,
            @NotNull(message = "El tipoIncidenciaId es obligatorio")
            Long tipoIncidenciaId,
            @NotNull(message = "El prioridadId es obligatorio")
            Long prioridadId,
            @NotBlank(message = "El asunto es obligatorio")
            String asunto,
            @NotBlank(message = "La descripción es obligatoria")
            String descripcion
    ) {
    }

    public record CambiarEstadoRequest(
            @NotNull(message = "El nuevoEstado es obligatorio")
            EstadoTicket nuevoEstado,
            String comentario
    ) {
    }

    public record AsignarRequest(
            @NotNull(message = "El asignadoAId es obligatorio")
            Long asignadoAId
    ) {
    }

    public record ReenviarRequest(
            @NotNull(message = "El nuevaAreaId es obligatorio")
            Long nuevaAreaId,
            @NotNull(message = "El nuevoTipoIncidenciaId es obligatorio")
            Long nuevoTipoIncidenciaId,
            @NotBlank(message = "El motivo es obligatorio")
            String motivo
    ) {
    }

    public record ComentarioRequest(
            @NotBlank(message = "El contenido es obligatorio")
            String contenido,
            boolean esNotaInterna
    ) {
    }

    public record IdNombreDto(Long id, String nombre) {
    }

    public record PrioridadSimpleDto(Long id, String nombre, String colorHex) {
    }

    public record SolicitanteSimpleDto(Long id, String nombreCompleto, String rol) {
    }

    public record UsuarioSimpleDto(Long id, String nombreCompleto) {
    }

    public record AdjuntoDto(
            Long id,
            String nombreOriginal,
            String mimeType,
            long tamanoBytes,
            String urlDescarga
    ) {
        public static AdjuntoDto from(TicketAdjunto a) {
            return new AdjuntoDto(
                    a.id(),
                    a.nombreOriginal(),
                    a.mimeType(),
                    a.tamanoBytes(),
                    "/api/v1/tickets/" + a.ticketId() + "/adjuntos/" + a.id());
        }
    }

    public record EvaluacionDto(
            Long id,
            int calificacion,
            String comentario,
            OffsetDateTime createdAt
    ) {
        public static EvaluacionDto from(TicketEvaluacion e) {
            if (e == null) return null;
            return new EvaluacionDto(e.id(), e.calificacion(), e.comentario(), e.createdAt());
        }
    }

    public record TicketResumenResponse(
            Long id,
            String folio,
            String asunto,
            String estado,
            IdNombreDto area,
            IdNombreDto tipoIncidencia,
            PrioridadSimpleDto prioridad,
            SolicitanteSimpleDto solicitante,
            UsuarioSimpleDto asignadoA,
            OffsetDateTime fechaLimiteSla,
            boolean vencido,
            boolean porVencer,
            OffsetDateTime createdAt
    ) {
        public static TicketResumenResponse from(TicketResumen r) {
            Ticket t = r.ticket();
            return new TicketResumenResponse(
                    t.id(),
                    t.folio(),
                    t.asunto(),
                    t.estado().name(),
                    new IdNombreDto(t.area().id(), t.area().nombre()),
                    new IdNombreDto(t.tipoIncidencia().id(), t.tipoIncidencia().nombre()),
                    new PrioridadSimpleDto(t.prioridad().id(), t.prioridad().nombre(), t.prioridad().colorHex()),
                    new SolicitanteSimpleDto(t.solicitante().id(), t.solicitante().nombreCompleto(), t.solicitante().rol().nombre()),
                    t.asignadoA() != null ? new UsuarioSimpleDto(t.asignadoA().id(), t.asignadoA().nombreCompleto()) : null,
                    t.fechaLimiteSla(),
                    r.vencido(),
                    r.porVencer(),
                    t.createdAt());
        }
    }

    public record TicketDetalleResponse(
            Long id,
            String folio,
            String asunto,
            String descripcion,
            String estado,
            SolicitanteSimpleDto solicitante,
            IdNombreDto area,
            IdNombreDto tipoIncidencia,
            PrioridadSimpleDto prioridad,
            UsuarioSimpleDto asignadoA,
            OffsetDateTime fechaLimiteSla,
            boolean vencido,
            boolean porVencer,
            OffsetDateTime createdAt,
            List<AdjuntoDto> adjuntos,
            EvaluacionDto evaluacion
    ) {
        public static TicketDetalleResponse from(TicketDetalle d) {
            Ticket t = d.ticket();
            return new TicketDetalleResponse(
                    t.id(),
                    t.folio(),
                    t.asunto(),
                    t.descripcion(),
                    t.estado().name(),
                    new SolicitanteSimpleDto(t.solicitante().id(), t.solicitante().nombreCompleto(), t.solicitante().rol().nombre()),
                    new IdNombreDto(t.area().id(), t.area().nombre()),
                    new IdNombreDto(t.tipoIncidencia().id(), t.tipoIncidencia().nombre()),
                    new PrioridadSimpleDto(t.prioridad().id(), t.prioridad().nombre(), t.prioridad().colorHex()),
                    t.asignadoA() != null ? new UsuarioSimpleDto(t.asignadoA().id(), t.asignadoA().nombreCompleto()) : null,
                    t.fechaLimiteSla(),
                    d.vencido(),
                    d.porVencer(),
                    t.createdAt(),
                    d.adjuntos().stream().map(AdjuntoDto::from).toList(),
                    EvaluacionDto.from(d.evaluacion()));
        }
    }

    public record ComentarioResponse(
            Long id,
            Long usuarioId,
            String usuario,
            String contenido,
            boolean esNotaInterna,
            OffsetDateTime createdAt
    ) {
        public static ComentarioResponse from(TicketComentario c) {
            return new ComentarioResponse(
                    c.id(), c.usuarioId(), c.usuarioNombre(), c.contenido(), c.esNotaInterna(), c.createdAt());
        }
    }

    public record HistorialResponse(
            Long id,
            String tipoMovimiento,
            String valorAnterior,
            String valorNuevo,
            String motivo,
            String usuario,
            OffsetDateTime createdAt
    ) {
        public static HistorialResponse from(TicketHistorial h) {
            return new HistorialResponse(
                    h.id(),
                    h.tipoMovimiento().name(),
                    h.valorAnterior(),
                    h.valorNuevo(),
                    h.motivo(),
                    h.usuarioNombre(),
                    h.createdAt());
        }
    }

    public record PageResponse<T>(
            List<T> content,
            int page,
            int size,
            long totalElements,
            int totalPages,
            boolean last
    ) {
        public static <S, T> PageResponse<T> from(PageResult<S> p, java.util.function.Function<S, T> mapper) {
            return new PageResponse<>(
                    p.content().stream().map(mapper).toList(),
                    p.page(),
                    p.size(),
                    p.totalElements(),
                    p.totalPages(),
                    p.last());
        }
    }
}

