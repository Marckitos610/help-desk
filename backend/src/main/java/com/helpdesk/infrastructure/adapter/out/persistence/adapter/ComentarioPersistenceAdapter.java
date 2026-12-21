package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.ComentarioRepositoryPort;
import com.helpdesk.domain.model.TicketComentario;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketComentarioJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.TicketPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketComentarioJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.TicketJpaRepository;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.UsuarioJpaRepository;
import java.util.List;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class ComentarioPersistenceAdapter implements ComentarioRepositoryPort {

    private final TicketComentarioJpaRepository repository;
    private final TicketJpaRepository ticketRepository;
    private final UsuarioJpaRepository usuarioRepository;
    private final TicketPersistenceMapper mapper;

    public ComentarioPersistenceAdapter(
            TicketComentarioJpaRepository repository,
            TicketJpaRepository ticketRepository,
            UsuarioJpaRepository usuarioRepository,
            TicketPersistenceMapper mapper) {
        this.repository = repository;
        this.ticketRepository = ticketRepository;
        this.usuarioRepository = usuarioRepository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public TicketComentario save(TicketComentario comentario) {
        TicketComentarioJpaEntity entity = new TicketComentarioJpaEntity();
        entity.setTicket(ticketRepository.getReferenceById(comentario.ticketId()));
        entity.setUsuario(usuarioRepository.getReferenceById(comentario.usuarioId()));
        entity.setContenido(comentario.contenido());
        entity.setEsNotaInterna(comentario.esNotaInterna());
        entity.setCreatedAt(comentario.createdAt());
        TicketComentarioJpaEntity saved = repository.save(entity);
        return new TicketComentario(
                saved.getId(),
                comentario.ticketId(),
                comentario.usuarioId(),
                comentario.usuarioNombre(),
                saved.getContenido(),
                saved.isEsNotaInterna(),
                saved.getCreatedAt());
    }

    @Override
    public List<TicketComentario> findByTicketId(Long ticketId, boolean incluirNotasInternas) {
        List<TicketComentarioJpaEntity> list = incluirNotasInternas
                ? repository.findAllByTicketIdOrderByCreatedAtAsc(ticketId)
                : repository.findAllByTicketIdAndEsNotaInternaFalseOrderByCreatedAtAsc(ticketId);
        return list.stream().map(mapper::toDomain).toList();
    }
}

