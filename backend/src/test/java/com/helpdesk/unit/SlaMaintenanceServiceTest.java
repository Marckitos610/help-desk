package com.helpdesk.unit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.ConfiguracionSlaPort;
import com.helpdesk.application.port.out.HistorialRepositoryPort;
import com.helpdesk.application.port.out.NotificacionRepositoryPort;
import com.helpdesk.application.port.out.TicketRepositoryPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.application.service.SlaMaintenanceService;
import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.model.TipoIncidencia;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.domain.service.CalculoSlaDomainService;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.HorarioLaboral;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@Tag("unit")
@ExtendWith(MockitoExtension.class)
class SlaMaintenanceServiceTest {

    @Mock private TicketRepositoryPort ticketRepository;
    @Mock private UsuarioRepositoryPort usuarioRepository;
    @Mock private NotificacionRepositoryPort notificacionRepository;
    @Mock private HistorialRepositoryPort historialRepository;
    @Mock private ConfiguracionSlaPort configuracionSla;
    @Mock private ClockPort clockPort;

    private SlaMaintenanceService service;

    private final ZoneOffset mazatlan = ZoneOffset.ofHours(-7);
    private final HorarioLaboral horario = new HorarioLaboral(
            LocalTime.of(7, 0), LocalTime.of(21, 0),
            Set.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
                    DayOfWeek.THURSDAY, DayOfWeek.FRIDAY),
            80, 2);

    private final Rol solRol = new Rol(4L, "SOLICITANTE", "Sol", false, false, false);
    private final Rol agRol = new Rol(3L, "AGENTE", "Ag", true, false, false);
    private final Area area = new Area(1L, "Soporte", "Soporte", true, OffsetDateTime.now(mazatlan));
    private final TipoIncidencia tipo = new TipoIncidencia(1L, 1L, "Acceso", "Acceso", true);
    private final Prioridad prio = new Prioridad(1L, "Crítica", 1, 100, "#DC2626", true);
    private final Usuario sol = new Usuario(4L, "Sol", "sol@helpdesk.com", "h", solRol, null, true, OffsetDateTime.now(mazatlan));
    private final Usuario ag = new Usuario(3L, "Ag", "ag@helpdesk.com", "h", agRol, area, true, OffsetDateTime.now(mazatlan));

    @BeforeEach
    void setUp() {
        service = new SlaMaintenanceService(
                ticketRepository, usuarioRepository, notificacionRepository,
                historialRepository, configuracionSla, clockPort, new CalculoSlaDomainService());
    }

    @Test
    void shouldEmitWarningNotificationAt80PercentSla() {
        OffsetDateTime created = OffsetDateTime.of(2026, 12, 7, 10, 0, 0, 0, mazatlan);
        OffsetDateTime now = OffsetDateTime.of(2026, 12, 7, 11, 25, 0, 0, mazatlan); // 85% of 100m
        Ticket ticket = new Ticket(1L, "TCK-2026-00001", "Bug", "Desc", EstadoTicket.EN_PROCESO,
                sol, area, tipo, prio, ag, created.plusMinutes(100), created, null, null, false, created, created);

        when(clockPort.now()).thenReturn(now);
        when(configuracionSla.obtenerHorarioLaboral()).thenReturn(horario);
        when(ticketRepository.findActivosNoAlertados()).thenReturn(List.of(ticket));
        when(ticketRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        int alerted = service.procesarAlertasSlaPorVencer();

        assertThat(alerted).isEqualTo(1);
        verify(notificacionRepository).save(any());
        verify(ticketRepository).save(any());
    }

    @Test
    void shouldAutoCloseResolvedTicketsAfterConfiguredBusinessHours() {
        OffsetDateTime resolved = OffsetDateTime.of(2026, 12, 7, 10, 0, 0, 0, mazatlan);
        OffsetDateTime now = OffsetDateTime.of(2026, 12, 7, 12, 30, 0, 0, mazatlan); // 2.5h >= 2h
        Ticket ticket = new Ticket(2L, "TCK-2026-00002", "Bug", "Desc", EstadoTicket.RESUELTA,
                sol, area, tipo, prio, ag, resolved.plusMinutes(100), resolved, resolved, null, false, resolved, resolved);

        when(clockPort.now()).thenReturn(now);
        when(configuracionSla.obtenerHorarioLaboral()).thenReturn(horario);
        when(ticketRepository.findResueltosSinEvaluacion()).thenReturn(List.of(ticket));
        when(ticketRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        int closed = service.procesarAutocierreTicketsResueltos();

        assertThat(closed).isEqualTo(1);
        verify(historialRepository).save(any());
    }
}

