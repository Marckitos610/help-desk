package com.helpdesk.application.service;

import com.helpdesk.application.port.in.SlaMaintenanceUseCase;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.ConfiguracionSlaPort;
import com.helpdesk.application.port.out.HistorialRepositoryPort;
import com.helpdesk.application.port.out.NotificacionRepositoryPort;
import com.helpdesk.application.port.out.TicketRepositoryPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.domain.model.Notificacion;
import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.model.TicketHistorial;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.domain.service.CalculoSlaDomainService;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.HorarioLaboral;
import com.helpdesk.domain.valueobject.TipoMovimiento;
import java.time.OffsetDateTime;
import java.util.List;

public class SlaMaintenanceService implements SlaMaintenanceUseCase {

    private final TicketRepositoryPort ticketRepository;
    private final UsuarioRepositoryPort usuarioRepository;
    private final NotificacionRepositoryPort notificacionRepository;
    private final HistorialRepositoryPort historialRepository;
    private final ConfiguracionSlaPort configuracionSla;
    private final ClockPort clockPort;
    private final CalculoSlaDomainService calculoSla;

    public SlaMaintenanceService(
            TicketRepositoryPort ticketRepository,
            UsuarioRepositoryPort usuarioRepository,
            NotificacionRepositoryPort notificacionRepository,
            HistorialRepositoryPort historialRepository,
            ConfiguracionSlaPort configuracionSla,
            ClockPort clockPort,
            CalculoSlaDomainService calculoSla) {
        this.ticketRepository = ticketRepository;
        this.usuarioRepository = usuarioRepository;
        this.notificacionRepository = notificacionRepository;
        this.historialRepository = historialRepository;
        this.configuracionSla = configuracionSla;
        this.clockPort = clockPort;
        this.calculoSla = calculoSla;
    }

    @Override
    public int procesarAlertasSlaPorVencer() {
        OffsetDateTime ahora = clockPort.now();
        HorarioLaboral horario = configuracionSla.obtenerHorarioLaboral();
        List<Ticket> candidatos = ticketRepository.findActivosNoAlertados();
        int count = 0;

        for (Ticket ticket : candidatos) {
            boolean porVencer = calculoSla.estaPorVencer(
                    ticket.estado(),
                    ticket.createdAt(),
                    ticket.fechaLimiteSla(),
                    ticket.prioridad().tiempoObjetivoMinutos(),
                    ahora,
                    horario);
            if (!porVencer) {
                continue;
            }
            if (ticket.asignadoA() != null) {
                notificacionRepository.save(new Notificacion(
                        null,
                        ticket.asignadoA().id(),
                        ticket.id(),
                        ticket.folio(),
                        "Ticket próximo a vencer",
                        "El ticket " + ticket.folio() + " ha alcanzado el "
                                + horario.porcentajeAlertaPorVencer() + "% de su tiempo SLA.",
                        false,
                        ahora));
            } else {
                List<Usuario> agentes = usuarioRepository.findActivosByAreaId(ticket.area().id());
                for (Usuario agente : agentes) {
                    notificacionRepository.save(new Notificacion(
                            null,
                            agente.id(),
                            ticket.id(),
                            ticket.folio(),
                            "Ticket próximo a vencer",
                            "El ticket " + ticket.folio() + " ha alcanzado el "
                                    + horario.porcentajeAlertaPorVencer() + "% de su tiempo SLA.",
                            false,
                            ahora));
                }
            }
            ticketRepository.save(new Ticket(
                    ticket.id(), ticket.folio(), ticket.asunto(), ticket.descripcion(), ticket.estado(),
                    ticket.solicitante(), ticket.area(), ticket.tipoIncidencia(), ticket.prioridad(),
                    ticket.asignadoA(), ticket.fechaLimiteSla(), ticket.fechaPrimeraRespuesta(),
                    ticket.fechaResolucion(), ticket.fechaCierre(), true, ticket.createdAt(), ahora));
            count++;
        }
        return count;
    }

    @Override
    public int procesarAutocierreTicketsResueltos() {
        OffsetDateTime ahora = clockPort.now();
        HorarioLaboral horario = configuracionSla.obtenerHorarioLaboral();
        long limiteMinutos = horario.horasHabilesAutocierre() * 60L;
        List<Ticket> resueltos = ticketRepository.findResueltosSinEvaluacion();
        int count = 0;

        for (Ticket ticket : resueltos) {
            if (ticket.fechaResolucion() == null) {
                continue;
            }
            long transcurridos = calculoSla.calcularMinutosHabilesTranscurridos(
                    ticket.fechaResolucion(), ahora, horario);
            if (transcurridos < limiteMinutos) {
                continue;
            }
            ticketRepository.save(new Ticket(
                    ticket.id(), ticket.folio(), ticket.asunto(), ticket.descripcion(),
                    EstadoTicket.CERRADA,
                    ticket.solicitante(), ticket.area(), ticket.tipoIncidencia(), ticket.prioridad(),
                    ticket.asignadoA(), ticket.fechaLimiteSla(), ticket.fechaPrimeraRespuesta(),
                    ticket.fechaResolucion(), ahora, ticket.alertaPorVencerEnviada(),
                    ticket.createdAt(), ahora));

            historialRepository.save(new TicketHistorial(
                    null,
                    ticket.id(),
                    ticket.solicitante().id(),
                    ticket.solicitante().nombreCompleto(),
                    TipoMovimiento.CIERRE_AUTOMATICO,
                    EstadoTicket.RESUELTA.name(),
                    EstadoTicket.CERRADA.name(),
                    "Cierre automático tras " + horario.horasHabilesAutocierre() + " horas hábiles sin respuesta.",
                    ahora));
            count++;
        }
        return count;
    }
}

