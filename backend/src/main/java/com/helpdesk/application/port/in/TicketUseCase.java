package com.helpdesk.application.port.in;

import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.model.TicketAdjunto;
import com.helpdesk.domain.model.TicketComentario;
import com.helpdesk.domain.model.TicketEvaluacion;
import com.helpdesk.domain.model.TicketHistorial;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.PageResult;
import java.util.List;

public interface TicketUseCase {

    TicketResumen crearTicket(Long solicitanteId, CrearTicketCommand command);

    PageResult<TicketResumen> listarTickets(Long usuarioId, ListarTicketsQuery query);

    TicketDetalle obtenerDetalle(Long usuarioId, Long ticketId);

    TicketResumen cambiarEstado(Long usuarioId, Long ticketId, EstadoTicket nuevoEstado, String comentario);

    TicketResumen asignarTicket(Long usuarioId, Long ticketId, Long asignadoAId);

    TicketResumen reenviarTicket(Long usuarioId, Long ticketId, ReenviarTicketCommand command);

    List<TicketComentario> listarComentarios(Long usuarioId, Long ticketId);

    TicketComentario agregarComentario(Long usuarioId, Long ticketId, AgregarComentarioCommand command);

    List<TicketHistorial> listarHistorial(Long usuarioId, Long ticketId);

    AdjuntoContenido descargarAdjunto(Long usuarioId, Long ticketId, Long adjuntoId);

    record ArchivoUpload(String nombreOriginal, String mimeType, byte[] contenido) {
    }

    record CrearTicketCommand(
            Long areaId,
            Long tipoIncidenciaId,
            Long prioridadId,
            String asunto,
            String descripcion,
            List<ArchivoUpload> archivos
    ) {
    }

    record ListarTicketsQuery(
            String scope,
            EstadoTicket estado,
            Long prioridadId,
            Long areaId,
            String search,
            int page,
            int size,
            String sortField,
            boolean sortDesc
    ) {
    }

    record ReenviarTicketCommand(
            Long nuevaAreaId,
            Long nuevoTipoIncidenciaId,
            String motivo
    ) {
    }

    record AgregarComentarioCommand(
            String contenido,
            boolean esNotaInterna,
            List<ArchivoUpload> archivos
    ) {
    }

    record TicketResumen(
            Ticket ticket,
            boolean vencido,
            boolean porVencer
    ) {
    }

    record TicketDetalle(
            Ticket ticket,
            boolean vencido,
            boolean porVencer,
            List<TicketAdjunto> adjuntos,
            TicketEvaluacion evaluacion
    ) {
    }

    record AdjuntoContenido(
            TicketAdjunto metadata,
            byte[] contenido
    ) {
    }
}

