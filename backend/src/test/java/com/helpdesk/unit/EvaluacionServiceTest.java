package com.helpdesk.unit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.EvaluacionRepositoryPort;
import com.helpdesk.application.port.out.HistorialRepositoryPort;
import com.helpdesk.application.port.out.TicketRepositoryPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.application.service.EvaluacionService;
import com.helpdesk.domain.exception.ConflictoException;
import com.helpdesk.domain.exception.TransicionEstadoInvalidaException;
import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.model.TicketEvaluacion;
import com.helpdesk.domain.model.TipoIncidencia;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.domain.valueobject.EstadoTicket;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@Tag("unit")
@ExtendWith(MockitoExtension.class)
class EvaluacionServiceTest {

    @Mock private TicketRepositoryPort ticketRepository;
    @Mock private EvaluacionRepositoryPort evaluacionRepository;
    @Mock private HistorialRepositoryPort historialRepository;
    @Mock private UsuarioRepositoryPort usuarioRepository;
    @Mock private ClockPort clockPort;

    private EvaluacionService service;

    private final OffsetDateTime now = OffsetDateTime.of(2026, 12, 7, 15, 0, 0, 0, ZoneOffset.ofHours(-7));
    private final Rol solRol = new Rol(4L, "SOLICITANTE", "Sol", false, false, false);
    private final Area area = new Area(1L, "Soporte", "Soporte", true, now);
    private final TipoIncidencia tipo = new TipoIncidencia(1L, 1L, "Acceso", "Acceso", true);
    private final Prioridad prio = new Prioridad(1L, "Alta", 2, 480, "#EA580C", true);
    private final Usuario solicitante = new Usuario(4L, "Sol", "sol@helpdesk.com", "h", solRol, null, true, now);

    @BeforeEach
    void setUp() {
        service = new EvaluacionService(
                ticketRepository, evaluacionRepository, historialRepository, usuarioRepository, clockPort);
    }

    @Test
    void shouldSaveEvaluationAndCloseResolvedTicket() {
        Ticket resuelto = new Ticket(10L, "TCK-2026-00010", "Asunto", "Desc", EstadoTicket.RESUELTA,
                solicitante, area, tipo, prio, null, now.plusHours(4), now, now, null, false, now.minusHours(2), now);

        when(ticketRepository.findById(10L)).thenReturn(Optional.of(resuelto));
        when(usuarioRepository.findById(4L)).thenReturn(Optional.of(solicitante));
        when(evaluacionRepository.existsByTicketId(10L)).thenReturn(false);
        when(clockPort.now()).thenReturn(now);
        when(evaluacionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(ticketRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        TicketEvaluacion eval = service.evaluarTicket(4L, 10L, 5, "Excelente atención");

        assertThat(eval.calificacion()).isEqualTo(5);
        ArgumentCaptor<Ticket> captor = ArgumentCaptor.forClass(Ticket.class);
        verify(ticketRepository).save(captor.capture());
        assertThat(captor.getValue().estado()).isEqualTo(EstadoTicket.CERRADA);
        assertThat(captor.getValue().fechaCierre()).isEqualTo(now);
    }

    @Test
    void shouldRejectEvaluationWhenTicketIsNotResuelta() {
        Ticket enProceso = new Ticket(10L, "TCK-2026-00010", "Asunto", "Desc", EstadoTicket.EN_PROCESO,
                solicitante, area, tipo, prio, null, now.plusHours(4), now, null, null, false, now.minusHours(2), now);

        when(ticketRepository.findById(10L)).thenReturn(Optional.of(enProceso));
        when(usuarioRepository.findById(4L)).thenReturn(Optional.of(solicitante));

        assertThatThrownBy(() -> service.evaluarTicket(4L, 10L, 5, "Bien"))
                .isInstanceOf(TransicionEstadoInvalidaException.class);
    }

    @Test
    void shouldRejectDuplicateEvaluationWith409() {
        Ticket resuelto = new Ticket(10L, "TCK-2026-00010", "Asunto", "Desc", EstadoTicket.RESUELTA,
                solicitante, area, tipo, prio, null, now.plusHours(4), now, now, null, false, now.minusHours(2), now);

        when(ticketRepository.findById(10L)).thenReturn(Optional.of(resuelto));
        when(usuarioRepository.findById(4L)).thenReturn(Optional.of(solicitante));
        when(evaluacionRepository.existsByTicketId(10L)).thenReturn(true);

        assertThatThrownBy(() -> service.evaluarTicket(4L, 10L, 4, "Ok"))
                .isInstanceOf(ConflictoException.class);
    }
}

