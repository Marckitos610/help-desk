package com.helpdesk.application.service;

import com.helpdesk.application.port.in.NotificacionUseCase;
import com.helpdesk.application.port.out.NotificacionRepositoryPort;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import com.helpdesk.domain.model.Notificacion;
import java.util.List;

public class NotificacionService implements NotificacionUseCase {

    private final NotificacionRepositoryPort notificacionRepository;

    public NotificacionService(NotificacionRepositoryPort notificacionRepository) {
        this.notificacionRepository = notificacionRepository;
    }

    @Override
    public NotificacionesResult listarNotificaciones(Long usuarioId) {
        long noLeidas = notificacionRepository.countNoLeidasByUsuarioId(usuarioId);
        List<Notificacion> items = notificacionRepository.findByUsuarioId(usuarioId);
        return new NotificacionesResult(noLeidas, items);
    }

    @Override
    public Notificacion marcarLeida(Long usuarioId, Long notificacionId) {
        Notificacion existing = notificacionRepository.findByIdAndUsuarioId(notificacionId, usuarioId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Notificación no encontrada."));
        if (existing.leida()) {
            return existing;
        }
        return notificacionRepository.save(new Notificacion(
                existing.id(),
                existing.usuarioId(),
                existing.ticketId(),
                existing.folio(),
                existing.titulo(),
                existing.mensaje(),
                true,
                existing.createdAt()));
    }

    @Override
    public void marcarTodasLeidas(Long usuarioId) {
        notificacionRepository.markAllAsReadByUsuarioId(usuarioId);
    }
}

