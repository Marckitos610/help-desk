package com.helpdesk.unit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.helpdesk.application.port.in.AdminCatalogosUseCase.CrearUsuarioCommand;
import com.helpdesk.application.port.out.AreaRepositoryPort;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.PasswordEncoderPort;
import com.helpdesk.application.port.out.PrioridadRepositoryPort;
import com.helpdesk.application.port.out.RolRepositoryPort;
import com.helpdesk.application.port.out.TipoIncidenciaRepositoryPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.application.service.AdminCatalogosService;
import com.helpdesk.domain.exception.ConflictoException;
import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.domain.model.Usuario;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@Tag("unit")
@ExtendWith(MockitoExtension.class)
class AdminCatalogosServiceTest {

    @Mock
    private UsuarioRepositoryPort usuarioRepository;
    @Mock
    private RolRepositoryPort rolRepository;
    @Mock
    private AreaRepositoryPort areaRepository;
    @Mock
    private TipoIncidenciaRepositoryPort tipoIncidenciaRepository;
    @Mock
    private PrioridadRepositoryPort prioridadRepository;
    @Mock
    private PasswordEncoderPort passwordEncoder;
    @Mock
    private ClockPort clockPort;

    private AdminCatalogosService service;

    private final OffsetDateTime now = OffsetDateTime.of(2026, 12, 7, 14, 0, 0, 0, ZoneOffset.ofHours(-7));
    private final Rol agenteRol = new Rol(3L, "AGENTE", "Agente operativo", true, false, false);
    private final Rol solicitanteRol = new Rol(4L, "SOLICITANTE", "Solicitante", false, false, false);
    private final Area area = new Area(1L, "Soporte Técnico", "Soporte", true, now);

    @BeforeEach
    void setUp() {
        service = new AdminCatalogosService(
                usuarioRepository,
                rolRepository,
                areaRepository,
                tipoIncidenciaRepository,
                prioridadRepository,
                passwordEncoder,
                clockPort);
    }

    @Test
    void shouldRejectOperativeRoleWithoutAreaId() {
        when(usuarioRepository.existsByCorreo("agente@helpdesk.com")).thenReturn(false);
        when(rolRepository.findById(3L)).thenReturn(Optional.of(agenteRol));

        CrearUsuarioCommand command = new CrearUsuarioCommand(
                "Nuevo Agente", "agente@helpdesk.com", "Secret123!", 3L, null);

        assertThatThrownBy(() -> service.crearUsuario(command))
                .isInstanceOf(ReglaNegocioException.class)
                .satisfies(ex -> assertThat(((ReglaNegocioException) ex).getFieldErrors()).containsKey("areaId"));
    }

    @Test
    void shouldRejectDuplicateEmail() {
        when(usuarioRepository.existsByCorreo("dup@helpdesk.com")).thenReturn(true);

        CrearUsuarioCommand command = new CrearUsuarioCommand(
                "Duplicado", "dup@helpdesk.com", "Secret123!", 4L, null);

        assertThatThrownBy(() -> service.crearUsuario(command))
                .isInstanceOf(ConflictoException.class);
    }

    @Test
    void shouldCreateNonOperativeUserWithoutArea() {
        when(usuarioRepository.existsByCorreo("nuevo@helpdesk.com")).thenReturn(false);
        when(rolRepository.findById(4L)).thenReturn(Optional.of(solicitanteRol));
        when(passwordEncoder.encode("Secret123!")).thenReturn("encoded");
        when(clockPort.now()).thenReturn(now);
        when(usuarioRepository.save(any())).thenAnswer(inv -> {
            Usuario u = inv.getArgument(0);
            return new Usuario(10L, u.nombreCompleto(), u.correo(), u.passwordHash(),
                    u.rol(), u.area(), u.activo(), u.createdAt());
        });

        Usuario created = service.crearUsuario(new CrearUsuarioCommand(
                "Usuario Nuevo", "nuevo@helpdesk.com", "Secret123!", 4L, null));

        assertThat(created.id()).isEqualTo(10L);
        assertThat(created.area()).isNull();
        assertThat(created.activo()).isTrue();
    }

    @Test
    void shouldCreateOperativeUserWithValidArea() {
        when(usuarioRepository.existsByCorreo("agente@helpdesk.com")).thenReturn(false);
        when(rolRepository.findById(3L)).thenReturn(Optional.of(agenteRol));
        when(areaRepository.findById(1L)).thenReturn(Optional.of(area));
        when(passwordEncoder.encode("Secret123!")).thenReturn("encoded");
        when(clockPort.now()).thenReturn(now);
        when(usuarioRepository.save(any())).thenAnswer(inv -> {
            Usuario u = inv.getArgument(0);
            return new Usuario(11L, u.nombreCompleto(), u.correo(), u.passwordHash(),
                    u.rol(), u.area(), u.activo(), u.createdAt());
        });

        Usuario created = service.crearUsuario(new CrearUsuarioCommand(
                "Agente", "agente@helpdesk.com", "Secret123!", 3L, 1L));

        assertThat(created.id()).isEqualTo(11L);
        assertThat(created.area()).isEqualTo(area);
    }
}

