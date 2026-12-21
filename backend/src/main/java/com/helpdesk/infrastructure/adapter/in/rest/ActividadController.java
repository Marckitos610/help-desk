package com.helpdesk.infrastructure.adapter.in.rest;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/actividad")
@PreAuthorize("hasRole('ADMIN')")
public class ActividadController {
    private final JdbcTemplate jdbc;
    public ActividadController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record UsuarioActividad(Long id, String nombres, String apellidoPaterno,
            String apellidoMaterno, String nombreCompleto) {}
    public record Registro(Long id, OffsetDateTime fecha, UsuarioActividad usuario, String accion,
            String detalle, String ip, String entidad, String entidadId) {}
    public record Pagina(List<Registro> content, int page, int size, long totalElements,
            int totalPages, boolean last) {}

    @GetMapping
    public Pagina listar(@RequestParam(required = false) String desde,
            @RequestParam(required = false) String hasta,
            @RequestParam(required = false) Long usuarioId,
            @RequestParam(required = false) String accion,
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int tamano) {
        int page = Math.max(0, pagina);
        int size = Math.min(100, Math.max(1, tamano));
        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (desde != null && !desde.isBlank()) { where.append(" AND a.created_at::date >= ?::date"); args.add(desde); }
        if (hasta != null && !hasta.isBlank()) { where.append(" AND a.created_at::date <= ?::date"); args.add(hasta); }
        if (usuarioId != null) { where.append(" AND a.usuario_id = ?"); args.add(usuarioId); }
        if (accion != null && !accion.isBlank()) { where.append(" AND a.accion = ?"); args.add(accion); }
        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM actividad_administrativa a" + where,
                Long.class, args.toArray());
        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(size); pageArgs.add(page * size);
        List<Registro> rows = jdbc.query("SELECT a.id, a.created_at, a.usuario_id, u.nombre_completo, "
                        + "a.accion, a.detalle, a.ip, a.entidad, a.entidad_id "
                        + "FROM actividad_administrativa a JOIN usuarios u ON u.id = a.usuario_id"
                        + where + " ORDER BY a.created_at DESC, a.id DESC LIMIT ? OFFSET ?",
                (rs, n) -> {
                    String nombre = rs.getString("nombre_completo");
                    return new Registro(rs.getLong("id"), rs.getObject("created_at", OffsetDateTime.class),
                            new UsuarioActividad(rs.getLong("usuario_id"), nombre, "", null, nombre),
                            rs.getString("accion"), rs.getString("detalle"), rs.getString("ip"),
                            rs.getString("entidad"), rs.getString("entidad_id"));
                }, pageArgs.toArray());
        long count = total == null ? 0 : total;
        int pages = (int) Math.ceil((double) count / size);
        return new Pagina(rows, page, size, count, pages, page >= pages - 1);
    }
}
