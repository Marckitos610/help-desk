package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.out.FileStoragePort;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.UsuarioJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import java.util.Arrays;
import java.util.Set;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/usuarios/{usuarioId}")
public class PerfilPublicoController {
    private static final Set<String> TIPOS_IMAGEN = Set.of("image/png", "image/jpeg", "image/webp");
    private static final String PORTADA_PREDETERMINADA = "bg-gradient-to-r from-primary to-primary/60";
    private static final Set<String> ROLES_GLOBALES = Set.of("ADMIN", "SUPERVISOR");

    private final UsuarioJpaRepository usuarios;
    private final FileStoragePort archivos;
    private final JdbcTemplate jdbc;

    public PerfilPublicoController(UsuarioJpaRepository usuarios, FileStoragePort archivos, JdbcTemplate jdbc) {
        this.usuarios = usuarios;
        this.archivos = archivos;
        this.jdbc = jdbc;
    }

    public record RolPublico(Long id, String nombre, boolean esAreaOperativa, boolean alcanceGlobal) {}
    public record AreaPublica(Long id, String nombre) {}
    public record PerfilPublico(String estado, Long id, String nombres, String apellidoPaterno,
            String apellidoMaterno, String nombreCompleto, RolPublico rol, AreaPublica area,
            String descripcion, String portada, boolean fotoDisponible, boolean portadaComoArchivo,
            int peticionesAtendidasEsteMes) {}

    @GetMapping("/perfil-publico")
    public PerfilPublico obtener(@PathVariable Long usuarioId) {
        var usuario = buscar(usuarioId);
        if (!usuario.isActivo()) {
            return new PerfilPublico("INACTIVO", usuarioId, null, null, null, null, null, null,
                    null, null, false, false, 0);
        }
        String nombre = usuario.getNombreCompleto().trim();
        String[] partes = nombre.isEmpty() ? new String[0] : nombre.split("\\s+");
        int inicioApellidos = Math.max(1, partes.length - 2);
        String nombres = partes.length == 0 ? "" : String.join(" ", Arrays.copyOfRange(partes, 0, inicioApellidos));
        String apellidoPaterno = partes.length > 1 ? partes[partes.length - 2] : "";
        String apellidoMaterno = partes.length > 2 ? partes[partes.length - 1] : null;
        var rolJpa = usuario.getRol();
        var rol = new RolPublico(rolJpa.getId(), rolJpa.getNombre(), rolJpa.isEsAreaOperativa(),
                ROLES_GLOBALES.contains(rolJpa.getNombre()));
        var areaJpa = usuario.getArea();
        var area = areaJpa == null ? null : new AreaPublica(areaJpa.getId(), areaJpa.getNombre());
        Integer atendidas = jdbc.queryForObject(
                "SELECT COUNT(*) FROM tickets WHERE asignado_a_id = ? AND estado IN ('RESUELTA', 'CERRADA') "
                        + "AND date_trunc('month', updated_at) = date_trunc('month', CURRENT_TIMESTAMP)",
                Integer.class, usuarioId);
        return new PerfilPublico("ACTIVO", usuarioId, nombres, apellidoPaterno, apellidoMaterno, nombre,
                rol, area, usuario.getDescripcion(), usuario.getPortadaArchivo() == null
                        ? defaultPortada(usuario) : "", usuario.getFotoArchivo() != null,
                usuario.getPortadaArchivo() != null, atendidas == null ? 0 : atendidas);
    }

    @GetMapping("/foto")
    public ResponseEntity<byte[]> foto(@PathVariable Long usuarioId) {
        var usuario = buscarActivo(usuarioId);
        return imagen(usuario.getFotoArchivo(), usuario.getFotoMimeType());
    }

    @GetMapping("/portada")
    public ResponseEntity<byte[]> portada(@PathVariable Long usuarioId) {
        var usuario = buscarActivo(usuarioId);
        return imagen(usuario.getPortadaArchivo(), usuario.getPortadaMimeType());
    }

    private UsuarioJpaEntity buscar(Long id) {
        return usuarios.findById(id).orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado."));
    }

    private UsuarioJpaEntity buscarActivo(Long id) {
        var usuario = buscar(id);
        if (!usuario.isActivo()) throw new RecursoNoEncontradoException("Usuario no encontrado.");
        return usuario;
    }

    private String defaultPortada(UsuarioJpaEntity usuario) {
        String estilo = usuario.getPortadaEstilo();
        return estilo == null || estilo.isBlank() ? PORTADA_PREDETERMINADA : estilo;
    }

    private ResponseEntity<byte[]> imagen(String nombre, String tipo) {
        if (nombre == null || tipo == null || !TIPOS_IMAGEN.contains(tipo)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagen de perfil no encontrada.");
        }
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(tipo))
                .cacheControl(CacheControl.noStore()).header("X-Content-Type-Options", "nosniff")
                .body(archivos.load(nombre));
    }
}
