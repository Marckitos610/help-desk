package com.helpdesk.unit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.helpdesk.application.port.in.TicketUseCase.AgregarComentarioCommand;
import com.helpdesk.application.port.in.TicketUseCase.ArchivoUpload;
import com.helpdesk.application.port.in.TicketUseCase.CrearTicketCommand;
import com.helpdesk.application.port.in.TicketUseCase.ReenviarTicketCommand;
import com.helpdesk.application.port.in.TicketUseCase.TicketResumen;
import com.helpdesk.application.port.out.AdjuntoRepositoryPort;
import com.helpdesk.application.port.out.AreaRepositoryPort;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.ComentarioRepositoryPort;
import com.helpdesk.application.port.out.ConfiguracionSlaPort;
import com.helpdesk.application.port.out.EvaluacionRepositoryPort;
import com.helpdesk.application.port.out.FileStoragePort;
import com.helpdesk.application.port.out.HistorialRepositoryPort;
import com.helpdesk.application.port.out.NotificacionRepositoryPort;
import com.helpdesk.application.port.out.PrioridadRepositoryPort;
import com.helpdesk.application.port.out.TicketRepositoryPort;
import com.helpdesk.application.port.out.TipoIncidenciaRepositoryPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.application.service.TicketService;
import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.model.TicketComentario;
import com.helpdesk.domain.model.TipoIncidencia;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.domain.service.CalculoSlaDomainService;
import com.helpdesk.domain.service.MaquinaEstadosTicketService;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.HorarioLaboral;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@Tag("unit")
@ExtendWith(MockitoExtension.class)
class TicketServiceTest {

    @Mock private TicketRepositoryPort ticketRepository;
    @Mock private UsuarioRepositoryPort usuarioRepository;
    @Mock private AreaRepositoryPort areaRepository;
    @Mock private TipoIncidenciaRepositoryPort tipoIncidenciaRepository;
    @Mock private PrioridadRepositoryPort prioridadRepository;
    @Mock private ComentarioRepositoryPort comentarioRepository;
    @Mock private AdjuntoRepositoryPort adjuntoRepository;
    @Mock private HistorialRepositoryPort historialRepository;
    @Mock private EvaluacionRepositoryPort evaluacionRepository;
    @Mock private NotificacionRepositoryPort notificacionRepository;
    @Mock private FileStoragePort fileStorage;
    @Mock private ConfiguracionSlaPort configuracionSla;
    @Mock private ClockPort clockPort;

    private TicketService ticketService;

    private final OffsetDateTime now = OffsetDateTime.of(2026, 12, 7, 10, 0, 0, 0, ZoneOffset.ofHours(-7));
    private final HorarioLaboral horario = new HorarioLaboral(
            LocalTime.of(7, 0), LocalTime.of(21, 0),
            Set.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
                    DayOfWeek.THURSDAY, DayOfWeek.FRIDAY),
            80, 72);

    private final Rol solicitanteRol = new Rol(4L, "SOLICITANTE", "Solicitante", false, false, false);
    private final Rol agenteRol = new Rol(3L, "AGENTE", "Agente", true, false, false);
    private final Area area1 = new Area(1L, "Soporte", "Soporte", true, now);
    private final Area area2 = new Area(2L, "Infraestructura", "Infra", true, now);
    private final TipoIncidencia tipo1 = new TipoIncidencia(10L, 1L, "Acceso", "Acceso", true);
    private final TipoIncidencia tipo2 = new TipoIncidencia(20L, 2L, "Red", "Red", true);
    private final Prioridad alta = new Prioridad(2L, "Alta", 2, 120, "#EA580C", true);
    private final Usuario solicitante = new Usuario(4L, "Solicitante", "sol@helpdesk.com", "h", solicitanteRol, null, true, now);
    private final Usuario agente = new Usuario(3L, "Agente", "ag@helpdesk.com", "h", agenteRol, area1, true, now);

    @BeforeEach
    void setUp() {
        ticketService = new TicketService(
                ticketRepository, usuarioRepository, areaRepository, tipoIncidenciaRepository,
                prioridadRepository, comentarioRepository, adjuntoRepository, historialRepository,
                evaluacionRepository, notificacionRepository, fileStorage, configuracionSla, clockPort,
                new MaquinaEstadosTicketService(), new CalculoSlaDomainService());
    }

    @Test
    void shouldCreateTicketWithFolioAndSlaDeadline() {
        when(usuarioRepository.findById(4L)).thenReturn(Optional.of(solicitante));
        when(areaRepository.findById(1L)).thenReturn(Optional.of(area1));
        when(tipoIncidenciaRepository.findById(10L)).thenReturn(Optional.of(tipo1));
        when(prioridadRepository.findById(2L)).thenReturn(Optional.of(alta));
        when(clockPort.now()).thenReturn(now);
        when(configuracionSla.obtenerHorarioLaboral()).thenReturn(horario);
        when(configuracionSla.obtenerPrefijoFolio()).thenReturn("TCK");
        when(ticketRepository.nextFolioSequence()).thenReturn(42L);
        when(ticketRepository.save(any())).thenAnswer(inv -> {
            Ticket t = inv.getArgument(0);
            return new Ticket(100L, t.folio(), t.asunto(), t.descripcion(), t.estado(), t.solicitante(),
                    t.area(), t.tipoIncidencia(), t.prioridad(), t.asignadoA(), t.fechaLimiteSla(),
                    t.fechaPrimeraRespuesta(), t.fechaResolucion(), t.fechaCierre(),
                    t.alertaPorVencerEnviada(), t.createdAt(), t.updatedAt());
        });

        TicketResumen res = ticketService.crearTicket(4L, new CrearTicketCommand(
                1L, 10L, 2L, "Error 500", "Al guardar perfil", List.of()));

        assertThat(res.ticket().folio()).isEqualTo("TCK-2026-00042");
        assertThat(res.ticket().estado()).isEqualTo(EstadoTicket.ABIERTA);
        assertThat(res.ticket().fechaLimiteSla()).isEqualTo(now.plusMinutes(120));
        verify(historialRepository).save(any());
    }

    @Test
    void shouldRejectMoreThanThreeAttachments() {
        when(usuarioRepository.findById(4L)).thenReturn(Optional.of(solicitante));
        when(areaRepository.findById(1L)).thenReturn(Optional.of(area1));
        when(tipoIncidenciaRepository.findById(10L)).thenReturn(Optional.of(tipo1));
        when(prioridadRepository.findById(2L)).thenReturn(Optional.of(alta));

        ArchivoUpload file = new ArchivoUpload("a.png", "image/png", new byte[]{1, 2, 3});
        CrearTicketCommand cmd = new CrearTicketCommand(
                1L, 10L, 2L, "Asunto", "Desc", List.of(file, file, file, file));

        assertThatThrownBy(() -> ticketService.crearTicket(4L, cmd))
                .isInstanceOf(ReglaNegocioException.class);
    }

    @Test
    void shouldForceEsNotaInternaFalseWhenSolicitanteComments() {
        Ticket ticket = new Ticket(100L, "TCK-2026-00100", "Asunto", "Desc", EstadoTicket.EN_PROCESO,
                solicitante, area1, tipo1, alta, agente, now.plusHours(2), null, null, null, false, now, now);

        when(usuarioRepository.findById(4L)).thenReturn(Optional.of(solicitante));
        when(ticketRepository.findById(100L)).thenReturn(Optional.of(ticket));
        when(clockPort.now()).thenReturn(now);
        when(comentarioRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        TicketComentario saved = ticketService.agregarComentario(
                4L, 100L, new AgregarComentarioCommand("Hola", true, List.of()));

        assertThat(saved.esNotaInterna()).isFalse();
    }

    @Test
    void shouldClearAssigneeAndResetToAbiertaWhenReenviado() {
        Ticket ticket = new Ticket(100L, "TCK-2026-00100", "Asunto", "Desc", EstadoTicket.EN_PROCESO,
                solicitante, area1, tipo1, alta, agente, now.plusHours(2), null, null, null, false, now, now);

        when(usuarioRepository.findById(3L)).thenReturn(Optional.of(agente));
        when(ticketRepository.findById(100L)).thenReturn(Optional.of(ticket));
        when(areaRepository.findById(2L)).thenReturn(Optional.of(area2));
        when(tipoIncidenciaRepository.findById(20L)).thenReturn(Optional.of(tipo2));
        when(clockPort.now()).thenReturn(now);
        when(configuracionSla.obtenerHorarioLaboral()).thenReturn(horario);
        when(ticketRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        TicketResumen res = ticketService.reenviarTicket(
                3L, 100L, new ReenviarTicketCommand(2L, 20L, "Corresponde a Infraestructura"));

        assertThat(res.ticket().area().id()).isEqualTo(2L);
        assertThat(res.ticket().asignadoA()).isNull();
        assertThat(res.ticket().estado()).isEqualTo(EstadoTicket.ABIERTA);
        verify(historialRepository).save(any());
    }
}

