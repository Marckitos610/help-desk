package com.helpdesk.application.port.in;

import com.helpdesk.domain.model.Notificacion;
import java.util.List;

public interface NotificacionUseCase {

    NotificacionesResult listarNotificaciones(Long usuarioId);

    Notificacion marcarLeida(Long usuarioId, Long notificacionId);

    void marcarTodasLeidas(Long usuarioId);

    record NotificacionesResult(
            long noLeidasCount,
            List<Notificacion> items
    ) {
    }
}

