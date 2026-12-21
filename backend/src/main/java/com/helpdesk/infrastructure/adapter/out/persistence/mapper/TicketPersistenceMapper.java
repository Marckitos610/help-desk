package com.helpdesk.infrastructure.adapter.out.persistence.mapper;

import com.helpdesk.domain.model.Notificacion;
import com.helpdesk.domain.model.Ticket;
import com.helpdesk.domain.model.TicketAdjunto;
import com.helpdesk.domain.model.TicketComentario;
import com.helpdesk.domain.model.TicketEvaluacion;
import com.helpdesk.domain.model.TicketHistorial;
import com.helpdesk.domain.valueobject.EstadoTicket;
import com.helpdesk.domain.valueobject.TipoMovimiento;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.NotificacionJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketAdjuntoJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketComentarioJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketEvaluacionJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketHistorialJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TicketJpaEntity;
import org.springframework.stereotype.Component;

@Component
public class TicketPersistenceMapper {

    private final CatalogoPersistenceMapper catalogoMapper;

    public TicketPersistenceMapper(CatalogoPersistenceMapper catalogoMapper) {
        this.catalogoMapper = catalogoMapper;
    }

    public Ticket toDomain(TicketJpaEntity e) {
        if (e == null) return null;
        return new Ticket(
                e.getId(),
                e.getFolio(),
                e.getAsunto(),
                e.getDescripcion(),
                EstadoTicket.valueOf(e.getEstado()),
                catalogoMapper.toDomain(e.getSolicitante()),
                catalogoMapper.toDomain(e.getArea()),
                catalogoMapper.toDomain(e.getTipoIncidencia()),
                catalogoMapper.toDomain(e.getPrioridad()),
                catalogoMapper.toDomain(e.getAsignadoA()),
                e.getFechaLimiteSla(),
                e.getFechaPrimeraRespuesta(),
                e.getFechaResolucion(),
                e.getFechaCierre(),
                e.isAlertaPorVencerEnviada(),
                e.getCreatedAt(),
                e.getUpdatedAt());
    }

    public TicketComentario toDomain(TicketComentarioJpaEntity e) {
        if (e == null) return null;
        return new TicketComentario(
                e.getId(),
                e.getTicket().getId(),
                e.getUsuario().getId(),
                e.getUsuario().getNombreCompleto(),
                e.getContenido(),
                e.isEsNotaInterna(),
                e.getCreatedAt());
    }

    public TicketAdjunto toDomain(TicketAdjuntoJpaEntity e) {
        if (e == null) return null;
        return new TicketAdjunto(
                e.getId(),
                e.getTicket().getId(),
                e.getComentarioId(),
                e.getSubidoPorId(),
                e.getNombreOriginal(),
                e.getNombreAlmacenado(),
                e.getMimeType(),
                e.getTamanoBytes(),
                e.getCreatedAt());
    }

    public TicketHistorial toDomain(TicketHistorialJpaEntity e) {
        if (e == null) return null;
        return new TicketHistorial(
                e.getId(),
                e.getTicket().getId(),
                e.getUsuario().getId(),
                e.getUsuario().getNombreCompleto(),
                TipoMovimiento.valueOf(e.getTipoMovimiento()),
                e.getValorAnterior(),
                e.getValorNuevo(),
                e.getMotivo(),
                e.getCreatedAt());
    }

    public TicketEvaluacion toDomain(TicketEvaluacionJpaEntity e) {
        if (e == null) return null;
        return new TicketEvaluacion(
                e.getId(),
                e.getTicket().getId(),
                e.getEvaluadoPorId(),
                e.getCalificacion(),
                e.getComentario(),
                e.getCreatedAt());
    }

    public Notificacion toDomain(NotificacionJpaEntity e) {
        if (e == null) return null;
        return new Notificacion(
                e.getId(),
                e.getUsuarioId(),
                e.getTicket() != null ? e.getTicket().getId() : null,
                e.getTicket() != null ? e.getTicket().getFolio() : null,
                e.getTitulo(),
                e.getMensaje(),
                e.isLeida(),
                e.getCreatedAt());
    }
}

