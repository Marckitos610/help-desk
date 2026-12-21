package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.HistorialRepositoryPort;
import com.helpdesk.domain.model.TicketHistorial;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketHistorialJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.TicketPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketHistorialJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import java.util.List;
import org.springframework.stereotype.Repository;

@Repository
public class HistorialPersistenceAdapter implements HistorialRepositoryPort {

    private final TicketHistorialJpaRepository repository;
    private final TicketJpaRepository ticketRepository;
    private final UsuarioJpaRepository usuarioRepository;
    private final TicketPersistenceMapper mapper;

    public HistorialPersistenceAdapter(
            TicketHistorialJpaRepository repository,
            TicketJpaRepository ticketRepository,
            UsuarioJpaRepository usuarioRepository,
            TicketPersistenceMapper mapper) {
        this.repository = repository;
        this.ticketRepository = ticketRepository;
        this.usuarioRepository = usuarioRepository;
        this.mapper = mapper;
    }

    @Override
    public TicketHistorial save(TicketHistorial historial) {
        TicketHistorialJpaEntity entity = new TicketHistorialJpaEntity();
        entity.setTicket(ticketRepository.getReferenceById(historial.ticketId()));
        entity.setUsuario(usuarioRepository.getReferenceById(historial.usuarioId()));
        entity.setTipoMovimiento(historial.tipoMovimiento().name());
        entity.setValorAnterior(historial.valorAnterior());
        entity.setValorNuevo(historial.valorNuevo());
        entity.setMotivo(historial.motivo());
        entity.setCreatedAt(historial.createdAt());
        TicketHistorialJpaEntity saved = repository.save(entity);
        return new TicketHistorial(
                saved.getId(),
                historial.ticketId(),
                historial.usuarioId(),
                historial.usuarioNombre(),
                historial.tipoMovimiento(),
                saved.getValorAnterior(),
                saved.getValorNuevo(),
                saved.getMotivo(),
                saved.getCreatedAt());
    }

    @Override
    public List<TicketHistorial> findByTicketId(Long ticketId) {
        return repository.findAllByTicketIdOrderByCreatedAtAsc(ticketId)
                .stream().map(mapper::toDomain).toList();
    }
}

