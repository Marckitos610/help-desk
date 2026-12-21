package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.TicketRepositoryPort;
import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.FiltroTickets;
import com.helpdesk.domain.valueobject.PageResult;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.TicketPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.AreaJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.PrioridadJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TipoIncidenciaJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class TicketPersistenceAdapter implements TicketRepositoryPort {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "createdAt", "updatedAt", "fechaLimiteSla", "estado", "folio");

    private final TicketJpaRepository repository;
    private final UsuarioJpaRepository usuarioRepository;
    private final AreaJpaRepository areaRepository;
    private final TipoIncidenciaJpaRepository tipoRepository;
    private final PrioridadJpaRepository prioridadRepository;
    private final TicketPersistenceMapper mapper;

    public TicketPersistenceAdapter(
            TicketJpaRepository repository,
            UsuarioJpaRepository usuarioRepository,
            AreaJpaRepository areaRepository,
            TipoIncidenciaJpaRepository tipoRepository,
            PrioridadJpaRepository prioridadRepository,
            TicketPersistenceMapper mapper) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
        this.areaRepository = areaRepository;
        this.tipoRepository = tipoRepository;
        this.prioridadRepository = prioridadRepository;
        this.mapper = mapper;
    }

    @Override
    public long nextFolioSequence() {
        return repository.nextFolioSequence();
    }

    @Override
    @Transactional
    public Ticket save(Ticket ticket) {
        TicketJpaEntity entity = ticket.id() != null
                ? repository.findById(ticket.id()).orElseGet(TicketJpaEntity::new)
                : new TicketJpaEntity();
        entity.setFolio(ticket.folio());
        entity.setAsunto(ticket.asunto());
        entity.setDescripcion(ticket.descripcion());
        entity.setEstado(ticket.estado().name());
        entity.setSolicitante(usuarioRepository.getReferenceById(ticket.solicitante().id()));
        entity.setArea(areaRepository.getReferenceById(ticket.area().id()));
        entity.setTipoIncidencia(tipoRepository.getReferenceById(ticket.tipoIncidencia().id()));
        entity.setPrioridad(prioridadRepository.getReferenceById(ticket.prioridad().id()));
        entity.setAsignadoA(ticket.asignadoA() != null
                ? usuarioRepository.getReferenceById(ticket.asignadoA().id())
                : null);
        entity.setFechaLimiteSla(ticket.fechaLimiteSla());
        entity.setFechaPrimeraRespuesta(ticket.fechaPrimeraRespuesta());
        entity.setFechaResolucion(ticket.fechaResolucion());
        entity.setFechaCierre(ticket.fechaCierre());
        entity.setAlertaPorVencerEnviada(ticket.alertaPorVencerEnviada());
        entity.setCreatedAt(ticket.createdAt());
        entity.setUpdatedAt(ticket.updatedAt());
        TicketJpaEntity saved = repository.save(entity);
        return new Ticket(
                saved.getId(),
                saved.getFolio(),
                saved.getAsunto(),
                saved.getDescripcion(),
                ticket.estado(),
                ticket.solicitante(),
                ticket.area(),
                ticket.tipoIncidencia(),
                ticket.prioridad(),
                ticket.asignadoA(),
                saved.getFechaLimiteSla(),
                saved.getFechaPrimeraRespuesta(),
                saved.getFechaResolucion(),
                saved.getFechaCierre(),
                saved.isAlertaPorVencerEnviada(),
                saved.getCreatedAt(),
                saved.getUpdatedAt());
    }

    @Override
    public Optional<Ticket> findById(Long id) {
        return repository.findById(id).map(mapper::toDomain);
    }

    @Override
    public PageResult<Ticket> findPaginated(FiltroTickets filtro) {
        String sortField = ALLOWED_SORT_FIELDS.contains(filtro.sortField())
                ? filtro.sortField()
                : "createdAt";
        Sort sort = Sort.by(filtro.sortDesc() ? Sort.Direction.DESC : Sort.Direction.ASC, sortField);
        PageRequest pageable = PageRequest.of(filtro.page(), filtro.size(), sort);

        Specification<TicketJpaEntity> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filtro.solicitanteId() != null) {
                predicates.add(cb.equal(root.get("solicitante").get("id"), filtro.solicitanteId()));
            }
            if (filtro.areaId() != null) {
                predicates.add(cb.equal(root.get("area").get("id"), filtro.areaId()));
            }
            if (filtro.asignadoAId() != null) {
                predicates.add(cb.equal(root.get("asignadoA").get("id"), filtro.asignadoAId()));
            }
            if (filtro.estado() != null) {
                predicates.add(cb.equal(root.get("estado"), filtro.estado().name()));
            }
            if (filtro.prioridadId() != null) {
                predicates.add(cb.equal(root.get("prioridad").get("id"), filtro.prioridadId()));
            }
            if (filtro.search() != null && !filtro.search().isBlank()) {
                String pattern = "%" + filtro.search().trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("folio")), pattern),
                        cb.like(cb.lower(root.get("asunto")), pattern)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<TicketJpaEntity> result = repository.findAll(spec, pageable);
        return new PageResult<>(
                result.getContent().stream().map(mapper::toDomain).toList(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.isLast());
    }

    @Override
    public List<Ticket> findActivosNoAlertados() {
        return repository.findAllByEstadoInAndAlertaPorVencerEnviadaFalse(
                List.of(EstadoTicket.ABIERTA.name(), EstadoTicket.EN_PROCESO.name(), EstadoTicket.EN_ESPERA.name()))
                .stream().map(mapper::toDomain).toList();
    }

    @Override
    public List<Ticket> findResueltosSinEvaluacion() {
        return repository.findAllByEstado(EstadoTicket.RESUELTA.name())
                .stream().map(mapper::toDomain).toList();
    }
}

