package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.in.AdminCatalogosUseCase;
import com.helpdesk.application.port.in.AdminCatalogosUseCase.ActualizarPrioridadCommand;
import com.helpdesk.application.port.in.AdminCatalogosUseCase.ActualizarUsuarioCommand;
import com.helpdesk.application.port.in.AdminCatalogosUseCase.CrearUsuarioCommand;
import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.AreaAdminDto;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.AreaRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.EstadoRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.PrioridadAdminDto;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.PrioridadRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.RolAdminDto;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.TipoIncidenciaAdminDto;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.TipoIncidenciaRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.UsuarioAdminDto;
import com.helpdesk.infrastructure.adapter.in.rest.dto.CatalogoAdminDtos.UsuarioRequest;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.RolJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.adapter.ActividadAdminAdapter;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Administración", description = "Gestión de usuarios, roles y catálogos (exclusivo Admin)")
public class AdminController {

    private final AdminCatalogosUseCase adminUseCase;
    private final RolJpaRepository rolRepository;
    private final ActividadAdminAdapter actividad;

    public AdminController(AdminCatalogosUseCase adminUseCase, RolJpaRepository rolRepository,
            ActividadAdminAdapter actividad) {
        this.adminUseCase = adminUseCase;
        this.rolRepository = rolRepository;
        this.actividad = actividad;
    }

    @GetMapping("/roles")
    @Operation(summary = "Listar roles disponibles")
    public List<RolAdminDto> listarRoles() {
        return adminUseCase.listarRoles().stream().map(RolAdminDto::from).toList();
    }

    public record DescripcionRolRequest(
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 255)
            String descripcion) {}

    @PutMapping("/roles/{id}")
    @Transactional
    @Operation(summary = "Actualizar la descripción de un rol")
    public RolAdminDto actualizarDescripcionRol(
            @PathVariable Long id, @Valid @RequestBody DescripcionRolRequest request,
            @AuthenticationPrincipal AuthenticatedUser user, HttpServletRequest httpRequest) {
        var rol = rolRepository.findById(id)
                .orElseThrow(() -> new com.helpdesk.domain.exception.RecursoNoEncontradoException(
                        "Rol no encontrado con id: " + id));
        rol.setDescripcion(request.descripcion().trim());
        var guardado = rolRepository.save(rol);
        actividad.registrar(user.id(), "CATALOGO_EDITADO", "Actualizó la descripción del rol " + guardado.getNombre() + ".",
                "rol", id, httpRequest);
        return new RolAdminDto(guardado.getId(), guardado.getNombre(), guardado.getDescripcion(),
                guardado.isEsAreaOperativa(), guardado.isEsAdmin(), guardado.isPuedeVerTodos());
    }

    @GetMapping("/usuarios")
    @Operation(summary = "Listar usuarios")
    public List<UsuarioAdminDto> listarUsuarios() {
        return adminUseCase.listarUsuarios().stream().map(UsuarioAdminDto::from).toList();
    }

    @PostMapping("/usuarios")
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crear usuario")
    public UsuarioAdminDto crearUsuario(@Valid @RequestBody UsuarioRequest request,
            @AuthenticationPrincipal AuthenticatedUser user, HttpServletRequest httpRequest) {
        if (request.password() == null || request.password().isBlank()) {
            throw new ReglaNegocioException(
                    "La contraseña es obligatoria al crear un usuario.",
                    Map.of("password", "La contraseña es obligatoria"));
        }
        UsuarioAdminDto creado = UsuarioAdminDto.from(adminUseCase.crearUsuario(new CrearUsuarioCommand(
                request.nombreCompleto(),
                request.correo(),
                request.password(),
                request.rolId(),
                request.areaId())));
        actividad.registrar(user.id(), "USUARIO_CREADO", "Creó el usuario " + creado.nombreCompleto() + ".",
                "usuario", creado.id(), httpRequest);
        return creado;
    }

    @PutMapping("/usuarios/{id}")
    @Transactional
    @Operation(summary = "Actualizar usuario")
    public UsuarioAdminDto actualizarUsuario(
            @PathVariable Long id,
            @Valid @RequestBody UsuarioRequest request,
            @AuthenticationPrincipal AuthenticatedUser user, HttpServletRequest httpRequest) {
        UsuarioAdminDto actualizado = UsuarioAdminDto.from(adminUseCase.actualizarUsuario(id, new ActualizarUsuarioCommand(
                request.nombreCompleto(),
                request.correo(),
                request.password(),
                request.rolId(),
                request.areaId())));
        actividad.registrar(user.id(), "USUARIO_EDITADO", "Actualizó el usuario " + actualizado.nombreCompleto() + ".",
                "usuario", id, httpRequest);
        return actualizado;
    }

    @PatchMapping("/usuarios/{id}/estado")
    @Transactional
    @Operation(summary = "Activar o desactivar usuario")
    public UsuarioAdminDto cambiarEstadoUsuario(
            @PathVariable Long id,
            @Valid @RequestBody EstadoRequest request,
            @AuthenticationPrincipal AuthenticatedUser user, HttpServletRequest httpRequest) {
        UsuarioAdminDto actualizado = UsuarioAdminDto.from(adminUseCase.cambiarEstadoUsuario(id, request.activo()));
        actividad.registrar(user.id(), request.activo() ? "USUARIO_ACTIVADO" : "USUARIO_DESACTIVADO",
                (request.activo() ? "Activó" : "Desactivó") + " el usuario " + actualizado.nombreCompleto() + ".",
                "usuario", id, httpRequest);
        return actualizado;
    }

    @GetMapping("/areas")
    @Operation(summary = "Listar todas las áreas")
    public List<AreaAdminDto> listarAreas() {
        return adminUseCase.listarAreas().stream().map(AreaAdminDto::from).toList();
    }

    @PostMapping("/areas")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crear área")
    public AreaAdminDto crearArea(@Valid @RequestBody AreaRequest request) {
        return AreaAdminDto.from(adminUseCase.crearArea(request.nombre(), request.descripcion()));
    }

    @PutMapping("/areas/{id}")
    @Operation(summary = "Actualizar área")
    public AreaAdminDto actualizarArea(
            @PathVariable Long id,
            @Valid @RequestBody AreaRequest request) {
        return AreaAdminDto.from(adminUseCase.actualizarArea(id, request.nombre(), request.descripcion()));
    }

    @PatchMapping("/areas/{id}/estado")
    @Operation(summary = "Activar o desactivar área")
    public AreaAdminDto cambiarEstadoArea(
            @PathVariable Long id,
            @Valid @RequestBody EstadoRequest request) {
        return AreaAdminDto.from(adminUseCase.cambiarEstadoArea(id, request.activo()));
    }

    @GetMapping("/tipos-incidencia")
    @Operation(summary = "Listar tipos de incidencia (opcionalmente filtrados por área)")
    public List<TipoIncidenciaAdminDto> listarTiposIncidencia(
            @RequestParam(required = false) Long areaId) {
        return adminUseCase.listarTiposIncidencia(areaId)
                .stream().map(TipoIncidenciaAdminDto::from).toList();
    }

    @PostMapping("/tipos-incidencia")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crear tipo de incidencia")
    public TipoIncidenciaAdminDto crearTipoIncidencia(@Valid @RequestBody TipoIncidenciaRequest request) {
        return TipoIncidenciaAdminDto.from(adminUseCase.crearTipoIncidencia(
                request.areaId(), request.nombre(), request.descripcion()));
    }

    @PutMapping("/tipos-incidencia/{id}")
    @Operation(summary = "Actualizar tipo de incidencia")
    public TipoIncidenciaAdminDto actualizarTipoIncidencia(
            @PathVariable Long id,
            @Valid @RequestBody TipoIncidenciaRequest request) {
        return TipoIncidenciaAdminDto.from(adminUseCase.actualizarTipoIncidencia(
                id, request.areaId(), request.nombre(), request.descripcion()));
    }

    @PatchMapping("/tipos-incidencia/{id}/estado")
    @Operation(summary = "Activar o desactivar tipo de incidencia")
    public TipoIncidenciaAdminDto cambiarEstadoTipoIncidencia(
            @PathVariable Long id,
            @Valid @RequestBody EstadoRequest request) {
        return TipoIncidenciaAdminDto.from(
                adminUseCase.cambiarEstadoTipoIncidencia(id, request.activo()));
    }

    @GetMapping("/prioridades")
    @Operation(summary = "Listar todas las prioridades")
    public List<PrioridadAdminDto> listarPrioridades() {
        return adminUseCase.listarPrioridades().stream().map(PrioridadAdminDto::from).toList();
    }

    @PutMapping("/prioridades/{id}")
    @Operation(summary = "Actualizar prioridad y tiempo objetivo SLA")
    public PrioridadAdminDto actualizarPrioridad(
            @PathVariable Long id,
            @Valid @RequestBody PrioridadRequest request) {
        return PrioridadAdminDto.from(adminUseCase.actualizarPrioridad(
                id,
                new ActualizarPrioridadCommand(
                        request.nombre(),
                        request.tiempoObjetivoMinutos(),
                        request.colorHex(),
                        request.activo())));
    }
}

