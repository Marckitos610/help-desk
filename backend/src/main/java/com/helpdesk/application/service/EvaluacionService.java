package com.helpdesk.application.service;

import com.helpdesk.application.port.in.EvaluacionUseCase;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.EvaluacionRepositoryPort;
import com.helpdesk.application.port.out.HistorialRepositoryPort;
import com.helpdesk.application.port.out.TicketRepositoryPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.domain.exception.AccesoDenegadoException;
import com.helpdesk.domain.exception.ConflictoException;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.domain.exception.TransicionEstadoInvalidaException;
import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.model.TicketEvaluacion;
import com.helpdesk.domain.model.TicketHistorial;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.TipoMovimiento;
import java.time.OffsetDateTime;
import java.util.Map;

public class EvaluacionService implements EvaluacionUseCase {

    private final TicketRepositoryPort ticketRepository;
    private final EvaluacionRepositoryPort evaluacionRepository;
    private final HistorialRepositoryPort historialRepository;
    private final UsuarioRepositoryPort usuarioRepository;
    private final ClockPort clockPort;

    public EvaluacionService(
            TicketRepositoryPort ticketRepository,
            EvaluacionRepositoryPort evaluacionRepository,
            HistorialRepositoryPort historialRepository,
            UsuarioRepositoryPort usuarioRepository,
            ClockPort clockPort) {
        this.ticketRepository = ticketRepository;
        this.evaluacionRepository = evaluacionRepository;
        this.historialRepository = historialRepository;
        this.usuarioRepository = usuarioRepository;
        this.clockPort = clockPort;
    }

    @Override
    public TicketEvaluacion evaluarTicket(Long usuarioId, Long ticketId, int calificacion, String comentario) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Ticket no encontrado con id: " + ticketId));
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado: " + usuarioId));

        if (!ticket.solicitante().id().equals(usuario.id())) {
            throw new AccesoDenegadoException("Solo el solicitante del ticket puede evaluarlo.");
        }
        if (ticket.estado() != EstadoTicket.RESUELTA) {
            throw new TransicionEstadoInvalidaException(
                    "Solo se pueden evaluar tickets en estado RESUELTA.");
        }
        if (evaluacionRepository.existsByTicketId(ticketId)) {
            throw new ConflictoException("Este ticket ya fue evaluado anteriormente.");
        }
        if (calificacion < 1 || calificacion > 5) {
            throw new ReglaNegocioException(
                    "La calificación debe estar entre 1 y 5.",
                    Map.of("calificacion", "Debe ser un valor entre 1 y 5"));
        }

        OffsetDateTime ahora = clockPort.now();
        TicketEvaluacion saved = evaluacionRepository.save(new TicketEvaluacion(
                null,
                ticket.id(),
                usuario.id(),
                calificacion,
                comentario != null && !comentario.isBlank() ? comentario.trim() : null,
                ahora));

        ticketRepository.save(new Ticket(
                ticket.id(),
                ticket.folio(),
                ticket.asunto(),
                ticket.descripcion(),
                EstadoTicket.CERRADA,
                ticket.solicitante(),
                ticket.area(),
                ticket.tipoIncidencia(),
                ticket.prioridad(),
                ticket.asignadoA(),
                ticket.fechaLimiteSla(),
                ticket.fechaPrimeraRespuesta(),
                ticket.fechaResolucion(),
                ahora,
                ticket.alertaPorVencerEnviada(),
                ticket.createdAt(),
                ahora));

        historialRepository.save(new TicketHistorial(
                null,
                ticket.id(),
                usuario.id(),
                usuario.nombreCompleto(),
                TipoMovimiento.EVALUACION,
                EstadoTicket.RESUELTA.name(),
                EstadoTicket.CERRADA.name(),
                "Calificación: " + calificacion + "/5",
                ahora));

        return saved;
    }
}

