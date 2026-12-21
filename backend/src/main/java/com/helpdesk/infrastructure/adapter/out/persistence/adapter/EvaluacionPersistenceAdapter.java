package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.EvaluacionRepositoryPort;
import com.helpdesk.domain.model.TicketEvaluacion;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketEvaluacionJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.TicketPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketEvaluacionJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketJpaRepository;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public class EvaluacionPersistenceAdapter implements EvaluacionRepositoryPort {

    private final TicketEvaluacionJpaRepository repository;
    private final TicketJpaRepository ticketRepository;
    private final TicketPersistenceMapper mapper;

    public EvaluacionPersistenceAdapter(
            TicketEvaluacionJpaRepository repository,
            TicketJpaRepository ticketRepository,
            TicketPersistenceMapper mapper) {
        this.repository = repository;
        this.ticketRepository = ticketRepository;
        this.mapper = mapper;
    }

    @Override
    public TicketEvaluacion save(TicketEvaluacion evaluacion) {
        TicketEvaluacionJpaEntity entity = new TicketEvaluacionJpaEntity();
        entity.setTicket(ticketRepository.getReferenceById(evaluacion.ticketId()));
        entity.setEvaluadoPorId(evaluacion.evaluadoPorId());
        entity.setCalificacion((short) evaluacion.calificacion());
        entity.setComentario(evaluacion.comentario());
        entity.setCreatedAt(evaluacion.createdAt());
        return mapper.toDomain(repository.save(entity));
    }

    @Override
    public Optional<TicketEvaluacion> findByTicketId(Long ticketId) {
        return repository.findByTicketId(ticketId).map(mapper::toDomain);
    }

    @Override
    public boolean existsByTicketId(Long ticketId) {
        return repository.existsByTicketId(ticketId);
    }
}

