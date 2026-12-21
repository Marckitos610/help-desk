package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.out.FileStoragePort;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.infrastructure.adapter.out.persistence.adapter.ActividadAdminAdapter;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.UsuarioJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/usuarios/me")
public class AparienciaController {
    private static final int MAX_BYTES = 2 * 1024 * 1024;
    private static final String ESTILO_PREDETERMINADO = "bg-gradient-to-r from-primary to-primary/60";
    private static final List<String> ESTILOS_PERMITIDOS = List.of(
            ESTILO_PREDETERMINADO,
            "bg-gradient-to-r from-primary/90 to-muted",
            "bg-gradient-to-r from-muted-foreground/40 to-muted",
            "bg-gradient-to-r from-secondary to-primary/50",
            "bg-gradient-to-r from-foreground/80 to-muted-foreground",
            "bg-gradient-to-r from-muted to-background");
    private static final List<String> TIPOS_PERMITIDOS = List.of("image/png", "image/jpeg", "image/webp");

    private final UsuarioJpaRepository usuarios;
    private final FileStoragePort archivos;
    private final ActividadAdminAdapter actividad;

    public AparienciaController(UsuarioJpaRepository usuarios, FileStoragePort archivos,
            ActividadAdminAdapter actividad) {
        this.usuarios = usuarios;
        this.archivos = archivos;
        this.actividad = actividad;
    }

    public record AparienciaResponse(boolean fotoDisponible, boolean portadaComoArchivo, String portadaEstilo) {}
    public record EstiloRequest(@NotBlank String estilo) {}

    @GetMapping("/apariencia")
    public AparienciaResponse obtener(@AuthenticationPrincipal AuthenticatedUser user) {
        var cuenta = buscarUsuario(user.id());
        return new AparienciaResponse(cuenta.getFotoArchivo() != null,
                cuenta.getPortadaArchivo() != null, cuenta.getPortadaEstilo());
    }

    @GetMapping("/foto")
    public ResponseEntity<byte[]> foto(@AuthenticationPrincipal AuthenticatedUser user) {
        var cuenta = buscarUsuario(user.id());
        return imagen(cuenta.getFotoArchivo(), cuenta.getFotoMimeType());
    }

    @PutMapping(value = "/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void guardarFoto(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestPart("archivo") MultipartFile archivo, HttpServletRequest request) throws IOException {
        var cuenta = buscarUsuario(user.id());
        validarImagen(archivo);
        String anterior = cuenta.getFotoArchivo();
        cuenta.setFotoArchivo(archivos.store(archivo.getBytes(), archivo.getOriginalFilename(), archivo.getContentType()));
        cuenta.setFotoMimeType(archivo.getContentType());
        usuarios.save(cuenta);
        eliminarAnterior(anterior, cuenta.getFotoArchivo());
        actividad.registrar(user.id(), "USUARIO_EDITADO", "Actualizó su foto de perfil.", "foto de perfil", user.id(), request);
    }

    @DeleteMapping("/foto")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarFoto(@AuthenticationPrincipal AuthenticatedUser user, HttpServletRequest request) {
        var cuenta = buscarUsuario(user.id());
        String anterior = cuenta.getFotoArchivo();
        cuenta.setFotoArchivo(null);
        cuenta.setFotoMimeType(null);
        usuarios.save(cuenta);
        archivos.delete(anterior);
        actividad.registrar(user.id(), "USUARIO_EDITADO", "Quitó su foto de perfil.", "foto de perfil", user.id(), request);
    }

    @GetMapping("/portada")
    public ResponseEntity<byte[]> portada(@AuthenticationPrincipal AuthenticatedUser user) {
        var cuenta = buscarUsuario(user.id());
        return imagen(cuenta.getPortadaArchivo(), cuenta.getPortadaMimeType());
    }

    @PutMapping(value = "/portada", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void guardarPortada(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestPart("archivo") MultipartFile archivo, HttpServletRequest request) throws IOException {
        var cuenta = buscarUsuario(user.id());
        validarImagen(archivo);
        String anterior = cuenta.getPortadaArchivo();
        cuenta.setPortadaArchivo(archivos.store(archivo.getBytes(), archivo.getOriginalFilename(), archivo.getContentType()));
        cuenta.setPortadaMimeType(archivo.getContentType());
        usuarios.save(cuenta);
        eliminarAnterior(anterior, cuenta.getPortadaArchivo());
        actividad.registrar(user.id(), "USUARIO_EDITADO", "Actualizó su portada de perfil.", "portada de perfil", user.id(), request);
    }

    @PutMapping(value = "/portada/estilo", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void guardarEstiloPortada(@AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody EstiloRequest solicitud, HttpServletRequest request) {
        if (!ESTILOS_PERMITIDOS.contains(solicitud.estilo())) {
            throw new IllegalArgumentException("El estilo de portada seleccionado no es válido.");
        }
        var cuenta = buscarUsuario(user.id());
        String anterior = cuenta.getPortadaArchivo();
        cuenta.setPortadaArchivo(null);
        cuenta.setPortadaMimeType(null);
        cuenta.setPortadaEstilo(solicitud.estilo());
        usuarios.save(cuenta);
        archivos.delete(anterior);
        actividad.registrar(user.id(), "USUARIO_EDITADO", "Actualizó el estilo de su portada.", "portada de perfil", user.id(), request);
    }

    @DeleteMapping("/portada")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarPortada(@AuthenticationPrincipal AuthenticatedUser user, HttpServletRequest request) {
        var cuenta = buscarUsuario(user.id());
        String anterior = cuenta.getPortadaArchivo();
        cuenta.setPortadaArchivo(null);
        cuenta.setPortadaMimeType(null);
        cuenta.setPortadaEstilo(ESTILO_PREDETERMINADO);
        usuarios.save(cuenta);
        archivos.delete(anterior);
        actividad.registrar(user.id(), "USUARIO_EDITADO", "Restableció su portada de perfil.", "portada de perfil", user.id(), request);
    }

    private UsuarioJpaEntity buscarUsuario(Long id) {
        return usuarios.findById(id).orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado."));
    }

    private void validarImagen(MultipartFile archivo) {
        if (archivo.isEmpty() || archivo.getSize() > MAX_BYTES) {
            throw new IllegalArgumentException("La imagen debe pesar como máximo 2 MB.");
        }
        String tipo = archivo.getContentType();
        if (tipo == null || !TIPOS_PERMITIDOS.contains(tipo.toLowerCase())) {
            throw new IllegalArgumentException("Usa una imagen PNG, JPG o WEBP.");
        }
    }

    private ResponseEntity<byte[]> imagen(String nombre, String tipo) {
        if (nombre == null || tipo == null || !TIPOS_PERMITIDOS.contains(tipo)) {
            throw new RecursoNoEncontradoException("Imagen de perfil no encontrada.");
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(tipo))
                .cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options", "nosniff")
                .body(archivos.load(nombre));
    }

    private void eliminarAnterior(String anterior, String actual) {
        if (anterior != null && !anterior.equals(actual)) archivos.delete(anterior);
    }
}
