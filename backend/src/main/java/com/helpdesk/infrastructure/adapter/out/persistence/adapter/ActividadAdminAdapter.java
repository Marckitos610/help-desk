package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class ActividadAdminAdapter {
    private final JdbcTemplate jdbc;
    public ActividadAdminAdapter(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public void registrar(Long usuarioId, String accion, String detalle, String entidad,
            Object entidadId, HttpServletRequest request) {
        jdbc.update("INSERT INTO actividad_administrativa(usuario_id, accion, detalle, entidad, entidad_id, ip) "
                        + "VALUES (?, ?, ?, ?, ?, ?)", usuarioId, accion, detalle, entidad,
                entidadId == null ? null : String.valueOf(entidadId),
                request == null ? null : request.getRemoteAddr());
    }
}
