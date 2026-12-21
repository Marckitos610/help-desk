package com.helpdesk.application.service;

import com.helpdesk.application.port.in.AdminCatalogosUseCase;
import com.helpdesk.application.port.out.AreaRepositoryPort;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.PasswordEncoderPort;
import com.helpdesk.application.port.out.PrioridadRepositoryPort;
import com.helpdesk.application.port.out.RolRepositoryPort;
import com.helpdesk.application.port.out.TipoIncidenciaRepositoryPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.domain.exception.ConflictoException;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.domain.model.TipoIncidencia;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.domain.valueobject.ColorHex;
import com.helpdesk.domain.valueobject.CorreoElectronico;
import java.util.List;
import java.util.Map;

public class AdminCatalogosService implements AdminCatalogosUseCase {

    private final UsuarioRepositoryPort usuarioRepository;
    private final RolRepositoryPort rolRepository;
    private final AreaRepositoryPort areaRepository;
    private final TipoIncidenciaRepositoryPort tipoIncidenciaRepository;
    private final PrioridadRepositoryPort prioridadRepository;
    private final PasswordEncoderPort passwordEncoder;
    private final ClockPort clockPort;

    public AdminCatalogosService(
            UsuarioRepositoryPort usuarioRepository,
            RolRepositoryPort rolRepository,
            AreaRepositoryPort areaRepository,
            TipoIncidenciaRepositoryPort tipoIncidenciaRepository,
            PrioridadRepositoryPort prioridadRepository,
            PasswordEncoderPort passwordEncoder,
            ClockPort clockPort) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.areaRepository = areaRepository;
        this.tipoIncidenciaRepository = tipoIncidenciaRepository;
        this.prioridadRepository = prioridadRepository;
        this.passwordEncoder = passwordEncoder;
        this.clockPort = clockPort;
    }

    @Override
    public List<Rol> listarRoles() {
        return rolRepository.findAll();
    }

    @Override
    public List<Usuario> listarUsuarios() {
        return usuarioRepository.findAll();
    }

    @Override
    public Usuario crearUsuario(CrearUsuarioCommand command) {
        String correo = new CorreoElectronico(command.correo()).valor();
        if (usuarioRepository.existsByCorreo(correo)) {
            throw new ConflictoException("Ya existe un usuario registrado con el correo: " + correo);
        }
        Rol rol = rolRepository.findById(command.rolId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Rol no encontrado con id: " + command.rolId()));

        Area area = resolveAreaForRole(rol, command.areaId());

        Usuario usuario = new Usuario(
                null,
                command.nombreCompleto().trim(),
                correo,
                passwordEncoder.encode(command.password()),
                rol,
                area,
                true,
                clockPort.now());
        return usuarioRepository.save(usuario);
    }

    @Override
    public Usuario actualizarUsuario(Long id, ActualizarUsuarioCommand command) {
        Usuario existing = usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado con id: " + id));
        String correo = new CorreoElectronico(command.correo()).valor();
        if (usuarioRepository.existsByCorreoAndIdNot(correo, id)) {
            throw new ConflictoException("Ya existe otro usuario registrado con el correo: " + correo);
        }
        Rol rol = rolRepository.findById(command.rolId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Rol no encontrado con id: " + command.rolId()));

        Area area = resolveAreaForRole(rol, command.areaId());
        String passwordHash = (command.password() != null && !command.password().isBlank())
                ? passwordEncoder.encode(command.password())
                : existing.passwordHash();

        Usuario updated = new Usuario(
                existing.id(),
                command.nombreCompleto().trim(),
                correo,
                passwordHash,
                rol,
                area,
                existing.activo(),
                existing.createdAt(),
                existing.descripcion());
        return usuarioRepository.save(updated);
    }

    @Override
    public Usuario cambiarEstadoUsuario(Long id, boolean activo) {
        Usuario existing = usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado con id: " + id));
        Usuario updated = new Usuario(
                existing.id(), existing.nombreCompleto(), existing.correo(), existing.passwordHash(),
                existing.rol(), existing.area(), activo, existing.createdAt(), existing.descripcion());
        return usuarioRepository.save(updated);
    }

    @Override
    public List<Area> listarAreas() {
        return areaRepository.findAll();
    }

    @Override
    public Area crearArea(String nombre, String descripcion) {
        String trimmed = nombre.trim();
        if (areaRepository.existsByNombreIgnoreCase(trimmed)) {
            throw new ConflictoException("Ya existe un área con el nombre: " + trimmed);
        }
        return areaRepository.save(new Area(null, trimmed, descripcion, true, clockPort.now()));
    }

    @Override
    public Area actualizarArea(Long id, String nombre, String descripcion) {
        Area existing = areaRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Área no encontrada con id: " + id));
        String trimmed = nombre.trim();
        if (areaRepository.existsByNombreIgnoreCaseAndIdNot(trimmed, id)) {
            throw new ConflictoException("Ya existe otra área con el nombre: " + trimmed);
        }
        return areaRepository.save(new Area(
                existing.id(), trimmed, descripcion, existing.activo(), existing.createdAt()));
    }

    @Override
    public Area cambiarEstadoArea(Long id, boolean activo) {
        Area existing = areaRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Área no encontrada con id: " + id));
        return areaRepository.save(new Area(
                existing.id(), existing.nombre(), existing.descripcion(), activo, existing.createdAt()));
    }

    @Override
    public List<TipoIncidencia> listarTiposIncidencia(Long areaId) {
        return tipoIncidenciaRepository.findAll(areaId);
    }

    @Override
    public TipoIncidencia crearTipoIncidencia(Long areaId, String nombre, String descripcion) {
        areaRepository.findById(areaId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Área no encontrada con id: " + areaId));
        String trimmed = nombre.trim();
        if (tipoIncidenciaRepository.existsByAreaIdAndNombreIgnoreCase(areaId, trimmed)) {
            throw new ConflictoException("Ya existe el tipo de incidencia '" + trimmed + "' en esta área.");
        }
        return tipoIncidenciaRepository.save(new TipoIncidencia(null, areaId, trimmed, descripcion, true));
    }

    @Override
    public TipoIncidencia actualizarTipoIncidencia(Long id, Long areaId, String nombre, String descripcion) {
        TipoIncidencia existing = tipoIncidenciaRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Tipo de incidencia no encontrado con id: " + id));
        areaRepository.findById(areaId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Área no encontrada con id: " + areaId));
        String trimmed = nombre.trim();
        if (tipoIncidenciaRepository.existsByAreaIdAndNombreIgnoreCaseAndIdNot(areaId, trimmed, id)) {
            throw new ConflictoException("Ya existe el tipo de incidencia '" + trimmed + "' en esta área.");
        }
        return tipoIncidenciaRepository.save(new TipoIncidencia(
                existing.id(), areaId, trimmed, descripcion, existing.activo()));
    }

    @Override
    public TipoIncidencia cambiarEstadoTipoIncidencia(Long id, boolean activo) {
        TipoIncidencia existing = tipoIncidenciaRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Tipo de incidencia no encontrado con id: " + id));
        return tipoIncidenciaRepository.save(new TipoIncidencia(
                existing.id(), existing.areaId(), existing.nombre(), existing.descripcion(), activo));
    }

    @Override
    public List<Prioridad> listarPrioridades() {
        return prioridadRepository.findAll();
    }

    @Override
    public Prioridad actualizarPrioridad(Long id, ActualizarPrioridadCommand command) {
        Prioridad existing = prioridadRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Prioridad no encontrada con id: " + id));
        String nombre = command.nombre().trim();
        if (prioridadRepository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new ConflictoException("Ya existe otra prioridad con el nombre: " + nombre);
        }
        if (command.tiempoObjetivoMinutos() == null || command.tiempoObjetivoMinutos() <= 0) {
            throw new ReglaNegocioException(
                    "El tiempo objetivo debe ser mayor a 0 minutos.",
                    Map.of("tiempoObjetivoMinutos", "Debe ser mayor a 0"));
        }
        String colorHex = new ColorHex(command.colorHex()).valor();
        boolean activo = command.activo() != null ? command.activo() : existing.activo();
        return prioridadRepository.save(new Prioridad(
                existing.id(),
                nombre,
                existing.nivelOrden(),
                command.tiempoObjetivoMinutos(),
                colorHex != null ? colorHex : existing.colorHex(),
                activo));
    }

    private Area resolveAreaForRole(Rol rol, Long areaId) {
        if (rol.esAreaOperativa() && areaId == null) {
            throw new ReglaNegocioException(
                    "Los roles de área operativa requieren especificar un área.",
                    Map.of("areaId", "Es obligatorio para el rol " + rol.nombre()));
        }
        if (areaId == null) {
            return null;
        }
        Area area = areaRepository.findById(areaId)
                .orElseThrow(() -> new ReglaNegocioException(
                        "El área seleccionada no existe.",
                        Map.of("areaId", "El área seleccionada no existe")));
        if (!area.activo()) {
            throw new ReglaNegocioException(
                    "El área seleccionada está inactiva.",
                    Map.of("areaId", "El área seleccionada está inactiva"));
        }
        return area;
    }
}

