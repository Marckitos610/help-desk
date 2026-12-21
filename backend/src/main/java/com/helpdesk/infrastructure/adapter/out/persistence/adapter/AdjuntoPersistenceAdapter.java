package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.AdjuntoRepositoryPort;
import com.helpdesk.domain.model.TicketAdjunto;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketAdjuntoJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.TicketPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketAdjuntoJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketJpaRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public class AdjuntoPersistenceAdapter implements AdjuntoRepositoryPort {

    private final TicketAdjuntoJpaRepository repository;
    private final TicketJpaRepository ticketRepository;
    private final TicketPersistenceMapper mapper;

    public AdjuntoPersistenceAdapter(
            TicketAdjuntoJpaRepository repository,
            TicketJpaRepository ticketRepository,
            TicketPersistenceMapper mapper) {
        this.repository = repository;
        this.ticketRepository = ticketRepository;
        this.mapper = mapper;
    }

    @Override
    public TicketAdjunto save(TicketAdjunto adjunto) {
        TicketAdjuntoJpaEntity entity = new TicketAdjuntoJpaEntity();
        entity.setTicket(ticketRepository.getReferenceById(adjunto.ticketId()));
        entity.setComentarioId(adjunto.comentarioId());
        entity.setSubidoPorId(adjunto.subidoPorId());
        entity.setNombreOriginal(adjunto.nombreOriginal());
        entity.setNombreAlmacenado(adjunto.nombreAlmacenado());
        entity.setMimeType(adjunto.mimeType());
        entity.setTamanoBytes(adjunto.tamanoBytes());
        entity.setCreatedAt(adjunto.createdAt());
        TicketAdjuntoJpaEntity saved = repository.save(entity);
        return new TicketAdjunto(
                saved.getId(),
                adjunto.ticketId(),
                saved.getComentarioId(),
                saved.getSubidoPorId(),
                saved.getNombreOriginal(),
                saved.getNombreAlmacenado(),
                saved.getMimeType(),
                saved.getTamanoBytes(),
                saved.getCreatedAt());
    }

    @Override
    public List<TicketAdjunto> findByTicketId(Long ticketId) {
        return repository.findAllByTicketIdOrderByCreatedAtAsc(ticketId)
                .stream().map(mapper::toDomain).toList();
    }

    @Override
    public Optional<TicketAdjunto> findByIdAndTicketId(Long id, Long ticketId) {
        return repository.findByIdAndTicketId(id, ticketId).map(mapper::toDomain);
    }
}

