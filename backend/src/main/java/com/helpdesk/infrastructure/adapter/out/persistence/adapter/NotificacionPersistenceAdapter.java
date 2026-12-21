package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.NotificacionRepositoryPort;
import com.helpdesk.domain.model.Notificacion;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.NotificacionJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.TicketPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.NotificacionJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketJpaRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class NotificacionPersistenceAdapter implements NotificacionRepositoryPort {

    private final NotificacionJpaRepository repository;
    private final TicketJpaRepository ticketRepository;
    private final TicketPersistenceMapper mapper;

    public NotificacionPersistenceAdapter(
            NotificacionJpaRepository repository,
            TicketJpaRepository ticketRepository,
            TicketPersistenceMapper mapper) {
        this.repository = repository;
        this.ticketRepository = ticketRepository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public Notificacion save(Notificacion notificacion) {
        NotificacionJpaEntity entity = notificacion.id() != null
                ? repository.findById(notificacion.id()).orElseGet(NotificacionJpaEntity::new)
                : new NotificacionJpaEntity();
        entity.setUsuarioId(notificacion.usuarioId());
        entity.setTicket(notificacion.ticketId() != null
                ? ticketRepository.getReferenceById(notificacion.ticketId())
                : null);
        entity.setTitulo(notificacion.titulo());
        entity.setMensaje(notificacion.mensaje());
        entity.setLeida(notificacion.leida());
        entity.setCreatedAt(notificacion.createdAt());
        NotificacionJpaEntity saved = repository.save(entity);
        return new Notificacion(
                saved.getId(),
                saved.getUsuarioId(),
                notificacion.ticketId(),
                notificacion.folio(),
                saved.getTitulo(),
                saved.getMensaje(),
                saved.isLeida(),
                saved.getCreatedAt());
    }

    @Override
    public List<Notificacion> findByUsuarioId(Long usuarioId) {
        return repository.findAllByUsuarioIdOrderByCreatedAtDesc(usuarioId)
                .stream().map(mapper::toDomain).toList();
    }

    @Override
    public long countNoLeidasByUsuarioId(Long usuarioId) {
        return repository.countByUsuarioIdAndLeidaFalse(usuarioId);
    }

    @Override
    public Optional<Notificacion> findByIdAndUsuarioId(Long id, Long usuarioId) {
        return repository.findByIdAndUsuarioId(id, usuarioId).map(mapper::toDomain);
    }

    @Override
    @Transactional
    public void markAllAsReadByUsuarioId(Long usuarioId) {
        repository.markAllAsReadByUsuarioId(usuarioId);
    }
}

