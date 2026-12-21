package com.helpdesk.infrastructure.adapter.in.rest;

import com.helpdesk.application.port.in.TicketUseCase;
import com.helpdesk.application.port.in.TicketUseCase.AdjuntoContenido;
import com.helpdesk.application.port.in.TicketUseCase.AgregarComentarioCommand;
import com.helpdesk.application.port.in.TicketUseCase.ArchivoUpload;
import com.helpdesk.application.port.in.TicketUseCase.CrearTicketCommand;
import com.helpdesk.application.port.in.TicketUseCase.ListarTicketsQuery;
import com.helpdesk.application.port.in.TicketUseCase.ReenviarTicketCommand;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.AsignarRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.CambiarEstadoRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.ComentarioRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.ComentarioResponse;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.CrearTicketRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.HistorialResponse;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.PageResponse;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.ReenviarRequest;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.TicketDetalleResponse;
import com.helpdesk.infrastructure.adapter.in.rest.dto.TicketDtos.TicketResumenResponse;
import com.helpdesk.infrastructure.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/tickets")
@Tag(name = "Tickets", description = "Gestión del ciclo de vida de tickets e incidencias")
public class TicketController {

    private final TicketUseCase ticketUseCase;

    public TicketController(TicketUseCase ticketUseCase) {
        this.ticketUseCase = ticketUseCase;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crear un nuevo ticket con adjuntos opcionales")
    public TicketResumenResponse crearTicket(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestPart("data") CrearTicketRequest data,
            @RequestPart(value = "archivos", required = false) List<MultipartFile> archivos) {
        var result = ticketUseCase.crearTicket(
                user.id(),
                new CrearTicketCommand(
                        data.areaId(),
                        data.tipoIncidenciaId(),
                        data.prioridadId(),
                        data.asunto(),
                        data.descripcion(),
                        toUploads(archivos)));
        return TicketResumenResponse.from(result);
    }

    @GetMapping
    @Operation(summary = "Listar tickets paginados y filtrados según rol (RBAC)")
    public PageResponse<TicketResumenResponse> listarTickets(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) String scope,
            @RequestParam(required = false) EstadoTicket estado,
            @RequestParam(required = false) Long prioridadId,
            @RequestParam(required = false) Long areaId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt,desc") String sort) {
        String[] sortParts = sort.split(",");
        String sortField = sortParts[0];
        boolean sortDesc = sortParts.length < 2 || !"asc".equalsIgnoreCase(sortParts[1]);

        var result = ticketUseCase.listarTickets(
                user.id(),
                new ListarTicketsQuery(
                        scope, estado, prioridadId, areaId, search, page, size, sortField, sortDesc));
        return PageResponse.from(result, TicketResumenResponse::from);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener detalle completo de un ticket")
    public TicketDetalleResponse obtenerDetalle(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        return TicketDetalleResponse.from(ticketUseCase.obtenerDetalle(user.id(), id));
    }

    @PatchMapping("/{id}/estado")
    @Operation(summary = "Cambiar estado de un ticket")
    public TicketResumenResponse cambiarEstado(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody CambiarEstadoRequest request) {
        return TicketResumenResponse.from(ticketUseCase.cambiarEstado(
                user.id(), id, request.nuevoEstado(), request.comentario()));
    }

    @PatchMapping("/{id}/asignar")
    @Operation(summary = "Asignar o reasignar un ticket a un miembro del área operativa")
    public TicketResumenResponse asignarTicket(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody AsignarRequest request) {
        return TicketResumenResponse.from(ticketUseCase.asignarTicket(user.id(), id, request.asignadoAId()));
    }

    @PatchMapping("/{id}/reenviar")
    @Operation(summary = "Reenviar un ticket a otra área")
    public TicketResumenResponse reenviarTicket(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody ReenviarRequest request) {
        return TicketResumenResponse.from(ticketUseCase.reenviarTicket(
                user.id(),
                id,
                new ReenviarTicketCommand(
                        request.nuevaAreaId(),
                        request.nuevoTipoIncidenciaId(),
                        request.motivo())));
    }

    @GetMapping("/{id}/comentarios")
    @Operation(summary = "Listar comentarios del ticket")
    public List<ComentarioResponse> listarComentarios(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        return ticketUseCase.listarComentarios(user.id(), id)
                .stream().map(ComentarioResponse::from).toList();
    }

    @PostMapping(value = "/{id}/comentarios", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Agregar comentario al hilo del ticket")
    public ComentarioResponse agregarComentario(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestPart("data") ComentarioRequest data,
            @RequestPart(value = "archivos", required = false) List<MultipartFile> archivos) {
        var saved = ticketUseCase.agregarComentario(
                user.id(),
                id,
                new AgregarComentarioCommand(data.contenido(), data.esNotaInterna(), toUploads(archivos)));
        return ComentarioResponse.from(saved);
    }

    @GetMapping("/{id}/historial")
    @Operation(summary = "Obtener bitácora inmutable de movimientos del ticket")
    public List<HistorialResponse> listarHistorial(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        return ticketUseCase.listarHistorial(user.id(), id)
                .stream().map(HistorialResponse::from).toList();
    }

    @GetMapping("/{ticketId}/adjuntos/{adjuntoId}")
    @Operation(summary = "Descargar archivo adjunto")
    public ResponseEntity<byte[]> descargarAdjunto(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long ticketId,
            @PathVariable Long adjuntoId) {
        AdjuntoContenido adjunto = ticketUseCase.descargarAdjunto(user.id(), ticketId, adjuntoId);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(adjunto.metadata().mimeType()));
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(adjunto.metadata().nombreOriginal()).build());
        return ResponseEntity.ok().headers(headers).body(adjunto.contenido());
    }

    private List<ArchivoUpload> toUploads(List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            return List.of();
        }
        List<ArchivoUpload> uploads = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file.isEmpty() && (file.getOriginalFilename() == null || file.getOriginalFilename().isBlank())) {
                continue;
            }
            try {
                uploads.add(new ArchivoUpload(
                        file.getOriginalFilename() != null ? file.getOriginalFilename() : "archivo",
                        file.getContentType(),
                        file.getBytes()));
            } catch (IOException e) {
                throw new UncheckedIOException("No se pudo leer el archivo adjunto", e);
            }
        }
        return uploads;
    }
}

