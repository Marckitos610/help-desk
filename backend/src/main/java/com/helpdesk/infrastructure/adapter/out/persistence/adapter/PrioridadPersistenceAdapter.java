package com.helpdesk.infrastructure.adapter.out.persistence.adapter;

import com.helpdesk.application.port.out.PrioridadRepositoryPort;
import com.helpdesk.domain.model.Prioridad;
import com.helpdesk.infrastructure.adapter.out.persistence.entity.PrioridadJpaEntity;
import com.helpdesk.infrastructure.adapter.out.persistence.mapper.CatalogoPersistenceMapper;
import com.helpdesk.infrastructure.adapter.out.persistence.repository.PrioridadJpaRepository;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public class PrioridadPersistenceAdapter implements PrioridadRepositoryPort {

    private final PrioridadJpaRepository repository;
    private final CatalogoPersistenceMapper mapper;

    public PrioridadPersistenceAdapter(PrioridadJpaRepository repository, CatalogoPersistenceMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Optional<Prioridad> findById(Long id) {
        return repository.findById(id).map(mapper::toDomain);
    }

    @Override
    public boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id) {
        return repository.existsByNombreIgnoreCaseAndIdNot(nombre, id);
    }

    @Override
    public List<Prioridad> findAll() {
        return repository.findAllByOrderByNivelOrdenAsc().stream().map(mapper::toDomain).toList();
    }

    @Override
    public List<Prioridad> findAllActivas() {
        return repository.findAllByActivoTrueOrderByNivelOrdenAsc().stream().map(mapper::toDomain).toList();
    }

    @Override
    public Prioridad save(Prioridad prioridad) {
        PrioridadJpaEntity entity = prioridad.id() != null
                ? repository.findById(prioridad.id()).orElseGet(PrioridadJpaEntity::new)
                : new PrioridadJpaEntity();
        entity.setNombre(prioridad.nombre());
        entity.setNivelOrden(prioridad.nivelOrden());
        entity.setTiempoObjetivoMinutos(prioridad.tiempoObjetivoMinutos());
        entity.setColorHex(prioridad.colorHex());
        entity.setActivo(prioridad.activo());
        return mapper.toDomain(repository.save(entity));
    }
}

