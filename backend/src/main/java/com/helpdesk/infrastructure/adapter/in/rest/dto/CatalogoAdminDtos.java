package com.helpdesk.infrastructure.adapter.in.rest.dto;

import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.domain.model.TipoIncidencia;
import com.helpdesk.domain.model.Usuario;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.OffsetDateTime;

public final class CatalogoAdminDtos {

    private CatalogoAdminDtos() {
    }

    public record AreaCatalogoDto(Long id, String nombre, String descripcion) {
        public static AreaCatalogoDto from(Area a) {
            return new AreaCatalogoDto(a.id(), a.nombre(), a.descripcion());
        }
    }

    public record TipoIncidenciaCatalogoDto(Long id, Long areaId, String nombre, String descripcion) {
        public static TipoIncidenciaCatalogoDto from(TipoIncidencia t) {
            return new TipoIncidenciaCatalogoDto(t.id(), t.areaId(), t.nombre(), t.descripcion());
        }
    }

    public record PrioridadCatalogoDto(
            Long id, String nombre, int nivelOrden, int tiempoObjetivoMinutos, String colorHex) {
        public static PrioridadCatalogoDto from(Prioridad p) {
            return new PrioridadCatalogoDto(
                    p.id(), p.nombre(), p.nivelOrden(), p.tiempoObjetivoMinutos(), p.colorHex());
        }
    }

    public record UsuarioRequest(
            @NotBlank(message = "El nombre completo es obligatorio")
            String nombreCompleto,
            @NotBlank(message = "El correo es obligatorio")
            @Email(message = "Debe ser un correo electrónico válido")
            String correo,
            String password,
            @NotNull(message = "El rolId es obligatorio")
            Long rolId,
            Long areaId
    ) {
    }

    public record UsuarioAdminDto(
            Long id,
            String nombreCompleto,
            String correo,
            AuthDtos.RolDto rol,
            AuthDtos.AreaSimpleDto area,
            boolean activo,
            OffsetDateTime createdAt
    ) {
        public static UsuarioAdminDto from(Usuario u) {
            return new UsuarioAdminDto(
                    u.id(),
                    u.nombreCompleto(),
                    u.correo(),
                    new AuthDtos.RolDto(u.rol().id(), u.rol().nombre(), u.rol().esAreaOperativa()),
                    u.area() != null ? new AuthDtos.AreaSimpleDto(u.area().id(), u.area().nombre()) : null,
                    u.activo(),
                    u.createdAt());
        }
    }

    public record AreaRequest(
            @NotBlank(message = "El nombre es obligatorio")
            String nombre,
            String descripcion
    ) {
    }

    public record AreaAdminDto(
            Long id, String nombre, String descripcion, boolean activo, OffsetDateTime createdAt) {
        public static AreaAdminDto from(Area a) {
            return new AreaAdminDto(a.id(), a.nombre(), a.descripcion(), a.activo(), a.createdAt());
        }
    }

    public record TipoIncidenciaRequest(
            @NotNull(message = "El areaId es obligatorio")
            Long areaId,
            @NotBlank(message = "El nombre es obligatorio")
            String nombre,
            String descripcion
    ) {
    }

    public record TipoIncidenciaAdminDto(
            Long id, Long areaId, String nombre, String descripcion, boolean activo) {
        public static TipoIncidenciaAdminDto from(TipoIncidencia t) {
            return new TipoIncidenciaAdminDto(t.id(), t.areaId(), t.nombre(), t.descripcion(), t.activo());
        }
    }

    public record PrioridadRequest(
            @NotBlank(message = "El nombre es obligatorio")
            String nombre,
            @NotNull(message = "El tiempoObjetivoMinutos es obligatorio")
            @Positive(message = "El tiempo objetivo debe ser positivo")
            Integer tiempoObjetivoMinutos,
            String colorHex,
            Boolean activo
    ) {
    }

    public record PrioridadAdminDto(
            Long id, String nombre, int nivelOrden, int tiempoObjetivoMinutos, String colorHex, boolean activo) {
        public static PrioridadAdminDto from(Prioridad p) {
            return new PrioridadAdminDto(
                    p.id(), p.nombre(), p.nivelOrden(), p.tiempoObjetivoMinutos(), p.colorHex(), p.activo());
        }
    }

    public record EstadoRequest(
            @NotNull(message = "El campo activo es obligatorio")
            Boolean activo
    ) {
    }

    public record RolAdminDto(
            Long id, String nombre, String descripcion,
            boolean esAreaOperativa, boolean esAdmin, boolean puedeVerTodos) {
        public static RolAdminDto from(Rol r) {
            return new RolAdminDto(
                    r.id(), r.nombre(), r.descripcion(),
                    r.esAreaOperativa(), r.esAdmin(), r.puedeVerTodos());
        }
    }
}

