package com.helpdesk.application.port.out;

import com.helpdesk.domain.model.Notificacion;
import java.util.List;
import java.util.Optional;

public interface NotificacionRepositoryPort {
    Notificacion save(Notificacion notificacion);
    List<Notificacion> findByUsuarioId(Long usuarioId);
    long countNoLeidasByUsuarioId(Long usuarioId);
    Optional<Notificacion> findByIdAndUsuarioId(Long id, Long usuarioId);
    void markAllAsReadByUsuarioId(Long usuarioId);
}

