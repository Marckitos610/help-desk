package com.helpdesk.application.port.in;

import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.domain.model.TipoIncidencia;
import com.helpdesk.domain.model.Usuario;
import java.util.List;

public interface AdminCatalogosUseCase {

    List<Rol> listarRoles();

    List<Usuario> listarUsuarios();

    Usuario crearUsuario(CrearUsuarioCommand command);

    Usuario actualizarUsuario(Long id, ActualizarUsuarioCommand command);

    Usuario cambiarEstadoUsuario(Long id, boolean activo);

    List<Area> listarAreas();

    Area crearArea(String nombre, String descripcion);

    Area actualizarArea(Long id, String nombre, String descripcion);

    Area cambiarEstadoArea(Long id, boolean activo);

    List<TipoIncidencia> listarTiposIncidencia(Long areaId);

    TipoIncidencia crearTipoIncidencia(Long areaId, String nombre, String descripcion);

    TipoIncidencia actualizarTipoIncidencia(Long id, Long areaId, String nombre, String descripcion);

    TipoIncidencia cambiarEstadoTipoIncidencia(Long id, boolean activo);

    List<Prioridad> listarPrioridades();

    Prioridad actualizarPrioridad(Long id, ActualizarPrioridadCommand command);

    record CrearUsuarioCommand(
            String nombreCompleto,
            String correo,
            String password,
            Long rolId,
            Long areaId
    ) {
    }

    record ActualizarUsuarioCommand(
            String nombreCompleto,
            String correo,
            String password,
            Long rolId,
            Long areaId
    ) {
    }

    record ActualizarPrioridadCommand(
            String nombre,
            Integer tiempoObjetivoMinutos,
            String colorHex,
            Boolean activo
    ) {
    }
}

