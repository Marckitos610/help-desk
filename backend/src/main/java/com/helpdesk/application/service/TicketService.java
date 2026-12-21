package com.helpdesk.application.service;

import com.helpdesk.application.port.in.TicketUseCase;
import com.helpdesk.application.port.out.AdjuntoRepositoryPort;
import com.helpdesk.application.port.out.AreaRepositoryPort;
import com.helpdesk.application.port.out.ClockPort;
import com.helpdesk.application.port.out.ComentarioRepositoryPort;
import com.helpdesk.application.port.out.ConfiguracionSlaPort;
import com.helpdesk.application.port.out.EvaluacionRepositoryPort;
import com.helpdesk.application.port.out.FileStoragePort;
import com.helpdesk.application.port.out.HistorialRepositoryPort;
import com.helpdesk.application.port.out.NotificacionRepositoryPort;
import com.helpdesk.application.port.out.PrioridadRepositoryPort;
import com.helpdesk.application.port.out.TicketRepositoryPort;
import com.helpdesk.application.port.out.TipoIncidenciaRepositoryPort;
import com.helpdesk.application.port.out.UsuarioRepositoryPort;
import com.helpdesk.domain.exception.AccesoDenegadoException;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.domain.exception.ReglaNegocioException;
import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Notificacion;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.model.TicketAdjunto;
import com.helpdesk.domain.model.TicketComentario;
import com.helpdesk.domain.model.TicketEvaluacion;
import com.helpdesk.domain.model.TicketHistorial;
import com.helpdesk.domain.model.TipoIncidencia;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.domain.service.CalculoSlaDomainService;
import com.helpdesk.domain.service.MaquinaEstadosTicketService;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.FiltroTickets;
import com.helpdesk.domain.valueobject.Folio;
import com.helpdesk.domain.valueobject.HorarioLaboral;
import com.helpdesk.domain.valueobject.PageResult;
import com.helpdesk.domain.valueobject.TipoMovimiento;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class TicketService implements TicketUseCase {

    private static final int MAX_ARCHIVOS = 3;
    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/png", "application/pdf");

    private final TicketRepositoryPort ticketRepository;
    private final UsuarioRepositoryPort usuarioRepository;
    private final AreaRepositoryPort areaRepository;
    private final TipoIncidenciaRepositoryPort tipoIncidenciaRepository;
    private final PrioridadRepositoryPort prioridadRepository;
    private final ComentarioRepositoryPort comentarioRepository;
    private final AdjuntoRepositoryPort adjuntoRepository;
    private final HistorialRepositoryPort historialRepository;
    private final EvaluacionRepositoryPort evaluacionRepository;
    private final NotificacionRepositoryPort notificacionRepository;
    private final FileStoragePort fileStorage;
    private final ConfiguracionSlaPort configuracionSla;
    private final ClockPort clockPort;
    private final MaquinaEstadosTicketService maquinaEstados;
    private final CalculoSlaDomainService calculoSla;

    public TicketService(
            TicketRepositoryPort ticketRepository,
            UsuarioRepositoryPort usuarioRepository,
            AreaRepositoryPort areaRepository,
            TipoIncidenciaRepositoryPort tipoIncidenciaRepository,
            PrioridadRepositoryPort prioridadRepository,
            ComentarioRepositoryPort comentarioRepository,
            AdjuntoRepositoryPort adjuntoRepository,
            HistorialRepositoryPort historialRepository,
            EvaluacionRepositoryPort evaluacionRepository,
            NotificacionRepositoryPort notificacionRepository,
            FileStoragePort fileStorage,
            ConfiguracionSlaPort configuracionSla,
            ClockPort clockPort,
            MaquinaEstadosTicketService maquinaEstados,
            CalculoSlaDomainService calculoSla) {
        this.ticketRepository = ticketRepository;
        this.usuarioRepository = usuarioRepository;
        this.areaRepository = areaRepository;
        this.tipoIncidenciaRepository = tipoIncidenciaRepository;
        this.prioridadRepository = prioridadRepository;
        this.comentarioRepository = comentarioRepository;
        this.adjuntoRepository = adjuntoRepository;
        this.historialRepository = historialRepository;
        this.evaluacionRepository = evaluacionRepository;
        this.notificacionRepository = notificacionRepository;
        this.fileStorage = fileStorage;
        this.configuracionSla = configuracionSla;
        this.clockPort = clockPort;
        this.maquinaEstados = maquinaEstados;
        this.calculoSla = calculoSla;
    }

    @Override
    public TicketResumen crearTicket(Long solicitanteId, CrearTicketCommand command) {
        Usuario solicitante = obtenerUsuario(solicitanteId);
        Area area = areaRepository.findById(command.areaId())
                .filter(Area::activo)
                .orElseThrow(() -> new ReglaNegocioException(
                        "El área seleccionada no existe o está inactiva.",
                        Map.of("areaId", "El área seleccionada no existe o está inactiva")));

        TipoIncidencia tipo = tipoIncidenciaRepository.findById(command.tipoIncidenciaId())
                .filter(t -> t.activo() && t.areaId().equals(area.id()))
                .orElseThrow(() -> new ReglaNegocioException(
                        "El tipo de incidencia no pertenece al área o está inactivo.",
                        Map.of("tipoIncidenciaId", "Tipo de incidencia inválido para el área")));

        Prioridad prioridad = prioridadRepository.findById(command.prioridadId())
                .filter(Prioridad::activo)
                .orElseThrow(() -> new ReglaNegocioException(
                        "La prioridad seleccionada no existe o está inactiva.",
                        Map.of("prioridadId", "La prioridad seleccionada no existe o está inactiva")));

        List<ArchivoUpload> archivos = command.archivos() == null ? List.of() : command.archivos();
        validarArchivos(archivos);

        OffsetDateTime ahora = clockPort.now();
        HorarioLaboral horario = configuracionSla.obtenerHorarioLaboral();
        OffsetDateTime fechaLimiteSla = calculoSla.calcularFechaLimite(
                ahora, prioridad.tiempoObjetivoMinutos(), horario);

        long seq = ticketRepository.nextFolioSequence();
        String folio = Folio.generar(configuracionSla.obtenerPrefijoFolio(), ahora.getYear(), seq).valor();

        Ticket saved = ticketRepository.save(new Ticket(
                null,
                folio,
                command.asunto().trim(),
                command.descripcion().trim(),
                EstadoTicket.ABIERTA,
                solicitante,
                area,
                tipo,
                prioridad,
                null,
                fechaLimiteSla,
                null,
                null,
                null,
                false,
                ahora,
                ahora));

        guardarAdjuntos(saved.id(), null, solicitante.id(), archivos, ahora);

        historialRepository.save(new TicketHistorial(
                null, saved.id(), solicitante.id(), solicitante.nombreCompleto(),
                TipoMovimiento.CREACION, null, EstadoTicket.ABIERTA.name(), null, ahora));

        return toResumen(saved, ahora, horario);
    }

    @Override
    public PageResult<TicketResumen> listarTickets(Long usuarioId, ListarTicketsQuery query) {
        Usuario usuario = obtenerUsuario(usuarioId);
        Long solicitanteFilter = null;
        Long areaFilter = query.areaId();
        Long asignadoFilter = null;

        if (!usuario.rol().puedeVerTodos()) {
            if (usuario.rol().esAreaOperativa()) {
                if ("mios".equalsIgnoreCase(query.scope())) {
                    asignadoFilter = usuario.id();
                } else {
                    areaFilter = usuario.area() != null ? usuario.area().id() : -1L;
                }
            } else {
                solicitanteFilter = usuario.id();
            }
        } else if ("mios".equalsIgnoreCase(query.scope())) {
            asignadoFilter = usuario.id();
        }

        FiltroTickets filtro = new FiltroTickets(
                solicitanteFilter,
                areaFilter,
                asignadoFilter,
                query.estado(),
                query.prioridadId(),
                query.search(),
                Math.max(0, query.page()),
                query.size() <= 0 ? 20 : Math.min(query.size(), 100),
                query.sortField(),
                query.sortDesc());

        PageResult<Ticket> page = ticketRepository.findPaginated(filtro);
        OffsetDateTime ahora = clockPort.now();
        HorarioLaboral horario = configuracionSla.obtenerHorarioLaboral();
        List<TicketResumen> content = page.content().stream()
                .map(t -> toResumen(t, ahora, horario))
                .toList();
        return new PageResult<>(
                content, page.page(), page.size(), page.totalElements(), page.totalPages(), page.last());
    }

    @Override
    public TicketDetalle obtenerDetalle(Long usuarioId, Long ticketId) {
        Usuario usuario = obtenerUsuario(usuarioId);
        Ticket ticket = obtenerTicket(ticketId);
        validarAccesoLectura(usuario, ticket);

        OffsetDateTime ahora = clockPort.now();
        HorarioLaboral horario = configuracionSla.obtenerHorarioLaboral();
        TicketResumen resumen = toResumen(ticket, ahora, horario);
        List<TicketAdjunto> adjuntos = adjuntoRepository.findByTicketId(ticketId);
        TicketEvaluacion evaluacion = evaluacionRepository.findByTicketId(ticketId).orElse(null);

        return new TicketDetalle(
                resumen.ticket(), resumen.vencido(), resumen.porVencer(), adjuntos, evaluacion);
    }

    @Override
    public TicketResumen cambiarEstado(
            Long usuarioId, Long ticketId, EstadoTicket nuevoEstado, String comentario) {
        Usuario usuario = obtenerUsuario(usuarioId);
        Ticket ticket = obtenerTicket(ticketId);
        validarAccesoOperacionEstado(usuario, ticket, nuevoEstado);

        maquinaEstados.validarTransicion(ticket.estado(), nuevoEstado, comentario);

        OffsetDateTime ahora = clockPort.now();
        boolean esOperativo = usuario.rol().esAdmin() || usuario.rol().esAreaOperativa();
        OffsetDateTime primeraResp = ticket.fechaPrimeraRespuesta() == null && esOperativo
                ? ahora
                : ticket.fechaPrimeraRespuesta();
        OffsetDateTime resolucion = nuevoEstado == EstadoTicket.RESUELTA
                ? ahora
                : (nuevoEstado == EstadoTicket.ABIERTA ? null : ticket.fechaResolucion());
        OffsetDateTime cierre = nuevoEstado == EstadoTicket.CERRADA ? ahora : ticket.fechaCierre();

        Ticket updated = ticketRepository.save(new Ticket(
                ticket.id(),
                ticket.folio(),
                ticket.asunto(),
                ticket.descripcion(),
                nuevoEstado,
                ticket.solicitante(),
                ticket.area(),
                ticket.tipoIncidencia(),
                ticket.prioridad(),
                ticket.asignadoA(),
                ticket.fechaLimiteSla(),
                primeraResp,
                resolucion,
                cierre,
                ticket.alertaPorVencerEnviada(),
                ticket.createdAt(),
                ahora));

        historialRepository.save(new TicketHistorial(
                null, ticket.id(), usuario.id(), usuario.nombreCompleto(),
                TipoMovimiento.CAMBIO_ESTADO,
                ticket.estado().name(),
                nuevoEstado.name(),
                comentario != null && !comentario.isBlank() ? comentario.trim() : null,
                ahora));

        if (nuevoEstado == EstadoTicket.RESUELTA || nuevoEstado == EstadoTicket.EN_ESPERA) {
            notificacionRepository.save(new Notificacion(
                    null,
                    ticket.solicitante().id(),
                    ticket.id(),
                    ticket.folio(),
                    "Actualización de ticket " + ticket.folio(),
                    "Tu ticket pasó al estado " + nuevoEstado.name() + ".",
                    false,
                    ahora));
        }

        return toResumen(updated, ahora, configuracionSla.obtenerHorarioLaboral());
    }

    @Override
    public TicketResumen asignarTicket(Long usuarioId, Long ticketId, Long asignadoAId) {
        Usuario actor = obtenerUsuario(usuarioId);
        Ticket ticket = obtenerTicket(ticketId);
        validarRolOperativoOAdmin(actor, ticket);

        Usuario asignado = usuarioRepository.findById(asignadoAId)
                .filter(Usuario::activo)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "Usuario asignado no encontrado o inactivo: " + asignadoAId));

        if (!asignado.rol().esAdmin()) {
            if (!asignado.rol().esAreaOperativa()
                    || asignado.area() == null
                    || !asignado.area().id().equals(ticket.area().id())) {
                throw new ReglaNegocioException(
                        "El usuario asignado debe pertenecer al área operativa del ticket.",
                        Map.of("asignadoAId", "Debe ser un agente activo del área " + ticket.area().nombre()));
            }
        }

        OffsetDateTime ahora = clockPort.now();
        String valorAnterior = ticket.asignadoA() != null ? ticket.asignadoA().nombreCompleto() : "Sin asignar";

        Ticket updated = ticketRepository.save(new Ticket(
                ticket.id(),
                ticket.folio(),
                ticket.asunto(),
                ticket.descripcion(),
                ticket.estado(),
                ticket.solicitante(),
                ticket.area(),
                ticket.tipoIncidencia(),
                ticket.prioridad(),
                asignado,
                ticket.fechaLimiteSla(),
                ticket.fechaPrimeraRespuesta() != null ? ticket.fechaPrimeraRespuesta() : ahora,
                ticket.fechaResolucion(),
                ticket.fechaCierre(),
                ticket.alertaPorVencerEnviada(),
                ticket.createdAt(),
                ahora));

        historialRepository.save(new TicketHistorial(
                null, ticket.id(), actor.id(), actor.nombreCompleto(),
                TipoMovimiento.ASIGNACION,
                valorAnterior,
                asignado.nombreCompleto(),
                null,
                ahora));

        notificacionRepository.save(new Notificacion(
                null,
                asignado.id(),
                ticket.id(),
                ticket.folio(),
                "Ticket asignado: " + ticket.folio(),
                "Se te ha asignado el ticket \"" + ticket.asunto() + "\".",
                false,
                ahora));

        return toResumen(updated, ahora, configuracionSla.obtenerHorarioLaboral());
    }

    @Override
    public TicketResumen reenviarTicket(Long usuarioId, Long ticketId, ReenviarTicketCommand command) {
        Usuario actor = obtenerUsuario(usuarioId);
        Ticket ticket = obtenerTicket(ticketId);
        validarRolOperativoOAdmin(actor, ticket);

        Area nuevaArea = areaRepository.findById(command.nuevaAreaId())
                .filter(Area::activo)
                .orElseThrow(() -> new ReglaNegocioException(
                        "El área destino no existe o está inactiva.",
                        Map.of("nuevaAreaId", "Área destino inválida")));

        TipoIncidencia nuevoTipo = tipoIncidenciaRepository.findById(command.nuevoTipoIncidenciaId())
                .filter(t -> t.activo() && t.areaId().equals(nuevaArea.id()))
                .orElseThrow(() -> new ReglaNegocioException(
                        "El tipo de incidencia no pertenece al área destino o está inactivo.",
                        Map.of("nuevoTipoIncidenciaId", "Tipo de incidencia inválido para el área destino")));

        OffsetDateTime ahora = clockPort.now();
        Ticket updated = ticketRepository.save(new Ticket(
                ticket.id(),
                ticket.folio(),
                ticket.asunto(),
                ticket.descripcion(),
                EstadoTicket.ABIERTA,
                ticket.solicitante(),
                nuevaArea,
                nuevoTipo,
                ticket.prioridad(),
                null,
                ticket.fechaLimiteSla(),
                ticket.fechaPrimeraRespuesta(),
                null,
                null,
                ticket.alertaPorVencerEnviada(),
                ticket.createdAt(),
                ahora));

        historialRepository.save(new TicketHistorial(
                null, ticket.id(), actor.id(), actor.nombreCompleto(),
                TipoMovimiento.REENVIO_AREA,
                ticket.area().nombre(),
                nuevaArea.nombre(),
                command.motivo().trim(),
                ahora));

        return toResumen(updated, ahora, configuracionSla.obtenerHorarioLaboral());
    }

    @Override
    public List<TicketComentario> listarComentarios(Long usuarioId, Long ticketId) {
        Usuario usuario = obtenerUsuario(usuarioId);
        Ticket ticket = obtenerTicket(ticketId);
        validarAccesoLectura(usuario, ticket);

        boolean incluirInternas = !esSolicitanteDelTicket(usuario, ticket)
                && (usuario.rol().esAdmin() || usuario.rol().esAreaOperativa() || usuario.rol().puedeVerTodos());
        return comentarioRepository.findByTicketId(ticketId, incluirInternas);
    }

    @Override
    public TicketComentario agregarComentario(Long usuarioId, Long ticketId, AgregarComentarioCommand command) {
        Usuario usuario = obtenerUsuario(usuarioId);
        Ticket ticket = obtenerTicket(ticketId);
        validarAccesoLectura(usuario, ticket);

        List<ArchivoUpload> archivos = command.archivos() == null ? List.of() : command.archivos();
        validarArchivos(archivos);

        boolean esSolicitante = esSolicitanteDelTicket(usuario, ticket)
                && !usuario.rol().esAdmin()
                && !usuario.rol().esAreaOperativa();
        boolean esNotaInterna = !esSolicitante && command.esNotaInterna();

        OffsetDateTime ahora = clockPort.now();
        TicketComentario saved = comentarioRepository.save(new TicketComentario(
                null,
                ticket.id(),
                usuario.id(),
                usuario.nombreCompleto(),
                command.contenido().trim(),
                esNotaInterna,
                ahora));

        guardarAdjuntos(ticket.id(), saved.id(), usuario.id(), archivos, ahora);

        if ((usuario.rol().esAdmin() || usuario.rol().esAreaOperativa()) && ticket.fechaPrimeraRespuesta() == null) {
            ticketRepository.save(new Ticket(
                    ticket.id(), ticket.folio(), ticket.asunto(), ticket.descripcion(), ticket.estado(),
                    ticket.solicitante(), ticket.area(), ticket.tipoIncidencia(), ticket.prioridad(),
                    ticket.asignadoA(), ticket.fechaLimiteSla(), ahora, ticket.fechaResolucion(),
                    ticket.fechaCierre(), ticket.alertaPorVencerEnviada(), ticket.createdAt(), ahora));
        }

        return saved;
    }

    @Override
    public List<TicketHistorial> listarHistorial(Long usuarioId, Long ticketId) {
        Usuario usuario = obtenerUsuario(usuarioId);
        Ticket ticket = obtenerTicket(ticketId);
        validarAccesoLectura(usuario, ticket);
        return historialRepository.findByTicketId(ticketId);
    }

    @Override
    public AdjuntoContenido descargarAdjunto(Long usuarioId, Long ticketId, Long adjuntoId) {
        Usuario usuario = obtenerUsuario(usuarioId);
        Ticket ticket = obtenerTicket(ticketId);
        validarAccesoLectura(usuario, ticket);

        TicketAdjunto adjunto = adjuntoRepository.findByIdAndTicketId(adjuntoId, ticketId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Adjunto no encontrado."));
        byte[] content = fileStorage.load(adjunto.nombreAlmacenado());
        return new AdjuntoContenido(adjunto, content);
    }

    private TicketResumen toResumen(Ticket ticket, OffsetDateTime ahora, HorarioLaboral horario) {
        boolean vencido = calculoSla.estaVencido(ticket.estado(), ticket.fechaLimiteSla(), ahora);
        boolean porVencer = calculoSla.estaPorVencer(
                ticket.estado(),
                ticket.createdAt(),
                ticket.fechaLimiteSla(),
                ticket.prioridad().tiempoObjetivoMinutos(),
                ahora,
                horario);
        return new TicketResumen(ticket, vencido, porVencer);
    }

    private void validarArchivos(List<ArchivoUpload> archivos) {
        if (archivos.size() > MAX_ARCHIVOS) {
            throw new ReglaNegocioException(
                    "Se permite un máximo de " + MAX_ARCHIVOS + " archivos adjuntos.",
                    Map.of("archivos", "Máximo " + MAX_ARCHIVOS + " archivos por petición"));
        }
        for (ArchivoUpload file : archivos) {
            if (file.contenido() == null || file.contenido().length == 0) {
                throw new ReglaNegocioException("El archivo '" + file.nombreOriginal() + "' está vacío.");
            }
            if (file.contenido().length > MAX_FILE_BYTES) {
                throw new ReglaNegocioException(
                        "El archivo '" + file.nombreOriginal() + "' excede el límite de 5 MB.",
                        Map.of("archivos", "Tamaño máximo 5 MB por archivo"));
            }
            if (file.mimeType() == null || !ALLOWED_MIME_TYPES.contains(file.mimeType().toLowerCase())) {
                throw new ReglaNegocioException(
                        "Tipo de archivo no permitido: " + file.mimeType() + ". Permitidos: JPG, PNG, PDF.",
                        Map.of("archivos", "Solo se permiten archivos .jpg, .png y .pdf"));
            }
        }
    }

    private void guardarAdjuntos(
            Long ticketId, Long comentarioId, Long usuarioId, List<ArchivoUpload> archivos, OffsetDateTime ahora) {
        for (ArchivoUpload file : archivos) {
            String storedName = fileStorage.store(file.contenido(), file.nombreOriginal(), file.mimeType());
            adjuntoRepository.save(new TicketAdjunto(
                    null,
                    ticketId,
                    comentarioId,
                    usuarioId,
                    file.nombreOriginal(),
                    storedName,
                    file.mimeType(),
                    file.contenido().length,
                    ahora));
        }
    }

    private Usuario obtenerUsuario(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado: " + id));
    }

    private Ticket obtenerTicket(Long id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Ticket no encontrado con id: " + id));
    }

    private boolean esSolicitanteDelTicket(Usuario usuario, Ticket ticket) {
        return ticket.solicitante().id().equals(usuario.id());
    }

    private void validarAccesoLectura(Usuario usuario, Ticket ticket) {
        if (usuario.rol().puedeVerTodos() || usuario.rol().esAdmin()) {
            return;
        }
        if (esSolicitanteDelTicket(usuario, ticket)) {
            return;
        }
        if (usuario.rol().esAreaOperativa()
                && usuario.area() != null
                && usuario.area().id().equals(ticket.area().id())) {
            return;
        }
        throw new AccesoDenegadoException("No tiene permisos para acceder a este ticket.");
    }

    private void validarRolOperativoOAdmin(Usuario actor, Ticket ticket) {
        if (actor.rol().esAdmin()) {
            return;
        }
        if (actor.rol().esAreaOperativa()
                && actor.area() != null
                && actor.area().id().equals(ticket.area().id())) {
            return;
        }
        throw new AccesoDenegadoException("Solo personal del área operativa o administrador puede realizar esta acción.");
    }

    private void validarAccesoOperacionEstado(Usuario actor, Ticket ticket, EstadoTicket nuevoEstado) {
        if (actor.rol().esAdmin()) {
            return;
        }
        if (actor.rol().esAreaOperativa()
                && actor.area() != null
                && actor.area().id().equals(ticket.area().id())) {
            return;
        }
        if (esSolicitanteDelTicket(actor, ticket) && ticket.estado() == EstadoTicket.RESUELTA
                && (nuevoEstado == EstadoTicket.ABIERTA || nuevoEstado == EstadoTicket.CERRADA)) {
            return;
        }
        throw new AccesoDenegadoException("No tiene permisos para cambiar el estado de este ticket.");
    }
}

