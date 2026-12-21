package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.TicketComentario;
import java.util.List;

public interface ComentarioRepositoryPort {
    TicketComentario save(TicketComentario comentario);
    List<TicketComentario> findByTicketId(Long ticketId, boolean incluirNotasInternas);
}

