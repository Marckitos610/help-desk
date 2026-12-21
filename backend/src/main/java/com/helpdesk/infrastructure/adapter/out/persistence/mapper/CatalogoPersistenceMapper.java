package com.helpdesk.infrastructure.adapter.out.persistence.mapper;

import com.helpdesk.domain.model.Area;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.domain.model.RefreshToken;
import com.helpdesk.domain.model.Rol;
import com.helpdesk.domain.model.TipoIncidencia;
import com.helpdesk.domain.model.Usuario;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.AreaJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.PrioridadJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.RefreshTokenJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.RolJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.TipoIncidenciaJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.UsuarioJpaEntity;
import org.springframework.stereotype.Component;

@Component
public class CatalogoPersistenceMapper {

    public Rol toDomain(RolJpaEntity e) {
        if (e == null) return null;
        return new Rol(
                e.getId(), e.getNombre(), e.getDescripcion(),
                e.isEsAreaOperativa(), e.isEsAdmin(), e.isPuedeVerTodos());
    }

    public Area toDomain(AreaJpaEntity e) {
        if (e == null) return null;
        return new Area(e.getId(), e.getNombre(), e.getDescripcion(), e.isActivo(), e.getCreatedAt());
    }

    public Prioridad toDomain(PrioridadJpaEntity e) {
        if (e == null) return null;
        return new Prioridad(
                e.getId(), e.getNombre(), e.getNivelOrden(),
                e.getTiempoObjetivoMinutos(), e.getColorHex(), e.isActivo());
    }

    public TipoIncidencia toDomain(TipoIncidenciaJpaEntity e) {
        if (e == null) return null;
        return new TipoIncidencia(
                e.getId(), e.getArea().getId(), e.getNombre(), e.getDescripcion(), e.isActivo());
    }

    public Usuario toDomain(UsuarioJpaEntity e) {
        if (e == null) return null;
        return new Usuario(
                e.getId(),
                e.getNombreCompleto(),
                e.getCorreo(),
                e.getPasswordHash(),
                toDomain(e.getRol()),
                toDomain(e.getArea()),
                e.isActivo(),
                e.getCreatedAt(),
                e.getDescripcion());
    }

    public RefreshToken toDomain(RefreshTokenJpaEntity e) {
        if (e == null) return null;
        return new RefreshToken(
                e.getId(),
                e.getUsuario().getId(),
                e.getTokenHash(),
                e.getExpiraEn(),
                e.isRevocado(),
                e.getCreatedAt());
    }
}

